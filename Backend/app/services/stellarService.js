const StellarSdk = require('@stellar/stellar-sdk'); // Importe a SDK completa
const fs = require('fs');
const path = require('path');
const { getCreditFromGemini } = require('./geminiService'); // Certifique-se que este arquivo existe
const { getUserBlendPositions } = require('./blendService')
const { computeMetrics, getCompleteAnalysis } = require('../utils/transactionsMetrics');




// --- Configuração ---
const HORIZON_URL = process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org';
const server = new StellarSdk.Horizon.Server(HORIZON_URL);

// Use correct passphrase based on Horizon URL
const NETWORK_PASSPHRASE = HORIZON_URL.includes('horizon.stellar.org')
  ? StellarSdk.Networks.PUBLIC
  : StellarSdk.Networks.TESTNET;

// Init logs
console.log(`[stellarService] Initialized`);
console.log(`[stellarService] HORIZON_URL=${HORIZON_URL}`);
console.log(`[stellarService] Blend integration ${getUserBlendPositions ? 'ENABLED' : 'DISABLED'}`);

// --- Funções Auxiliares ---
function stroopsToUnits(stroopsAmount) {
  // 1 XLM = 10,000,000 stroops
  // Esta função é genérica porque outros assets também podem ter divisões diferentes.
  // Para XLM, é 10^7.
  return Number(stroopsAmount) / 10000000;
}

// Normalize and resolve Soroban RPC for Blend
function normalizeRpcUrl(input) {
  let url = (input || '').trim();
  if (!url) return '';
  if (url.includes('soroban-rpc.testnet.stellar.org')) {
    url = url.replace('soroban-rpc.testnet.stellar.org', 'soroban-testnet.stellar.org');
  }
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  return url;
}

function resolveBlendNetwork() {
  const isPubnet = HORIZON_URL.includes('horizon.stellar.org');
  const rpc =
    normalizeRpcUrl(process.env.SOROBAN_RPC_URL) ||
    (isPubnet ? 'https://mainnet.sorobanrpc.com' : 'https://soroban-testnet.stellar.org');
  const passphrase =
    process.env.STELLAR_NETWORK_PASSPHRASE ||
    (isPubnet ? StellarSdk.Networks.PUBLIC : StellarSdk.Networks.TESTNET);

  // Expose for libs that read envs
  process.env.SOROBAN_RPC_URL = rpc;
  process.env.STELLAR_NETWORK_PASSPHRASE = passphrase;

  return { rpc, passphrase };
}

// Fetch Blend positions (skip cleanly if user never used Blend or RPC unreachable)
async function fetchBlendPositions(accountId) {
  if (!getUserBlendPositions) {
    console.log('[stellarService] Skipping Blend positions (service not available)');
    return null;
  }

  const poolId = process.env.POOL_ID;
  if (!poolId) {
    console.log('[stellarService] POOL_ID not set; user likely not using Blend yet. Skipping.');
    return null;
  }

  const network = resolveBlendNetwork();
  console.log(`[stellarService] Fetching Blend positions for account=${accountId}, poolId=${poolId}, rpc=${network.rpc}`);

  try {
    // Blend expects network: { rpc, passphrase }
    const blend = await getUserBlendPositions({ userId: accountId, poolId, network });
    const totals = blend?.totals || {};
    console.log(`[stellarService] Blend fetched: supply=${totals.supply ?? 'n/a'} borrow=${totals.borrow ?? 'n/a'} backstop=${blend?.backstop?.tokens ?? 'n/a'}`);
    return blend;
  } catch (err) {
    const msg = err?.message || String(err);
    // If RPC host is invalid/unreachable, skip Blend gracefully
    if (/ENOTFOUND|ECONNREFUSED|getaddrinfo/i.test(msg)) {
      console.warn(`[stellarService] Blend RPC unreachable (${msg}). Skipping Blend for this run.`);
      return null;
    }
    console.warn('[stellarService] Blend positions fetch failed:', msg);
    return null;
  }
}

/**
 * Fetches transactions for a given account from Horizon.
 * It handles mock data or live data.
 * @param {string} accountId - The public key of the Stellar account.
 * @returns {Array<Object>} An array of processed transaction objects.
 */
async function fetchTransactions(accountId) {
  console.log(`[stellarService] Fetching live transactions for account=${accountId} from ${HORIZON_URL}`);
  let allTransactions = [];
  let transactionsPage;
  let cursor = null;
  let page = 0;

  try {
    do {
      page += 1;
      transactionsPage = await server.transactions()
        .forAccount(accountId)
        .order('asc')
        .limit(200)
        .cursor(cursor)
        .call();

      console.log(`[stellarService] Page ${page}: received ${transactionsPage.records.length} tx(s)`);
      allTransactions = allTransactions.concat(transactionsPage.records);
      cursor = transactionsPage.records.length > 0
        ? transactionsPage.records[transactionsPage.records.length - 1].paging_token
        : null;

    } while (transactionsPage.records.length === 200);

    console.log(`[stellarService] Total raw tx records: ${allTransactions.length}`);
  } catch (error) {
    console.error(`[stellarService] Error fetching transactions for account ${accountId}:`, error?.message || error);
    return [];
  }

  const processedTransactions = [];
  for (const txRecord of allTransactions) {
    try {
      const transaction = new StellarSdk.Transaction(
        txRecord.envelope_xdr,
        NETWORK_PASSPHRASE
      );
      for (const operation of transaction.operations) {
        let amount = 0;
        let assetCode = 'XLM';
        const operationType = operation.type;

        if (operation.type === 'payment' || operation.type === 'pathPaymentStrictReceive' || operation.type === 'pathPaymentStrictSend') {
          amount = Number(operation.amount);
          assetCode = (operation.asset && (operation.asset.code || (operation.asset.getCode && operation.asset.getCode()))) || 'XLM';
        } else if (operation.type === 'createAccount') {
          amount = Number(operation.startingBalance);
          assetCode = 'XLM';
        }

        const fee = stroopsToUnits(txRecord.fee_charged);
        if (fee > 0 && txRecord.source_account === accountId) {
          processedTransactions.push({
            timestamp: txRecord.created_at,
            amount: -fee,
            asset_code: 'XLM',
            type: 'fee',
          });
        }

        if (operation.destination && operation.destination === accountId) {
          processedTransactions.push({
            timestamp: txRecord.created_at,
            amount: amount,
            asset_code: assetCode,
            type: operationType,
          });
        } else if (transaction.source === accountId && amount > 0) {
          processedTransactions.push({
            timestamp: txRecord.created_at,
            amount: -amount,
            asset_code: assetCode,
            type: operationType,
          });
        }
      }
    } catch (e) {
      console.warn(`[stellarService] Could not parse transaction XDR id=${txRecord.id}: ${e?.message || e}`);
    }
  }

  console.log(`[stellarService] Processed transactions: ${processedTransactions.length}`);
  return processedTransactions.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

/**
 * Calculates credit availability based on account transactions + Blend positions.
 * @param {string} accountId - The public key of the Stellar account.
 * @returns {Object} Credit score/details from Gemini.
 */
async function getCreditAvailability(accountId) {
  console.log(`[stellarService] getCreditAvailability START account=${accountId}`);
  const t0 = Date.now();

  const transactions = await fetchTransactions(accountId);
  console.log(`[stellarService] Transactions loaded: ${transactions.length}`);

  if (transactions.length === 0) {
    console.log(`[stellarService] No transactions found for account=${accountId}`);
    return null;
  }

  let metrics = {};
  let analysis = {};
  try {
    metrics = computeMetrics(transactions);
    analysis = getCompleteAnalysis(transactions);
    const months = metrics?.byMonth ? Object.keys(metrics.byMonth).length : 'n/a';
    const overall = metrics?.overall || {};
    console.log(`[stellarService] Metrics computed: months=${months}, total_ingestion=${overall.total_ingestion ?? 'n/a'}, total_output=${overall.total_output ?? 'n/a'}`);
  } catch (err) {
    console.warn('[stellarService] metrics/analysis failed:', err?.message || err);
  }

  const blend = await fetchBlendPositions(accountId);

  try {
    console.log('[stellarService] Sending data to Gemini...');
    const credit = await getCreditFromGemini({
      accountId,
      transactions,
      metrics,
      analysis, // pass full analysis for the prompt
      blend,
    });
    const dt = Date.now() - t0;
    console.log(`[stellarService] Gemini response received in ${dt}ms`);
    let parsedCredit = null;
    let cleanedCredit = credit;
    // If Gemini response contains code fences, strip them
    if (typeof credit === 'string' && credit.trim().startsWith('```')) {
      cleanedCredit = credit.replace(/```[a-zA-Z]*\n([\s\S]*?)\n```/, '$1').trim();
    }
    // Try to parse as JSON
    try {
      parsedCredit = JSON.parse(cleanedCredit);
      console.log('[stellarService] Parsed Gemini credit response as JSON.');
    } catch (e) {
      console.warn('[stellarService] Failed to parse Gemini credit response as JSON:', e?.message || e);
      parsedCredit = { raw: credit };
    }
    console.log(`[stellarService] Estimated credit:`, parsedCredit);
    return parsedCredit;
  } catch (err) {
    console.error('[stellarService] Gemini call failed:', err?.message || err);
    return null;
  }
}

module.exports = { getCreditAvailability };
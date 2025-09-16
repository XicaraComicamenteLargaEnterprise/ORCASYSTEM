// find-contract-id.js

const StellarSdk = require('@stellar/stellar-sdk');
const axios = require('axios');

// --- CONFIGURATION ---
// The network passphrase for the Soroban Testnet.
const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;

// The URL for a community-maintained Soroban token list.
// We are using the Soroswap token list as an example.
const TOKEN_LIST_URL = 'https://raw.githubusercontent.com/soroswap/token-list/main/tokenList.json';
// -------------------

/**
 * Derives the contract ID for a classic Stellar asset (or native XLM).
 * Uses the deterministic Stellar Asset Contract (SAC) id derivation on Asset.
 * @param {string} assetCode - e.g., 'USDC' or 'native'
 * @param {string} [assetIssuer] - issuer for non-native
 * @param {string} [passphrase] - network passphrase (defaults to TESTNET)
 * @returns {string} SAC contract ID (starts with 'C')
 */
function getContractIdForClassicAsset(assetCode, assetIssuer, passphrase = NETWORK_PASSPHRASE) {
  console.log(`\nAttempting to derive contract ID for classic asset: ${assetCode}...`);

  let classicAsset;
  if (assetCode.toLowerCase() === 'native') {
    classicAsset = StellarSdk.Asset.native();
  } else {
    if (!assetIssuer) {
      throw new Error(`Issuer account is required for non-native asset '${assetCode}'.`);
    }
    classicAsset = new StellarSdk.Asset(assetCode, assetIssuer);
  }

  // Derive deterministic SAC id directly from the Asset
  if (typeof classicAsset.contractId !== 'function') {
    throw new Error('This SDK version does not support Asset.contractId(passphrase). Update @stellar/stellar-sdk.');
  }
  const sacId = classicAsset.contractId(passphrase);
  return sacId;
}

/**
 * Finds the contract ID for a pure Soroban token by searching a public token list.
 * This is necessary because pure Soroban token symbols are not unique on-chain.
 * @param {string} assetSymbol - The symbol of the token to find (e.g., 'SOROSWAP').
 * @returns {Promise<string|null>} A promise that resolves to the contract ID if found, or null otherwise.
 */
async function findContractInTokenList(assetSymbol) {
  console.log(`\nSearching for Soroban token '${assetSymbol}' in public token list...`);
  
  try {
    const response = await axios.get(TOKEN_LIST_URL, { timeout: 15000 });
    const data = response.data;
    const tokens = Array.isArray(data)
      ? data
      : Array.isArray(data?.tokens)
        ? data.tokens
        : Array.isArray(data?.assets)
          ? data.assets
          : [];

    if (!Array.isArray(tokens) || tokens.length === 0) {
      console.warn('Token list did not contain an array under tokens/assets.');
      return null;
    }

    const symU = String(assetSymbol).toUpperCase();
    const match = tokens.find((t) => {
      const code = (t.code || t.symbol || t.ticker || t.asset_code || '').toUpperCase();
      return code === symU;
    });

    if (!match) return null;

    const cid = match.contract || match.address || match.contractId || match.contract_id;
    return typeof cid === 'string' ? cid : null;
  } catch (error) {
    console.error('Error fetching or parsing the token list:', error.message);
    throw new Error('Failed to retrieve the token list.');
  }
}


// (CLI demo removed at user request)

module.exports = {
  getContractIdForClassicAsset,
  findContractInTokenList,
};
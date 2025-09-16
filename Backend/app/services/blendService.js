'use strict';

const {
  Networks
} = require('@stellar/stellar-sdk');

const {
  PoolV2,
  PositionsEstimate,
  Backstop,
  BackstopPoolV2,
  BackstopPoolUser,
  BackstopPoolUserEst,
  TokenMetadata,
} = require('@blend-capital/blend-sdk');

// Normalize to Blend SDK's expected Network interface:
// { rpc: string, passphrase: string, maxConcurrentRequests?, opts? }
function resolveNetwork(network = {}) {
  const rpc =
    network.rpc ||
    network.rpcUrl || // accept rpcUrl for convenience
    Networks.TESTNET ||
    'https://soroban-testnet.stellar.org';

  const passphrase =
    network.passphrase ||
    Networks.TESTNET ||
    'Test SDF Network ; September 2015';

  const maxConcurrentRequests = network.maxConcurrentRequests;
  const opts = network.opts;

  if (!rpc || typeof rpc !== 'string') {
    throw new Error('resolveNetwork: rpc is empty. Set SOROBAN_RPC_URL or pass network.rpc');
  }
  if (!passphrase || typeof passphrase !== 'string') {
    throw new Error(
      'resolveNetwork: passphrase is empty. Set STELLAR_NETWORK_PASSPHRASE or pass network.passphrase'
    );
  }
  return { rpc, passphrase, ...(maxConcurrentRequests ? { maxConcurrentRequests } : {}), ...(opts ? { opts } : {}) };
}

/**
 * Get a user's Blend positions (supply, borrow, collateral) and backstop amounts.
 * input: { userId: 'G...', poolId: 'C...', network? }
 * output: { totals, byReserve[], backstop, network }
 */
async function getUserBlendPositions({ userId, poolId, network }) {
  if (!userId) throw new Error('userId is required');
  if (!poolId) throw new Error('poolId is required');

  const net = resolveNetwork(network);
  // Optional: surface to downstream libs that read process.env
  process.env.SOROBAN_RPC_URL = net.rpc;
  Networks.TESTNET = net.passphrase;

  const pool = await PoolV2.load(net, poolId);
  const poolOracle = await pool.loadOracle();
  const poolUser = await pool.loadUser(userId);

  const est = PositionsEstimate.build(pool, poolOracle, poolUser.positions);

  const byReserve = [];
  for (const reserve of pool.reserves.values()) {
    const supply = poolUser.getSupplyFloat(reserve);
    const collateral = poolUser.getCollateralFloat(reserve);
    const borrow = poolUser.getLiabilitiesFloat(reserve);
    if (supply !== 0 || collateral !== 0 || borrow !== 0) {
      byReserve.push({
        assetId: reserve.assetId,
        decimals: reserve.config.decimals,
        supply,
        collateral,
        borrow,
      });
    }
  }

  const backstopId = pool.metadata.backstop;
  const backstop = await Backstop.load(net, backstopId);
  const backstopPool = await BackstopPoolV2.load(net, backstopId, poolId);
  const backstopUser = await BackstopPoolUser.load(net, backstopId, poolId, userId);
  const backstopEst = BackstopPoolUserEst.build(backstop, backstopPool, backstopUser);

  return {
    totals: {
      supply: est.totalSupplied,
      borrow: est.totalBorrowed,
      collateral: est.totalEffectiveCollateral,
      effectiveLiabilities: est.totalEffectiveLiabilities,
      borrowCap: est.borrowCap,
      borrowLimit: est.borrowLimit,
      netApy: est.netApy,
      supplyApy: est.supplyApy,
      borrowApy: est.borrowApy,
    },
    byReserve,
    backstop: {
      tokens: backstopEst.tokens,
      blnd: backstopEst.blnd,
      usdc: backstopEst.usdc,
      totalSpotValue: backstopEst.totalSpotValue,
      totalUnlockedQ4W: backstopEst.totalUnlockedQ4W,
      totalQ4W: backstopEst.totalQ4W,
      q4w: backstopEst.q4w,
      emissions: backstopEst.emissions,
    },
  };
}

async function getPoolAssetIds({ poolId, network }) {
  if (!poolId) throw new Error('poolId is required');
  const net = resolveNetwork(network);
  const pool = await PoolV2.load(net, poolId);
  return Array.from(pool.reserves.keys());
}

async function getAssetIdBySymbol({ poolId, symbol, network }) {
  if (!poolId) throw new Error('poolId is required');
  if (!symbol) throw new Error('symbol is required');
  const net = resolveNetwork(network);
  const pool = await PoolV2.load(net, poolId);
  const ids = Array.from(pool.reserves.keys());
  for (const id of ids) {
    try {
      const meta = await TokenMetadata.load(net, id);
      if (meta?.symbol?.toLowerCase() === symbol.toLowerCase()) {
        return id;
      }
    } catch (_) {
      // continue
    }
  }
  return undefined;
}

module.exports = {
  getUserBlendPositions,
  getPoolAssetIds,
  getAssetIdBySymbol,
};
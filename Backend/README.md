# Meridian

Credit analysis on Stellar:
- Fetches account transactions from Horizon.
- Computes monthly/overall metrics.
- Optionally enriches with Blend positions (supply/borrow/backstop).
- Builds a clear prompt and asks Gemini for a credit recommendation.
- Utilities for oracle/token/price resolution.

## Requirements
- Node.js 18+ (tested with Node 22)
- NPM
- Network access to Horizon/Soroban RPC

## Install
- npm install

Core deps:
- @stellar/stellar-sdk
- @blend-capital/blend-sdk
- @google/genai
- dotenv
- axios

## Environment (.env)
Copy and edit as needed:
```
# Horizon (default: testnet)
HORIZON_URL=https://horizon-testnet.stellar.org
# or for pubnet:
# HORIZON_URL=https://horizon.stellar.org

# Soroban RPC for Blend (default: testnet)
SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
# Pubnet example: https://mainnet.sorobanrpc.com

# Passphrase auto-derives from HORIZON_URL if not set
STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
# Pubnet: Public Global Stellar Network ; September 2015

# Gemini
GEMINI_API_KEY=your_gemini_api_key

# Optional Blend (skip if user never used Blend)
POOL_ID=C...  # Blend pool contract on the chosen network
```

Security:
- Do not commit .env.
- Rotate API keys if exposed.

## Project structure
- stellarService.js: end-to-end pipeline: transactions -> metrics/analysis -> Blend (optional) -> Gemini.
- ORCA/geminiService.js: builds prompt and calls Gemini.
- ORCA/blendService.js: reads Blend positions (expects { rpc, passphrase }).
- transactionsMetrics.js: computeMetrics, getCompleteAnalysis, TransactionMetrics.
- promptAux.js (or ORCA/promptAux.js): buildGetCompleteAnalysisExplanation.
- assetsContractGetter.js: classic asset SAC derivation and token lookup.
- historicalFetcher.js, priceService.js, stellarConverter.js: oracle/price utilities (optional).

Note: If ORCA/geminiService.js imports './promptAux', ensure promptAux.js is inside ORCA. Otherwise change import to '../promptAux'.

## Quick start

Programmatic call:
```
node -e 'require("./stellarService").getCreditAvailability("G...ACCOUNT")'
```

Run your API (if you have server.js wired):
- node server.js
- API server runs on port 3000 (adjust per your code)

## How it works

1) Fetch transactions (Horizon)
- Paged fetch via HORIZON_URL.
- Parses operations, amounts are human units (not stroops).
- Adds fee lines for source account.

2) Compute metrics
- computeMetrics returns:
  - byMonth: totals, counts, per-asset breakdown
  - overall: totals, net, first/last tx, months_active
- getCompleteAnalysis adds heuristic creditScore and suggestedCreditLimit.

3) Optional Blend
- If POOL_ID and Soroban RPC reachable, getUserBlendPositions enriches with:
  - totals (supply/borrow/collateral/limits/APYs)
  - byReserve breakdown
  - backstop (tokens/BLND/USDC/spot/Q4W)
- If unreachable or not configured, skipped gracefully.

4) Prompt and Gemini
- promptAux.buildGetCompleteAnalysisExplanation builds a concise prompt describing all fields.
- ORCA/geminiService.js sends it to Gemini (model: gemini-2.5-flash).

## Common env combos

Testnet (default):
- HORIZON_URL=https://horizon-testnet.stellar.org
- SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
- STELLAR_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"

Pubnet:
- HORIZON_URL=https://horizon.stellar.org
- SOROBAN_RPC_URL=https://mainnet.sorobanrpc.com
- STELLAR_NETWORK_PASSPHRASE="Public Global Stellar Network ; September 2015"

## Troubleshooting

- computeMetrics is not a function
  - Ensure transactionsMetrics.js exports: module.exports = { computeMetrics, getCompleteAnalysis, ... }
  - Import with: const { computeMetrics, getCompleteAnalysis } = require('./transactionsMetrics')

- SorobanRpc.Server is not a constructor
  - Use StellarSdk.rpc.Server in new SDKs.

- getaddrinfo ENOTFOUND soroban-rpc.testnet.stellar.org
  - Typo. Use https://soroban-testnet.stellar.org (helper normalizes common typos).

- userId is required (Blend)
  - Call getUserBlendPositions with named args: { userId, poolId, network }

- No Blend usage
  - Omit POOL_ID; service skips Blend and still calls Gemini.

- Invalid Stellar seed
  - MASTER_ACCOUNT_SECRET must start with S and be 56 chars.

## Example: integrate in code
```
const { getCreditAvailability } = require('./stellarService');

(async () => {
  const res = await getCreditAvailability(process.env.ACCOUNT_ID);
  console.log('Gemini credit decision:', res);
})();
```

## License
MIT
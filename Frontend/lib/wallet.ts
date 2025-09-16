import { createContext } from "react";
import {
  StellarWalletsKit,
  WalletNetwork,
  allowAllModules,
	ALBEDO_ID,
	XBULL_ID
} from '@creit.tech/stellar-wallets-kit';
import { walletSdk } from "@stellar/typescript-wallet-sdk";
import { Horizon, Networks, TransactionBuilder, Contract, nativeToScVal, Asset, Transaction, xdr } from "@stellar/stellar-sdk";

export const WalletContext = createContext<any>({

});
export const kit: StellarWalletsKit = new StellarWalletsKit({
	network: WalletNetwork.TESTNET,
	selectedWalletId: ALBEDO_ID,
	modules: allowAllModules(),
});

export async function getAccount(address : string) {
	const wallet = walletSdk.Wallet.TestNet()

	const account = await wallet
		.stellar()
		.account()
		.getInfo({ accountAddress: address });
	return account
}
const NETWORK_PASSPHRASE=WalletNetwork.TESTNET
function getContractIdForClassicAsset(assetCode : string, assetIssuer : string, passphrase = NETWORK_PASSPHRASE) {
  console.log(`\nAttempting to derive contract ID for classic asset: ${assetCode}...`);

  let classicAsset;
  if (assetCode.toLowerCase() === 'native') {
    classicAsset = Asset.native();
  } else {
    if (!assetIssuer) {
      throw new Error(`Issuer account is required for non-native asset '${assetCode}'.`);
    }
    classicAsset = new Asset(assetCode, assetIssuer);
  }

  // Derive deterministic SAC id directly from the Asset
  if (typeof classicAsset.contractId !== 'function') {
    throw new Error('This SDK version does not support Asset.contractId(passphrase). Update @stellar/stellar-sdk.');
  }
  const sacId = classicAsset.contractId(passphrase);
  return sacId;
}



export async function convertCurrencies(accountAddress : string) {
	const server = new Horizon.Server("https://horizon-testnet.stellar.org");
	const account = await server.loadAccount(accountAddress);

	const Oracle = new Contract("CCGHFXUB2SZ6FI6RIIQ4LFQOR24H34SYQW5A47AC3VUO2R5YCO7AMOLC");
	let totalUSDC = 0;

	for (const v of account.balances) {
		let address : string | any = null;
		let amount = parseFloat(v.balance);
		if (v.asset_type == 'credit_alphanum4' || v.asset_type == 'credit_alphanum12') {
			address = getContractIdForClassicAsset(v.asset_code, v.asset_issuer);
		} 
		else if (v.asset_type == "native") {
			address = '43C934A845205F0b514417d757d7235B8f53f1B9'
		}
		else {
			console.error(v)
			throw "Eita";
		}

		// Call Oracle to get last price to USDC
		let priceToUSDC = 1;
		try {
			const priceResult = await Oracle.call("lastprice", nativeToScVal(address), nativeToScVal("USDC"));
			console.log("Oracle result for", address, priceResult);
			// Try to extract a numeric value from the result
			if (priceResult && priceResult.toString) {
				const priceStr = priceResult.toString();
				const parsed = parseFloat(priceStr);
				if (!isNaN(parsed)) priceToUSDC = parsed;
			}
		} catch (e) {
			console.error("Oracle call failed for asset", address, e);
		}

		totalUSDC += amount * priceToUSDC;
	}

	console.log("Total USDC balance:", totalUSDC);
	return totalUSDC;
}

// Returns the total 24h change of all balances in USDC, reflecting both price and balance changes
export async function get24hChangeInUSDC(accountAddress: string) {
  const server = new Horizon.Server("https://horizon-testnet.stellar.org");
  const account = await server.loadAccount(accountAddress);
  const Oracle = new Contract("CCGHFXUB2SZ6FI6RIIQ4LFQOR24H34SYQW5A47AC3VUO2R5YCO7AMOLC");
  let totalChangeUSDC = 0;

  // Helper: fetch balances 24h ago by processing payment operations
  async function getBalances24hAgo(accountId: string) {
    const balances24hAgo: { [key: string]: number } = {};
    // Copy current balances as starting point
    for (const v of account.balances) {
      let key: string;
      if (v.asset_type === 'native') {
        key = 'native';
      } else if ((v.asset_type === 'credit_alphanum4' || v.asset_type === 'credit_alphanum12') && 'asset_code' in v && 'asset_issuer' in v) {
        key = v.asset_code + ':' + v.asset_issuer;
      } else {
        continue;
      }
      balances24hAgo[key] = parseFloat(v.balance);
    }
    // Get all payment operations in the last 24h
    const now = Math.floor(Date.now() / 1000);
    const since = now - 24 * 3600;
    let records: any[] = [];
    let page = await server.payments().forAccount(accountId).order('desc').limit(200).call();
    let done = false;
    while (!done && page.records.length > 0) {
      for (const op of page.records) {
        const opTime = Math.floor(new Date(op.created_at).getTime() / 1000);
        if (opTime < since) {
          done = true;
          break;
        }
        // Only process payment-like ops
        if ((op.type === 'payment' || op.type === 'path_payment_strict_receive' || op.type === 'path_payment_strict_send') && 'amount' in op) {
          records.push(op);
        }
      }
      if (done || page.records.length < 200) break;
      page = await page.next();
    }
    // Reverse apply payments to reconstruct balances 24h ago
    for (const op of records) {
      let key: string;
      let amount = parseFloat(op.amount || '0');
      if (op.asset_type === 'native') {
        key = 'native';
      } else if ('asset_code' in op && 'asset_issuer' in op) {
        key = op.asset_code + ':' + op.asset_issuer;
      } else {
        continue;
      }
      if (op.to === accountId) {
        balances24hAgo[key] -= amount;
      } else if (op.from === accountId) {
        balances24hAgo[key] += amount;
      }
    }
    return balances24hAgo;
  }

  const balances24hAgo = await getBalances24hAgo(account.account_id);

  for (const v of account.balances) {
    let address;
    let amountNow = parseFloat(v.balance);
    let key: string;
    if (v.asset_type === 'native') {
      key = 'native';
    } else if ((v.asset_type === 'credit_alphanum4' || v.asset_type === 'credit_alphanum12') && 'asset_code' in v && 'asset_issuer' in v) {
      key = v.asset_code + ':' + v.asset_issuer;
    } else {
      continue;
    }
    let amount24hAgo = balances24hAgo[key] || 0;
    if (v.asset_type == 'credit_alphanum4' || v.asset_type == 'credit_alphanum12') {
      address = getContractIdForClassicAsset(v.asset_code, v.asset_issuer);
    } else if (v.asset_type == "native") {
      address = '43C934A845205F0b514417d757d7235B8f53f1B9';
    } else {
      continue;
    }
    let priceNow = 1;
    let price24hAgo = 1;
    try {
      // Current price
      const nowResult = await Oracle.call("lastprice", nativeToScVal(address), nativeToScVal("USDC"));
      if (nowResult && nowResult.toString) {
        const priceStr = nowResult.toString();
        const parsed = parseFloat(priceStr);
        if (!isNaN(parsed)) priceNow = parsed;
      }
      // 24h ago price
      const agoResult = await Oracle.call("lastprice", nativeToScVal(address), nativeToScVal("USDC"), nativeToScVal("24h"));
      if (agoResult && agoResult.toString) {
        const priceStr = agoResult.toString();
        const parsed = parseFloat(priceStr);
        if (!isNaN(parsed)) price24hAgo = parsed;
      }
    } catch (e) {
      console.error("Oracle or balance call failed for asset", address, e);
    }
    // Change in USDC for this asset
    const change = (amountNow * priceNow) - (amount24hAgo * price24hAgo);
    totalChangeUSDC += change;
  }
  console.log("Total 24h change in USDC (price and balance):", totalChangeUSDC);
  return totalChangeUSDC;
}
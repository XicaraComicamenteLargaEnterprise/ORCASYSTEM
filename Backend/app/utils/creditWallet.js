const { Horizon, Keypair, Operation, Networks, Asset, TransactionBuilder, xdr } = require("@stellar/stellar-sdk");
const { PositionsEstimate, PoolV2, PoolContract, RequestType } = require("@blend-capital/blend-sdk");
const admin = require('firebase-admin');

// Configure Stellar SDK for testnet (change to Production for mainnet)
const server = new Horizon.Server('https://horizon-testnet.stellar.org');

const poolId = process.env.POOL_ID;
const issuerId = process.env.ISSUER_ID;
const issuerKey = process.env.ISSUER_KEY;

async function createCreditWallet() {
    try {
        // Generate new account keypair
        const newAccountKeypair = Keypair.random();
        const newAccountId = newAccountKeypair.publicKey();
        const newAccountSecret = newAccountKeypair.secret();


        // Fund the new account (for testnet, use friendbot)
        await server.friendbot(newAccountId).call();
        
        // Load the new account
        const newAccount = await server.loadAccount(newAccountId);
        
        // Create XCLEC asset
        const xclecAsset = new Asset('XCLEC', issuerId);
        
        // Create trustline transaction
        const trustlineTransaction = new TransactionBuilder(newAccount, {
            fee: await server.fetchBaseFee(),
            networkPassphrase: Networks.TESTNET
        })
        .addOperation(Operation.changeTrust({
            asset: xclecAsset,
            limit: '1000000'
        }))
        .setTimeout(180)
        .build();

        // Sign and submit trustline transaction
        trustlineTransaction.sign(newAccountKeypair);
        await server.submitTransaction(trustlineTransaction);

        // Load issuer account and approve the trustline
        const issuerAccount = await server.loadAccount(issuerId);
        const issuerKeypair = Keypair.fromSecret(issuerKey);
        
        const allowTrustTransaction = new TransactionBuilder(issuerAccount, {
            fee: await server.fetchBaseFee(),
            networkPassphrase: Networks.TESTNET
        })
        .addOperation(Operation.allowTrust({
            trustor: newAccountId,
            assetCode: 'XCLEC',
            authorize: true
        }))
        .setTimeout(180)
        .build();

        allowTrustTransaction.sign(issuerKeypair);
        await server.submitTransaction(allowTrustTransaction);

        // Load updated account
        const updatedAccount = await server.loadAccount(newAccountId);
        
        // Remove account signers and set master weight to 0 (controlled by issuer only)
        const controlTransaction = new TransactionBuilder(updatedAccount, {
            fee: await server.fetchBaseFee(),
            networkPassphrase: Networks.TESTNET
        })
        .addOperation(Operation.setOptions({
            masterWeight: 0,
            lowThreshold: 1,
            medThreshold: 1,
            highThreshold: 1,
            signer: {
                ed25519PublicKey: issuerId,
                weight: 1
            }
        }))
        .setTimeout(180)
        .build();

        controlTransaction.sign(newAccountKeypair);
        await server.submitTransaction(controlTransaction);
        
        // Save account data to Firestore
        const db = admin.firestore();

        await db.collection('creditWallets').doc(newAccountId).set({
            accountId: newAccountId,
            secretKey: newAccountSecret,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            issuerId: issuerId,
            status: 'active'
        });

        return {
            accountId: newAccountId,
            success: true,
            message: 'Account created, trustline established, and control transferred to issuer'
        };
        
    } catch (error) {
        console.error('Error creating credit wallet:', error);
        throw error;
    }
}

async function getAvailableBalance(accountId) {
    const pool = await PoolV2.load({
        rpc: "https://soroban-testnet.stellar.org",
        passphrase: Networks.TESTNET
    }, poolId);
    const user = await pool.loadUser(accountId);
    const pOracle = await pool.loadOracle();

    if (!user) {
        throw new Error('User not found in pool');
    }
    
    if (!user.positions) {
        throw new Error('Unable to locate user positions');
    }

    const pe = PositionsEstimate.build(pool, pOracle, user.positions);

    return (pe.borrowCap, pe.totalBorrowed);
}

async function fundUser(accountId, amount) {
    const account = await server.loadAccount(accountId);

    const { bcap, tb } = await getAvailableBalance(accountId);
    
    const pool_contract = new PoolContract(poolId);

    const res = amount - bcap;

    if (res <= 0) {
        return;
    }

    const supply_op = xdr.Operation.fromXDR(
        pool_contract.submit({
            from: accountId,
            spender: accountId,
            to: accountId,
            requests: [
                {
                    amount: res,
                    request_type: RequestType.SupplyCollateral,
                    address: 'CDFR4DPNSBXNCMG74FJTEGSUYLTHEVWXFTAHHJU74UR7QQ4G7VVZEBXN',
                },
            ],
        }),
        'base64'
    );

    const tx = new TransactionBuilder(account, {
        fee: await server.fetchBaseFee(),
        networkPassphrase: Networks.TESTNET,
    })
    .addOperation(
        Operation.payment({
            destination: accountId,
            asset: credit_token,
            amount: res,
        })
    )
    .addOperation(supply_op)
    .setTimeout(100)
    .build();

    tx.sign(issuerKey);
    await server.submitTransaction(tx);

    const coll = new TransactionBuilder(account, {
        fee: await server.fetchBaseFee(),
        networkPassphrase: Networks.TESTNET,
    })
    .addOperation(
        
    )
}

module.exports = { createCreditWallet, getAvailableBalance, fundUser };
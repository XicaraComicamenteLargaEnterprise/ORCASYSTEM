/**
 * Example usage of the Firebase utility
 * This file demonstrates how to use the firebaseClient utility
 */

const {
  initializeFirebase,
  getFirestore,
  getAuth,
  addDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  queryDocuments,
  closeFirebase
} = require('./firebaseClient');

// Example: Credit Analysis Storage
async function exampleUsage() {
  try {
    // Initialize Firebase (called automatically by other functions)
    console.log('Initializing Firebase...');
    initializeFirebase();

    // Example 1: Store credit analysis result
    const creditAnalysis = {
      accountId: 'GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      creditScore: 750,
      maxCreditLimit: 10000,
      riskLevel: 'medium',
      analysisDate: new Date().toISOString(),
      factors: {
        transactionHistory: 'positive',
        accountAge: 365, // days
        averageBalance: 5000
      }
    };

    console.log('Adding credit analysis document...');
    const result = await addDocument('creditAnalyses', creditAnalysis);
    console.log('Document added with ID:', result.id);

    // Example 2: Retrieve the document
    console.log('Retrieving document...');
    const retrieved = await getDocument('creditAnalyses', result.id);
    console.log('Retrieved document:', retrieved);

    // Example 3: Update the document
    console.log('Updating document...');
    await updateDocument('creditAnalyses', result.id, {
      creditScore: 780,
      lastUpdated: new Date().toISOString()
    });

    // Example 4: Query documents by account ID
    console.log('Querying documents...');
    const analyses = await queryDocuments('creditAnalyses', [
      { field: 'accountId', operator: '==', value: creditAnalysis.accountId }
    ], {
      orderBy: { field: 'analysisDate', direction: 'desc' },
      limit: 10
    });
    console.log('Found analyses:', analyses.length);

    // Example 5: Using Firestore directly for complex operations
    const firestore = getFirestore();
    const batch = firestore.batch();
    
    // Batch operations
    const doc1Ref = firestore.collection('creditAnalyses').doc();
    const doc2Ref = firestore.collection('creditAnalyses').doc();
    
    batch.set(doc1Ref, { ...creditAnalysis, accountId: 'ACCOUNT_1' });
    batch.set(doc2Ref, { ...creditAnalysis, accountId: 'ACCOUNT_2' });
    
    await batch.commit();
    console.log('Batch operations completed');

    // Example 6: Using Firebase Auth (if needed)
    const auth = getAuth();
    console.log('Firebase Auth initialized');

    // Clean up the example documents
    console.log('Cleaning up example documents...');
    await deleteDocument('creditAnalyses', result.id);
    await deleteDocument('creditAnalyses', doc1Ref.id);
    await deleteDocument('creditAnalyses', doc2Ref.id);

  } catch (error) {
    console.error('Example usage error:', error);
  }
}

// Example: Store user account mapping
async function storeAccountMapping(stellarAccountId, userId, metadata = {}) {
  const accountMapping = {
    stellarAccountId,
    userId,
    createdAt: new Date().toISOString(),
    ...metadata
  };

  return await addDocument('accountMappings', accountMapping, stellarAccountId);
}

// Example: Get user's credit history
async function getUserCreditHistory(userId, limit = 10) {
  return await queryDocuments('creditAnalyses', [
    { field: 'userId', operator: '==', value: userId }
  ], {
    orderBy: { field: 'analysisDate', direction: 'desc' },
    limit
  });
}

// Example: Store transaction metrics
async function storeTransactionMetrics(accountId, metrics) {
  const metricsData = {
    accountId,
    ...metrics,
    timestamp: new Date().toISOString()
  };

  return await addDocument('transactionMetrics', metricsData);
}

module.exports = {
  exampleUsage,
  storeAccountMapping,
  getUserCreditHistory,
  storeTransactionMetrics
};

// Uncomment to run examples
// exampleUsage().then(() => process.exit(0));

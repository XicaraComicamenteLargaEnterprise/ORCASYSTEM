/**
 * Firebase service for storing and retrieving credit analysis data
 */

const {
  addDocument,
  getDocument,
  updateDocument,
  queryDocuments,
  getFirestore
} = require('../utils/firebaseClient');

/**
 * Store credit analysis result in Firebase
 * @param {string} accountId - Stellar account ID
 * @param {Object} creditData - Credit analysis result
 * @param {string} token - Processing token for tracking
 * @returns {Promise<Object>} Stored document info
 */
async function storeCreditAnalysis(accountId, creditData, token = null) {
  try {
    const analysisData = {
      accountId,
      token,
      ...creditData,
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };

    // Use token as document ID if provided, otherwise auto-generate
    const result = await addDocument('creditAnalyses', analysisData, token);
    console.log(`[firebaseService] Stored credit analysis for account ${accountId}${token ? ` with token ${token}` : ''}`);
    
    return result;
  } catch (error) {
    console.error('[firebaseService] Error storing credit analysis:', error);
    throw error;
  }
}

/**
 * Retrieve credit analysis by token
 * @param {string} token - Analysis token
 * @returns {Promise<Object|null>} Credit analysis data or null if not found
 */
async function getCreditAnalysisByToken(token) {
  try {
    const result = await getDocument('creditAnalyses', token);
    return result;
  } catch (error) {
    console.error('[firebaseService] Error retrieving credit analysis by token:', error);
    throw error;
  }
}

/**
 * Retrieve credit analysis history for an account
 * @param {string} accountId - Stellar account ID
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} Array of credit analyses
 */
async function getCreditAnalysisHistory(accountId, limit = 10) {
  try {
    const analyses = await queryDocuments('creditAnalyses', [
      { field: 'accountId', operator: '==', value: accountId }
    ], {
      orderBy: { field: 'createdAt', direction: 'desc' },
      limit
    });

    console.log(`[firebaseService] Retrieved ${analyses.length} credit analyses for account ${accountId}`);
    return analyses;
  } catch (error) {
    console.error('[firebaseService] Error retrieving credit analysis history:', error);
    throw error;
  }
}

/**
 * Update credit analysis status
 * @param {string} token - Analysis token
 * @param {string} status - New status ('processing', 'done', 'error')
 * @param {Object} additionalData - Additional data to update
 * @returns {Promise<Object>} Update result
 */
async function updateCreditAnalysisStatus(token, status, additionalData = {}) {
  try {
    const updateData = {
      status,
      lastUpdated: new Date().toISOString(),
      ...additionalData
    };

    const result = await updateDocument('creditAnalyses', token, updateData);
    console.log(`[firebaseService] Updated credit analysis ${token} status to ${status}`);
    
    return result;
  } catch (error) {
    console.error('[firebaseService] Error updating credit analysis status:', error);
    throw error;
  }
}

/**
 * Store transaction metrics for an account
 * @param {string} accountId - Stellar account ID
 * @param {Object} metrics - Transaction metrics data
 * @returns {Promise<Object>} Stored document info
 */
async function storeTransactionMetrics(accountId, metrics) {
  try {
    const metricsData = {
      accountId,
      ...metrics,
      timestamp: new Date().toISOString()
    };

    const result = await addDocument('transactionMetrics', metricsData);
    console.log(`[firebaseService] Stored transaction metrics for account ${accountId}`);
    
    return result;
  } catch (error) {
    console.error('[firebaseService] Error storing transaction metrics:', error);
    throw error;
  }
}

/**
 * Get latest transaction metrics for an account
 * @param {string} accountId - Stellar account ID
 * @returns {Promise<Object|null>} Latest metrics or null if not found
 */
async function getLatestTransactionMetrics(accountId) {
  try {
    const metrics = await queryDocuments('transactionMetrics', [
      { field: 'accountId', operator: '==', value: accountId }
    ], {
      orderBy: { field: 'timestamp', direction: 'desc' },
      limit: 1
    });

    return metrics.length > 0 ? metrics[0] : null;
  } catch (error) {
    console.error('[firebaseService] Error retrieving transaction metrics:', error);
    throw error;
  }
}

/**
 * Store user account mapping
 * @param {string} stellarAccountId - Stellar account ID
 * @param {string} userId - User ID
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} Stored document info
 */
async function storeAccountMapping(stellarAccountId, userId, metadata = {}) {
  try {
    const mappingData = {
      stellarAccountId,
      userId,
      createdAt: new Date().toISOString(),
      ...metadata
    };

    // Use stellar account ID as document ID
    const result = await addDocument('accountMappings', mappingData, stellarAccountId);
    console.log(`[firebaseService] Stored account mapping for ${stellarAccountId} -> ${userId}`);
    
    return result;
  } catch (error) {
    console.error('[firebaseService] Error storing account mapping:', error);
    throw error;
  }
}

/**
 * Get user ID from stellar account ID
 * @param {string} stellarAccountId - Stellar account ID
 * @returns {Promise<string|null>} User ID or null if not found
 */
async function getUserIdFromAccount(stellarAccountId) {
  try {
    const mapping = await getDocument('accountMappings', stellarAccountId);
    return mapping ? mapping.userId : null;
  } catch (error) {
    console.error('[firebaseService] Error retrieving user ID from account:', error);
    throw error;
  }
}

/**
 * Batch operations for storing multiple credit analyses
 * @param {Array} analyses - Array of credit analysis objects
 * @returns {Promise<void>}
 */
async function batchStoreCreditAnalyses(analyses) {
  try {
    const firestore = getFirestore();
    const batch = firestore.batch();

    analyses.forEach(analysis => {
      const docRef = analysis.token 
        ? firestore.collection('creditAnalyses').doc(analysis.token)
        : firestore.collection('creditAnalyses').doc();
        
      batch.set(docRef, {
        ...analysis,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      });
    });

    await batch.commit();
    console.log(`[firebaseService] Batch stored ${analyses.length} credit analyses`);
  } catch (error) {
    console.error('[firebaseService] Error in batch store credit analyses:', error);
    throw error;
  }
}

/**
 * Clean up old credit analyses (older than specified days)
 * @param {number} daysOld - Number of days to keep
 * @returns {Promise<number>} Number of deleted documents
 */
async function cleanupOldAnalyses(daysOld = 30) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const firestore = getFirestore();
    const oldAnalyses = await firestore
      .collection('creditAnalyses')
      .where('createdAt', '<', cutoffDate.toISOString())
      .get();

    const batch = firestore.batch();
    let deleteCount = 0;

    oldAnalyses.forEach(doc => {
      batch.delete(doc.ref);
      deleteCount++;
    });

    if (deleteCount > 0) {
      await batch.commit();
      console.log(`[firebaseService] Cleaned up ${deleteCount} old credit analyses`);
    }

    return deleteCount;
  } catch (error) {
    console.error('[firebaseService] Error cleaning up old analyses:', error);
    throw error;
  }
}

module.exports = {
  storeCreditAnalysis,
  getCreditAnalysisByToken,
  getCreditAnalysisHistory,
  updateCreditAnalysisStatus,
  storeTransactionMetrics,
  getLatestTransactionMetrics,
  storeAccountMapping,
  getUserIdFromAccount,
  batchStoreCreditAnalyses,
  cleanupOldAnalyses
};

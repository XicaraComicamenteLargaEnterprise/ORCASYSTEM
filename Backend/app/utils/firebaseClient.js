const admin = require('firebase-admin');
const path = require('path');

// Path to the service account key file (relative to project root)
const serviceAccountPath = path.join(__dirname, '../../xicara-5a521-firebase-adminsdk-fbsvc-e31185d667.json');

let firebaseApp = null;
let firestoreClient = null;

/**
 * Initialize Firebase Admin SDK
 * @returns {admin.app.App} Firebase Admin App instance
 */
function initializeFirebase() {
  if (firebaseApp) {
    return firebaseApp;
  }

  try {
    // Check if Firebase is already initialized
    if (admin.apps.length === 0) {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(require(serviceAccountPath)),
        // Add any other configuration options if needed
        // databaseURL: 'https://your-project-id.firebaseio.com' // if using Realtime Database
      });
    } else {
      firebaseApp = admin.apps[0];
    }

    console.log('Firebase Admin SDK initialized successfully');
    return firebaseApp;
  } catch (error) {
    console.error('Error initializing Firebase Admin SDK:', error);
    throw error;
  }
}

/**
 * Get Firestore client instance
 * @returns {admin.firestore.Firestore} Firestore client
 */
function getFirestore() {
  if (!firestoreClient) {
    const app = initializeFirebase();
    firestoreClient = admin.firestore(app);
    
    // Optional: Configure Firestore settings
    firestoreClient.settings({
      ignoreUndefinedProperties: true
    });
  }
  
  return firestoreClient;
}

/**
 * Get Firebase Auth client instance
 * @returns {admin.auth.Auth} Firebase Auth client
 */
function getAuth() {
  const app = initializeFirebase();
  return admin.auth(app);
}

/**
 * Helper function to create a document reference
 * @param {string} collectionPath - Path to the collection
 * @param {string} documentId - Document ID (optional, auto-generated if not provided)
 * @returns {admin.firestore.DocumentReference} Document reference
 */
function createDocRef(collectionPath, documentId = null) {
  const firestore = getFirestore();
  const collection = firestore.collection(collectionPath);
  
  if (documentId) {
    return collection.doc(documentId);
  }
  
  return collection.doc(); // Auto-generate ID
}

/**
 * Helper function to get a collection reference
 * @param {string} collectionPath - Path to the collection
 * @returns {admin.firestore.CollectionReference} Collection reference
 */
function getCollection(collectionPath) {
  const firestore = getFirestore();
  return firestore.collection(collectionPath);
}

/**
 * Helper function to add a document to a collection
 * @param {string} collectionPath - Path to the collection
 * @param {Object} data - Document data
 * @param {string} documentId - Optional document ID
 * @returns {Promise<admin.firestore.WriteResult|admin.firestore.DocumentReference>}
 */
async function addDocument(collectionPath, data, documentId = null) {
  try {
    const firestore = getFirestore();
    const collection = firestore.collection(collectionPath);
    
    if (documentId) {
      // Set document with specific ID
      const docRef = collection.doc(documentId);
      const result = await docRef.set(data);
      return { id: documentId, writeTime: result.writeTime };
    } else {
      // Add document with auto-generated ID
      const docRef = await collection.add(data);
      return { id: docRef.id, writeTime: null };
    }
  } catch (error) {
    console.error('Error adding document:', error);
    throw error;
  }
}

/**
 * Helper function to get a document by ID
 * @param {string} collectionPath - Path to the collection
 * @param {string} documentId - Document ID
 * @returns {Promise<Object|null>} Document data or null if not found
 */
async function getDocument(collectionPath, documentId) {
  try {
    const firestore = getFirestore();
    const docRef = firestore.collection(collectionPath).doc(documentId);
    const doc = await docRef.get();
    
    if (doc.exists) {
      return { id: doc.id, ...doc.data() };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting document:', error);
    throw error;
  }
}

/**
 * Helper function to update a document
 * @param {string} collectionPath - Path to the collection
 * @param {string} documentId - Document ID
 * @param {Object} data - Data to update
 * @returns {Promise<admin.firestore.WriteResult>}
 */
async function updateDocument(collectionPath, documentId, data) {
  try {
    const firestore = getFirestore();
    const docRef = firestore.collection(collectionPath).doc(documentId);
    const result = await docRef.update(data);
    return result;
  } catch (error) {
    console.error('Error updating document:', error);
    throw error;
  }
}

/**
 * Helper function to delete a document
 * @param {string} collectionPath - Path to the collection
 * @param {string} documentId - Document ID
 * @returns {Promise<admin.firestore.WriteResult>}
 */
async function deleteDocument(collectionPath, documentId) {
  try {
    const firestore = getFirestore();
    const docRef = firestore.collection(collectionPath).doc(documentId);
    const result = await docRef.delete();
    return result;
  } catch (error) {
    console.error('Error deleting document:', error);
    throw error;
  }
}

/**
 * Helper function to query documents
 * @param {string} collectionPath - Path to the collection
 * @param {Array} filters - Array of filter objects: [{ field, operator, value }]
 * @param {Object} options - Query options: { limit, orderBy: { field, direction } }
 * @returns {Promise<Array>} Array of documents
 */
async function queryDocuments(collectionPath, filters = [], options = {}) {
  try {
    const firestore = getFirestore();
    let query = firestore.collection(collectionPath);
    
    // Apply filters
    filters.forEach(filter => {
      query = query.where(filter.field, filter.operator, filter.value);
    });
    
    // Apply ordering
    if (options.orderBy) {
      query = query.orderBy(options.orderBy.field, options.orderBy.direction || 'asc');
    }
    
    // Apply limit
    if (options.limit) {
      query = query.limit(options.limit);
    }
    
    const snapshot = await query.get();
    const documents = [];
    
    snapshot.forEach(doc => {
      documents.push({ id: doc.id, ...doc.data() });
    });
    
    return documents;
  } catch (error) {
    console.error('Error querying documents:', error);
    throw error;
  }
}

/**
 * Gracefully close Firebase connection
 */
async function closeFirebase() {
  try {
    if (firebaseApp) {
      await firebaseApp.delete();
      firebaseApp = null;
      firestoreClient = null;
      console.log('Firebase connection closed');
    }
  } catch (error) {
    console.error('Error closing Firebase connection:', error);
    throw error;
  }
}

module.exports = {
  initializeFirebase,
  getFirestore,
  getAuth,
  createDocRef,
  getCollection,
  addDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  queryDocuments,
  closeFirebase,
  // Export admin for advanced usage
  admin
};

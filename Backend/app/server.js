const express = require('express');
// const bodyParser = require('body-parser'); // not needed; use express.json()
const { getCreditAvailability } = require('./services/stellarService');
const { createCreditWallet, fundUser } = require('./utils/creditWallet');
const cors = require('cors');

const { 
  storeCreditAnalysis, 
  updateCreditAnalysisStatus,
  getCreditAnalysisByToken,
  getCreditAnalysisHistory 
} = require('./services/firebaseService');
const dotenv = require('dotenv');
dotenv.config();

const app = express();
app.use(cors({ credentials: true, origin: process.env.VITE_URL }));
app.use(express.json()); // replace bodyParser

// In-memory store for results by token
const creditResults = new Map();
const CLEANUP_TTL_MS = Number(process.env.CLEANUP_TTL_MS || 1000 * 60 * 30); // 30m
const CLEANUP_INTERVAL_MS = Number(process.env.CLEANUP_INTERVAL_MS || 1000 * 60 * 5); // 5m

setInterval(() => {
  const now = Date.now();
  let removed = 0;
  for (const [accountId, rec] of creditResults.entries()) {
    if (rec && rec.createdAt && now - rec.createdAt > CLEANUP_TTL_MS) {
      creditResults.delete(accountId);
      removed++;
    }
  }
  if (removed) console.log(`[server] Cleaned ${removed} expired account result(s)`);
}, CLEANUP_INTERVAL_MS).unref();

// POST /credit-availability { accountId: '...' }
app.post('/credit-availability', async (req, res) => {
  const { accountId } = req.body || {};
  if (!accountId) {
    return res.status(400).json({ error: 'Missing accountId' });
  }

  try {
    // Store initial processing state in both memory and Firebase
    const processingState = {
      accountId,
      status: 'processing',
      createdAt: Date.now(),
    };
    
    creditResults.set(accountId, processingState);
    
    // Store in Firebase with processing status (using accountId as document ID)
    await storeCreditAnalysis(accountId, { status: 'processing' }, accountId);

    // Start async processing
    getCreditAvailability(accountId)
      .then(async (credit) => {
        const completedState = {
          accountId,
          status: 'done',
          credit,
          createdAt: Date.now(),
        };
        
        // Update memory store
        creditResults.set(accountId, completedState);

        await fundUser(accountId, credit.credit_limit);
        
        // Update Firebase with results
        await updateCreditAnalysisStatus(accountId, 'completed', { credit });
      })
      .catch(async (err) => {
        const errorState = {
          accountId,
          status: 'error',
          error: err?.message || String(err),
          createdAt: Date.now(),
        };
        
        // Update memory store
        creditResults.set(accountId, errorState);
        
        // Update Firebase with error
        await updateCreditAnalysisStatus(accountId, 'error', { error: err?.message || String(err) });
      });

    return res.status(202).json({ accountId, status: 'processing' });
  } catch (error) {
    console.error('Error initiating credit analysis:', error);
    return res.status(500).json({ error: 'Failed to initiate credit analysis' });
  }
});

// GET /credit-availability/:accountId
app.get('/credit-availability/:accountId', async (req, res) => {
  const { accountId } = req.params || {};
  try {
    // First check memory store for fast access
    let rec = creditResults.get(accountId);
    
    // If not in memory, try Firebase
    if (!rec) {
      const firebaseRec = await getCreditAnalysisByToken(accountId);
      if (firebaseRec) {
        // Convert Firebase timestamp to memory store format
        rec = {
          accountId: firebaseRec.accountId,
          status: firebaseRec.status,
          credit: firebaseRec.credit,
          error: firebaseRec.error,
          createdAt: new Date(firebaseRec.createdAt).getTime(),
        };
        
        // Cache in memory for future requests
        creditResults.set(accountId, rec);
      }
    }
    
    if (!rec) {
      return res.status(404).json({ error: 'Result not found or expired', status: 'idle' });
    }
    
    if (rec.status === 'processing') {
      return res.status(202).json(rec);
    }
    if (rec.status === 'error') {
      return res.status(500).json(rec);
    }
    // done
    return res.json(rec);
  } catch (error) {
    console.error('Error retrieving credit analysis:', error);
    return res.status(500).json({ error: 'Failed to retrieve credit analysis' });
  }
});

// GET /credit-history/:accountId - Get credit analysis history for an account
app.get('/credit-history/:accountId', async (req, res) => {
  const { accountId } = req.params || {};
  const { limit = 10 } = req.query || {};
  if (!accountId) {
    return res.status(400).json({ error: 'Missing accountId' });
  }
  
  try {
    const history = await getCreditAnalysisHistory(accountId, parseInt(limit));
    return res.json({
      accountId,
      history,
      count: history.length
    });
  } catch (error) {
    console.error('Error retrieving credit history:', error);
    return res.status(500).json({ error: 'Failed to retrieve credit history' });
  }
});

app.get('/register-wallet', (req, res) => {
  const { address } = req.query || {};
  if (!address) {
    return res.status(400).json({ error: 'Missing address' });
  }

  createCreditWallet()

  return res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});

// Handle server errors
server.on('error', (err) => {
  console.error('Server error:', err);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
  });
});

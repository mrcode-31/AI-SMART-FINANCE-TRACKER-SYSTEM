import express from 'express';
import protect from '../middleware/auth.js';
import {
  getInsights,
  getPredictions,
  getTips,
  getHealthScore,
} from '../controllers/aiController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// GET /api/ai/insights?months=6   — full AI analysis (chart data + predictions + tips + score)
router.get('/insights', getInsights);

// GET /api/ai/predict?months=6    — next-month income & expense predictions
router.get('/predict', getPredictions);

// GET /api/ai/tips?months=3       — spending tips & insights text
router.get('/tips', getTips);

// GET /api/ai/health-score        — financial health score (0–100)
router.get('/health-score', getHealthScore);

export default router;

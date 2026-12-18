import { Router } from 'express';
import { getAccountAnalytics, syncAnalytics, applyStrategicShifts } from '../controllers/analyticsController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

// All analytics routes require authentication
router.use(verifyToken);

/**
 * @route GET /api/analytics
 * @desc Get account performance and AI insights
 */
router.get('/', getAccountAnalytics);

/**
 * @route POST /api/analytics/sync
 * @desc Force synchronizing Twitter analytics and regenerating AI recommendations
 */
router.post('/sync', syncAnalytics);

/**
 * @route POST /api/analytics/apply-shifts
 * @desc Apply recommendations to regenerate scheduled posting slots
 */
router.post('/apply-shifts', applyStrategicShifts);

export default router;


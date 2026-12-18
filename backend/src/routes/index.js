import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './authRoutes.js';
import jobRoutes from './jobRoutes.js';
import campaignRoutes from './campaignRoutes.js';
import accountRoutes from './accountRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import dlqRoutes from './dlqRoutes.js';
import agentRoutes from './agentRoutes.js';
import postRoutes from './postRoutes.js';
import paymentRoutes from './paymentRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/accounts', accountRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/dlq', dlqRoutes);
router.use('/agent', agentRoutes);
router.use('/posts', postRoutes);
router.use('/jobs', jobRoutes); // Fixed: Dedicated mount point instead of /
router.use('/campaigns', campaignRoutes);
router.use('/payments', paymentRoutes);

export default router;

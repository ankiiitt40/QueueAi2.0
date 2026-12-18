import { Router } from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { generateAndScheduleCampaign, resumeCampaign, getCampaignStatus } from '../controllers/campaignController.js';

const router = Router();
router.use(verifyToken);
router.post('/generate-and-schedule', generateAndScheduleCampaign);
router.post('/:campaignId/resume', resumeCampaign);
router.get('/:campaignId', getCampaignStatus);

export default router;

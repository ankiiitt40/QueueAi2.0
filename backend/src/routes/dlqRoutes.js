import { Router } from 'express';
import { getFailedJobs, retryFailedJob } from '../controllers/dlqController.js';
import { verifyToken, roleCheck } from '../middleware/authMiddleware.js';

const router = Router();

// Secure these routes - only authenticated users can see their failed jobs
router.use(verifyToken);

router.get('/jobs', getFailedJobs);
router.post('/retry/:id', retryFailedJob);

export default router;

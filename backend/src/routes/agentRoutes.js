import { Router } from 'express';
import { executeAgentTask } from '../controllers/agentController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(verifyToken);

router.post('/task', executeAgentTask);

export default router;

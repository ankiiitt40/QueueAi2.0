import { reconcilePublication } from '../services/reconcile.js';
import { Router } from 'express';
import { getPostStats, getPostHistory, deployPostNow, deletePost, generatePost, getGeneratedPosts, bulkClearFailures, retryPost } from '../controllers/postController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { validate, postSchemas } from '../middleware/validationMiddleware.js';
import { checkCredits } from '../middleware/creditGuard.js';

const router = Router();

router.use(verifyToken);
router.post('/:id/reconcile', validate(postSchemas.deploy), reconcilePublication);

router.delete('/bulk-clear-failures', bulkClearFailures);
router.post('/:id/retry', retryPost);
router.get('/', getGeneratedPosts);
router.get('/stats', getPostStats);
router.get('/history', getPostHistory);
router.post('/generate', checkCredits, validate(postSchemas.generate), generatePost);
router.post('/:id/deploy', validate(postSchemas.deploy), deployPostNow);
router.delete('/:id', deletePost);

export default router;

import { Router } from 'express';
import { getAccounts, updateAccountContext, updateAccountScheduling, getTwitterAuthUrl, twitterAuthCallback, deleteAccount, startConnection, pollConnection, cancelConnectionHandler } from '../controllers/accountController.js';

import { verifyToken } from '../middleware/authMiddleware.js';
import { validate, accountSchemas } from '../middleware/validationMiddleware.js';

const router = Router();

// 🔓 PUBLIC: Traditional GET Callback (for direct redirects)
router.get('/auth/callback', twitterAuthCallback);

// 🔐 PROTECTED: Frontend AJAX Callback (requires user identity)
router.post('/auth/callback', verifyToken, twitterAuthCallback);

// 🔐 PROTECTED: All other account routes
router.use(verifyToken);

router.get('/auth/url', getTwitterAuthUrl);
router.get('/auth-url', getTwitterAuthUrl); // Alias for frontend compatibility

router.post('/connection/start', startConnection);
router.get('/connection/:connectionId', pollConnection);
router.post('/connection/:connectionId/cancel', cancelConnectionHandler);
router.get('/', getAccounts);
router.patch('/:id/context', validate(accountSchemas.updateContext), updateAccountContext);
router.patch('/:id/scheduling', validate(accountSchemas.updateScheduling), updateAccountScheduling);
router.patch('/:id/settings', updateAccountScheduling); // Alias for flexible frontend naming
router.delete('/:id', deleteAccount);

export default router;

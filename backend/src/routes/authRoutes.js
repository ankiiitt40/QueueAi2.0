import { Router } from 'express';
import { register, login, logout, getMe, twitterLogin, twitterCallback } from '../controllers/authController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { validate, authSchemas } from '../middleware/validationMiddleware.js';

const router = Router();

router.post('/register', validate(authSchemas.register), register);
router.post('/login', validate(authSchemas.login), login);
router.post('/logout', logout);
router.get('/me', verifyToken, getMe);

// Twitter OAuth 2.0 PKCE Routes
router.get('/twitter', verifyToken, twitterLogin);
router.get('/twitter/callback', twitterCallback);

export default router;

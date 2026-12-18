import express from 'express';
import { createOrder, verifyPayment } from '../controllers/paymentController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken); // All payment routes require authentication

router.post('/create-order', createOrder);
router.post('/verify', verifyPayment);

export default router;

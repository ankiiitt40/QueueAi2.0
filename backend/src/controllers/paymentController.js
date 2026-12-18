import Razorpay from 'razorpay';
import crypto from 'crypto';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import logger from '../utils/logger.js';

const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

/**
 * @desc    Create Razorpay Order
 * @route   POST /api/payments/create-order
 */
export const createOrder = async (req, res, next) => {
  try {
    if (!razorpay) throw new AppError('Payments disabled', 503);
    const amount = 499, currency = 'INR';

    const options = {
      amount: amount * 100, // Amount in paise
      currency,
      receipt: `receipt_${Date.now()}`
    };

    const order = await razorpay.orders.create(options);

    // Save order ID to user for verification later
    await User.findByIdAndUpdate(req.user._id, { razorpayOrderId: order.id });

    res.status(200).json({
      status: 'success',
      order
    });
  } catch (err) {
    logger.error(`[Payments] Order creation failed: ${err.message}`);
    next(new AppError('Failed to create payment order', 500));
  }
};

/**
 * @desc    Verify Razorpay Payment
 * @route   POST /api/payments/verify
 */
export const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay || typeof razorpay_order_id !== 'string' || typeof razorpay_payment_id !== 'string') return next(new AppError('Invalid payment', 400));
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature === expectedSign) {
      const user = await User.findOneAndUpdate(
        { _id: req.user._id, razorpayOrderId: razorpay_order_id },
        { $set: { plan: 'elite', credits: 1000, subscriptionExpires: new Date(Date.now() + 2592000000) }, $unset: { razorpayOrderId: 1 } }
      );
      if (!user) return next(new AppError('Order does not belong to you or was already used', 409));

      logger.info(`[Payments] ✅ Payment verified for user ${user._id}. Upgraded to PRO.`);
      
      res.status(200).json({
        status: 'success',
        message: 'Payment verified and plan upgraded'
      });
    } else {
      return next(new AppError('Invalid payment signature', 400));
    }
  } catch (err) {
    logger.error(`[Payments] Verification failed: ${err.message}`);
    next(new AppError('Failed to verify payment', 500));
  }
};

/**
 * @desc    Razorpay Webhook Handler (Reliability Guard)
 * @route   POST /api/payments/webhook
 */
export const handleWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return res.sendStatus(503);
    const signature = req.headers['x-razorpay-signature'];

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature === expectedSignature) {
      const event = req.body.event;
      const payload = req.body.payload.payment.entity;

      if (event === 'payment.captured') {
        const orderId = payload.order_id;
        const user = await User.findOne({ razorpayOrderId: orderId });

        if (user && user.plan !== 'elite') {
          user.plan = 'elite';
          user.credits = 1000;
          user.subscriptionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          user.razorpayOrderId = undefined;
          await user.save();

          logger.info(`[Webhook] ✅ Payment captured & Plan upgraded for user: ${user._id}`);
          
          // Trigger Email
          const { sendPaymentSuccessEmail } = await import('../services/notificationService.js');
          await sendPaymentSuccessEmail(user.email, user.name, payload.amount / 100);
        }
      }
      res.status(200).json({ status: 'ok' });
    } else {
      logger.warn('[Webhook] 🛡️ Invalid Webhook Signature');
      res.status(400).send('Invalid Signature');
    }
  } catch (err) {
    logger.error(`[Webhook] ❌ Error: ${err.message}`);
    res.status(500).send('Webhook Error');
  }
};

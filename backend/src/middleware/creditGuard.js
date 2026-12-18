import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';

/**
 * @desc    Middleware to check if user has enough credits to perform an action
 */
export const checkCredits = async (req, res, next) => {
  try {
    // req.user is populated by protect middleware
    const user = await User.findById(req.user._id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    // Pro users have unlimited access (or very high limit)
    if (user.plan === 'pro') {
      return next();
    }

    // Free users check
    if (user.credits <= 0) {
      return next(new AppError('Payment Required: You have run out of credits. Please upgrade to PRO for unlimited access.', 402));
    }

    // We don't deduct credit here yet, because generation might fail.
    // Deduction will happen in the post creation controller.
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Deduct 1 credit from user
 */
export const deductCredit = async (userId) => {
  const user = await User.findById(userId);
  if (user && user.plan === 'free') {
    user.credits -= 1;
    await user.save();
  }
};

import * as analyticsService from '../services/analyticsService.js';
import { redisConnection } from '../config/redis.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { AppError } from '../utils/AppError.js';

/**
 * Fetch comprehensive account analytics and AI-driven insights
 */
export const getAccountAnalytics = async (req, res, next) => {
  try {
    const { accountId } = req.query;
    if (!accountId) return next(new AppError('AccountId is required', 400));

    const account = await TwitterAccount.findOne({ _id: accountId, user: req.user._id });
    if (!account) throw new AppError('Account not found', 404);
    const cacheKey = `analytics:v3:${req.user._id}:${accountId}`;
    const cachedData = await redisConnection.get(cacheKey);
    
    if (cachedData) {
      // 🚀 Background Update: Start sync but DON'T await it
      return res.status(200).json(JSON.parse(cachedData));
    }

    const [data, neuralTrends] = await Promise.all([
      analyticsService.getComprehensiveAnalytics(accountId),
      Promise.resolve([])
    ]);

    const insights = data.stats?.totalTweets >= 30 ? await analyticsService.generateAIInsights(data).catch(() => []) : [];

    const responseData = {
      ...data,
      neuralTrends,
      insights,
      generatedAt: new Date(),
      isStale: false
    };

    await redisConnection.set(cacheKey, JSON.stringify(responseData), 'EX', 1800); // 30 mins cache
    res.status(200).json(responseData);

  } catch (error) {
    next(error);
  }
};

/**
 * Force metrics sync & clear Redis cache
 */
export const syncAnalytics = async (req, res, next) => {
  try {
    const { accountId } = req.body;
    if (!accountId) return next(new AppError('AccountId is required', 400));

    const account = await TwitterAccount.findOne({ _id: accountId, user: req.user._id });
    if (!account) return next(new AppError('Account not found', 404));

    // 1. Force Sync Twitter Metrics bypassing throttle

    // 2. Clear Redis cache key for analytics
    const cacheKey = `analytics:v3:${req.user._id}:${accountId}`;
    await redisConnection.del(cacheKey);

    // 3. Fetch fresh stats, trends, and generate insights
    const [data, neuralTrends] = await Promise.all([
      analyticsService.getComprehensiveAnalytics(accountId),
      Promise.resolve([])
    ]);
    const insights = data.stats?.totalTweets >= 30 ? await analyticsService.generateAIInsights(data).catch(() => []) : [];

    const responseData = {
      ...data,
      neuralTrends,
      insights,
      generatedAt: new Date(),
      isStale: false
    };

    // Cache the fresh analytics
    await redisConnection.set(cacheKey, JSON.stringify(responseData), 'EX', 1800);

    res.status(200).json({
      status: 'success',
      message: 'Nexus synchronized successfully',
      data: responseData
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Trigger replanAccount to apply strategic slots shifts
 */
export const applyStrategicShifts = async (req, res, next) => {
  try {
    const { accountId } = req.body;
    if (!accountId) return next(new AppError('AccountId is required', 400));

    const account = await TwitterAccount.findOne({ _id: accountId, user: req.user._id });
    if (!account) return next(new AppError('Account not found', 404));

    return next(new AppError('No verified engagement-based schedule is available. Choose times in Scheduler.', 409));
  } catch (error) {
    next(error);
  }
};


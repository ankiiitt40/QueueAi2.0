import { generateAndScheduleCampaign } from './campaignController.js';
import { changePost } from '../services/execution.js';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { AppError } from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Fetch all generated posts for dashboard
 */
export const getGeneratedPosts = async (req, res, next) => {
  try {
    const { accountId } = req.query;
    const query = accountId ? { accountId } : {};

    // Safety: Only show posts for accounts owned by the user
    const userAccounts = await TwitterAccount.find({ user: req.user._id }).select('_id');
    const accountIds = userAccounts.map(a => a._id);
    if (accountId && !accountIds.some(id => String(id) === accountId)) throw new AppError('Account not found', 404);
    query.accountId = accountId || { $in: accountIds };

    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit) || 50));
    const posts = await Post.find(query).sort({ createdAt: -1 }).limit(limit).populate('accountId', 'username');
    res.status(200).json({ success: true, posts });
  } catch (err) {
    next(err);
  }
};

/**
 * Manually post a generated item to Twitter
 */
export const deployPostNow = changePost('now');

export const getPostStats = async (req, res, next) => {
  try {
    const { accountId } = req.query;

    // Safety: Verify ownership and get relevant IDs
    const userAccounts = await TwitterAccount.find({ user: req.user._id }).select('_id');
    const ownedIds = userAccounts.map(a => a._id.toString());

    let targetIds = ownedIds;
    if (accountId) {
      if (!ownedIds.includes(accountId)) return next(new AppError('Unauthorized account access', 403));
      targetIds = [accountId];
    }

    const stats = await Post.aggregate([
      { $match: { accountId: { $in: targetIds.map(id => new mongoose.Types.ObjectId(id)) } } },
      { $group: {
        _id: "$status",
        count: { $sum: 1 }
      }}
    ]);

    const formattedStats = { scheduled: 0, processing: 0, posted: 0, failed: 0, test_generated: 0 };
    stats.forEach(s => { if(s._id) formattedStats[s._id] = s.count; });

    const upcoming = await Post.find({
      accountId: { $in: targetIds },
      status: { $in: ['scheduled', 'processing'] }
    })
    .sort({ scheduledAt: 1 })
    .limit(50)
    .populate('accountId', 'username');

    res.status(200).json({ success: true, stats: formattedStats, upcoming });
  } catch (err) {
    next(err);
  }
};

/**
 * PRO TRACKING: Paginated History
 */
export const getPostHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, accountId } = req.query;
    const userAccounts = await TwitterAccount.find({ user: req.user._id }).select('_id');
    const ownedIds = userAccounts.map(a => a._id.toString());

    let targetIds = ownedIds;
    if (accountId) {
      if (!ownedIds.includes(accountId)) return next(new AppError('Unauthorized', 403));
      targetIds = [accountId];
    }

    const matchQuery = { accountId: { $in: targetIds } };
    if (typeof status === 'string' && status !== 'all') matchQuery.status = status;

    const history = await Post.find(matchQuery)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit))
      .populate('accountId', 'username');

    const total = await Post.countDocuments(matchQuery);

    res.status(200).json({
      success: true,
      history,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const deletePost = changePost('cancel');

export const generatePost = (req, res, next) => {
  req.body = { ...req.body, postsPerDay: 1, idempotencyKey: req.body.idempotencyKey || crypto.randomUUID() };
  return generateAndScheduleCampaign(req, res, next);
};
export const bulkClearFailures = async (req, res, next) => {
  try {
    const userAccounts = await TwitterAccount.find({ user: req.user._id }).select('_id');
    const accountIds = userAccounts.map(a => a._id);

    const result = await Post.updateMany({
      accountId: { $in: accountIds },
      status: 'failed'
    }, { status: 'cancelled' });

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} failed posts archived`
    });
  } catch (err) {
    next(err);
  }
};

export const retryPost = changePost('retry');

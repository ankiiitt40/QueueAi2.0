import { notifyUser } from '../services/socketService.js';
import TwitterAccount from '../models/TwitterAccount.js';

import { AppError } from '../utils/AppError.js';


import { config } from '../config/env.js';
import logger from '../utils/logger.js';

export const getTwitterAuthUrl = async (req, res, next) => {
  try {
    const { generateAuthUrl } = await import('../services/twitterAuthService.js');
    const url = await generateAuthUrl(req.user._id);
    res.status(200).json({ success: true, url });
  } catch (error) {
    next(error);
  }
};

export const twitterAuthCallback = async (req, res, next) => {
  try {
    const data = req.method === 'POST' ? req.body : req.query;
    const { code, state } = data;

    if (!code || !state) {
      return next(new AppError('Missing OAuth parameters (Code/State)', 400));
    }

    const { handleCallback } = await import('../services/twitterAuthService.js');
    const account = await handleCallback(code, state, req.user?._id);

    if (req.method === 'POST') {
      return res.status(200).json({ success: true, account });
    }

    res.redirect(`${config.clientUrl}/settings?link=success&username=${account.username}`);
  } catch (error) {
    logger.error('[OAuth] Callback failed');
    if (req.method === 'POST') {
      return next(new AppError('Twitter authentication failed', 400));
    }
    res.redirect(`${config.clientUrl}/settings?link=error`);
  }
};

export async function createSimulation(req, res, next) {
  try {
    if (process.env.TEST_MODE !== 'true') throw new AppError('Simulation disabled', 403);
    const account = await TwitterAccount.findOneAndUpdate({ user: req.user._id, username: 'simulation_only' },
      { $setOnInsert: { context: { niche: 'Technology' }, simulation: true } }, { upsert: true, returnDocument: 'after' });
    res.json({ account });
  } catch (error) { next(error); }
}
export const getAccounts = async (req, res, next) => {
  try {
    const accounts = await TwitterAccount.find({ user: req.user._id });
    res.status(200).json({ success: true, accounts });
  } catch (error) {
    next(error);
  }
};
export const updateAccountContext = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { niche, tone, style, interests, keywords, postsPerDay } = req.body;
    
    // 1. Validation: Niche is REQUIRED
    if (!niche || niche.trim().length < 2) {
      return next(new AppError('A specific niche is required to define your AI Agent mission.', 400));
    }

    // 2. Ownership Check
    const account = await TwitterAccount.findOne({ _id: id, user: req.user._id });
    if (!account) return next(new AppError('Account not found', 404));

    // 3. Update Context & Settings
    account.context = {
      niche: niche.trim(),
      geography: String(req.body.geography || 'Global').slice(0,100),
      tone: tone?.trim() || 'Professional and Engaging',
      style: style?.trim() || 'Informative',
      interests: Array.isArray(interests) ? interests : [],
      keywords: Array.isArray(keywords) ? keywords : []
    };

    if (postsPerDay || req.body.frequencyType) {
      account.settings = {
        ...account.settings,
        postsPerDay: parseInt(postsPerDay || account.settings.postsPerDay),
        frequencyType: req.body.frequencyType || account.settings.frequencyType,
        frequencyValue: parseInt(req.body.frequencyValue || account.settings.frequencyValue)
      };
    }
    
    await account.save();

    // 🚀 Clear cached analytics immediately so the next load gets fresh context-based analysis
    import('../config/redis.js').then(({ redisConnection }) => {
      redisConnection.del(`analytics:v3:${req.user._id}:${id}`).catch(() => {});
    });

    notifyUser(req.user._id, 'account:updated', { accountId: id });

    res.status(200).json({ 
      success: true, 
      message: 'Mission context updated',
      account 
    });
  } catch (error) {
    next(error);
  }
};

export const updateAccountScheduling = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { timezone, schedulingMode, preferredSlots } = req.body;

    const account = await TwitterAccount.findOne({ _id: id, user: req.user._id });
    if (!account) return next(new AppError('Account not found', 404));

    if (timezone) {
      try { new Intl.DateTimeFormat('en', { timeZone: timezone }); }
      catch { throw new AppError('Invalid timezone', 400); }
      account.settings.timezone = timezone;
    }
    if (typeof req.body.paused === 'boolean') account.settings.paused = req.body.paused;
    if (Number.isInteger(req.body.postsPerDay)) account.settings.postsPerDay = req.body.postsPerDay;
    if (schedulingMode) account.settings.schedulingMode = schedulingMode;
    if (preferredSlots) account.settings.preferredSlots = preferredSlots;
    
    // Mark modified for sub-documents
    account.markModified('settings');

    await account.save();

    // 🚀 Clear cached analytics immediately so the next load gets fresh slots-based analysis
    import('../config/redis.js').then(({ redisConnection }) => {
      redisConnection.del(`analytics:v3:${req.user._id}:${id}`).catch(() => {});
    });

    notifyUser(req.user._id, 'account:updated', { accountId: id });

    res.status(200).json({ success: true, account });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  const { id } = req.params;
  logger.info(`[ACCOUNT] 🗑️ Attempting to purge agent: ${id} for user: ${req.user._id}`);

  try {
    // 1. Verify Ownership & Find
    const account = await TwitterAccount.findOne({ _id: id, user: req.user._id });
    if (!account) {
      logger.warn(`[ACCOUNT] ❌ Purge aborted: Account ${id} not found or unauthorized`);
      return next(new AppError('Account not found or unauthorized', 404));
    }

    // 2. Clean up associated data (Posts)
    const Post = (await import('../models/Post.js')).default;
    if (await Post.exists({ accountId: id, status: { $in: ['processing','posting'] } })) throw new AppError('Execution in progress', 409);
    await Post.updateMany({ accountId: id, status: 'scheduled' }, { status: 'cancelled' });

    // 3. Delete the account
    await TwitterAccount.findByIdAndDelete(id);

    logger.info(`[ACCOUNT] ✅ Successfully purged @${account.username} from neural network.`);

    res.status(200).json({
      success: true,
      message: 'Agent disconnected and pending posts cancelled.'
    });
  } catch (error) {
    logger.error(`[ACCOUNT] 💥 Fatal error during purge: ${error.message}`);
    next(error);
  }
};

import { startBrowserLogin, getConnectionStatus, cancelConnection } from '../services/playwrightService.js';

export const startConnection = async (req, res, next) => {
  try {
    const { username, niche } = req.body;
    const result = await startBrowserLogin(req.user._id, username, niche);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const pollConnection = async (req, res, next) => {
  try {
    const status = getConnectionStatus(req.params.connectionId);
    if (!status) return next(new AppError('Connection session not found', 404));
    res.status(200).json(status);
  } catch (err) {
    next(err);
  }
};

export const cancelConnectionHandler = async (req, res, next) => {
  try {
    await cancelConnection(req.params.connectionId);
    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
};

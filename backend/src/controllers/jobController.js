import { createHash } from 'node:crypto';
import { registerPost, mode, changePost } from '../services/execution.js';
import { validateText } from '../services/outcome.js';

import Post from '../models/Post.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { askLLMRaw as askAI } from '../services/llmService.js';
import { AppError } from '../utils/AppError.js';


import { generateSuggestions as getSuggestions } from '../services/suggestionService.js';
import Trend from '../models/Trend.js';
import { redisConnection } from '../config/redis.js';


export const generateDraft = async (req, res, next) => {
  try {
    const { topic, tone = 'Professional', type = 'single', count = 3 } = req.body;
    if (!topic || !topic.trim()) {
      return next(new AppError('Topic is required', 400));
    }
    const { askLLMRaw } = await import('../services/llmService.js');
    const prompt =
      type === 'thread'
        ? `Write a ${count}-post X/Twitter thread about "${topic}" in a ${tone} tone. Separate each post with "---". Keep each post under 260 characters. Return only the posts.`
        : `Write one engaging X/Twitter post about "${topic}" in a ${tone} tone under 260 characters. Return only the post text.`;

    const raw = await askLLMRaw(prompt, 'tweet', { skipCache: true });
    const posts =
      type === 'thread'
        ? raw.split('---').map((p) => p.trim()).filter(Boolean)
        : [raw.trim()];

    if (!posts.length || !posts[0]) {
      return next(new AppError('AI returned empty content', 502));
    }
    res.json({ success: true, type, posts, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });
  } catch (err) {
    next(err);
  }
};

export const getAISuggestions = async (req, res, next) => {
  try {
    const { userInput, accountId, userContext } = req.body;
    if (typeof accountId !== 'string') throw new AppError('Account required', 400);
    const account = await TwitterAccount.findOne({ _id: accountId, user: req.user._id });
    if (!account) throw new AppError('Account not found', 404);
    // Fetch trends with safety
    let topTrends = [];
    try {
      topTrends = await Trend.find().sort({ score: -1 }).limit(1);
    } catch (e) {
      console.warn('[Suggestions] Trend fetch failed, skipping trend context');
    }
    
    const suggestions = await getSuggestions(userInput, account.context, topTrends, userContext);


    res.status(200).json(suggestions);
  } catch (error) {
    console.error('[Suggestions] Controller Error:', error);
    next(error);
  }
};

export async function scheduleJob(req, res, next) {
  try {
    const { accountId, content = req.body.tweet, scheduledAt = req.body.scheduledTime } = req.body;
    const userId = req.user._id;
    const date = scheduledAt ? new Date(scheduledAt) : new Date();
    if (!validateText(content) || !Number.isFinite(+date)) throw new AppError('Invalid content or schedule', 400);
    const { mediaName, idempotencyKey } = req.body;
    if (mediaName !== undefined && (typeof mediaName !== 'string' || !/^[^\\/]{1,180}$/.test(mediaName))) throw new AppError('Invalid media filename', 400);
    if (['media','imagePath','imagePrompt','attachments','mediaUrl','mediaRequired'].some(k => req.body[k])) throw new AppError('Use manual media handoff with a filename', 422);
    const requestHash = createHash('sha256').update(JSON.stringify([accountId, content, scheduledAt ? +date : null, mediaName])).digest('hex');
    const manualKey = idempotencyKey ?? requestHash;
    if (typeof manualKey !== 'string' || !manualKey.trim() || manualKey.length > 128) throw new AppError('Invalid idempotency key', 400);
    if (!await TwitterAccount.exists({ _id: accountId, user: userId, isActive: true })) throw new AppError('Account not found', 404);
    let post = await Post.findOne({ userId, manualKey });
    let created = false;
    if (!post) {
      if (scheduledAt && +date <= Date.now()) throw new AppError('Choose a future time', 400);
      try {
        post = await Post.create({ userId, accountId, content, manualKey, requestHash, mediaName, executionVersion: 4,
          executionMode: mediaName ? 'manual' : mode(), scheduledAt: date, type: Array.isArray(content) ? 'thread' : 'tweet' });
        created = true;
      } catch (err) {
        if (err.code !== 11000) throw err;
        post = await Post.findOne({ userId, manualKey });
      }
    }
    if (post?.requestHash !== requestHash) throw new AppError('Idempotency key payload mismatch', 409);
    const queueState = post.status === 'scheduled' ? await registerPost(post).catch(() => 'registration_pending') : post.status;
    res.status(created ? 202 : 200).json({ success: true, deduplicated: !created, post, queueState });
  } catch (error) { next(error); }
}
export const generateTweet = scheduleJob;
export const generateThread = scheduleJob;
export const updateJob = changePost('edit');
export const publishJob = changePost('now');
export const deleteJob = changePost('cancel');

export async function getJobs(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const ids = await TwitterAccount.distinct('_id', { user: req.user._id });
    const query = { accountId: { $in: ids } };
    if (typeof req.query.status === 'string' && req.query.status !== 'all') query.status = req.query.status;
    const [posts, total] = await Promise.all([
      Post.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-claim').lean(),
      Post.countDocuments(query)
    ]);
    res.json({ jobs: posts.map(p => ({ ...p, tweet: p.content, scheduledTime: p.scheduledAt, contentType: p.type })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total } });
  } catch (error) { next(error); }
}

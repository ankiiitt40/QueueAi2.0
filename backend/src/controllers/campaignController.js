import { counters } from '../services/progress.js';
import { campaignInput, plan } from '../services/plan.js';
import { mode } from '../services/execution.js';
import crypto from 'node:crypto';
import Post from '../models/Post.js';

import Campaign from '../models/Campaign.js';
import TwitterAccount from '../models/TwitterAccount.js';

import { generationQueue } from '../queue/generationQueue.js';
import { AppError } from '../utils/AppError.js';

export const generateAndScheduleCampaign = async (req, res, next) => {
  let campaign = null;
  try {
    const parsed = campaignInput.safeParse(req.body);
    if (!parsed.success) throw new AppError('Invalid campaign parameters', 400);
    const input = parsed.data;
    const { accountId, niche, idempotencyKey: key } = input;
    const account = await TwitterAccount.findOne({ _id: accountId, user: req.user._id });
    if (!account) return next(new AppError('Account not found', 404));

    const requestHash = crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex');
    const identity = { userId: req.user._id, idempotencyKey: key };
    for (let attempt = 0; attempt < 8; attempt++) {
      const existing = await Campaign.findOne(identity);
      if (existing) {
        if (existing.requestHash !== requestHash) throw new AppError('Idempotency key payload mismatch', 409);
        const posts = await Post.find({ campaignId: existing.id, accountId }).sort({ slotIndex: 1 });
        return res.json({ success: true, campaignId: existing.id, status: existing.status, deduplicated: true,
          requestedCount: existing.requestedCount, generatedCount: existing.generatedCount, savedCount: posts.length,
          scheduledCount: existing.queuedCount, failedCount: existing.failedCount, posts });
      }
      const [busy, reserved] = await Promise.all([
        Post.distinct('scheduledAt', { accountId, scheduledAt: { $gte: new Date() }, status: { $in: ['scheduled','processing','posting'] } }),
        Campaign.distinct('reservedSlots', { accountId, reservedSlots: { $gte: Date.now() } })
      ]);
      let slots;
      try {
        slots = plan(input, account.settings?.timezone || 'UTC', busy.concat(reserved), Date.now(),
          account.settings?.schedulingMode === 'manual' ? account.settings.preferredSlots : []);
      } catch (error) { throw new AppError(error.message, 409); }
      try {
        campaign = await Campaign.create({ ...identity, accountId, requestHash, requestedCount: slots.length,
          reservedSlots: slots, generationVersion: 4,
          parameters: { ...input, slots, niche: niche || account.context?.niche || 'Technology', executionMode: mode() },
          status: 'GENERATING' });
        break;
      } catch (err) { if (err.code !== 11000) throw err; }
    }
    if (!campaign) throw new AppError('Concurrent scheduling conflict. Retry with the same key.', 409);
    const { id: campaignId, requestedCount } = campaign;
    await generationQueue.add('generate-campaign', { campaignId, userId: String(req.user._id), simulation: campaign.parameters.executionMode === 'simulation' }, { jobId: 'gen_' + campaignId });
    res.status(202).json({
      success: true,
      campaignId,
      requestedCount,
      generatedCount: 0,
      scheduledCount: 0,
      status: 'GENERATING',
      posts: [],
    });
  } catch (err) {
    next(err);
  }
};

export const getCampaignStatus = async (req, res, next) => {
  try {
    const campaign = await Campaign.findOne({ _id: req.params.campaignId, userId: req.user._id }).select('+drafts');
    if (!campaign) return next(new AppError('Campaign not found', 404));
    const posts = await Post.find({ campaignId: campaign._id.toString(), accountId: campaign.accountId }).sort({ slotIndex: 1 });
    const counts = counters(posts, campaign.requestedCount, campaign.status === 'FAILED', campaign.drafts);
    campaign.drafts = undefined;
    res.json({ success: true, campaign: { ...campaign.toObject(), ...counts }, posts, ...counts,
      publishedCount: posts.filter(p => p.status === 'posted').length });
  } catch (err) {
    next(err);
  }
};

export async function resumeCampaign(req, res, next) {
  try {
    const campaign = await Campaign.findOneAndUpdate({
      _id: req.params.campaignId, userId: req.user._id, generationVersion: 4, status: 'FAILED'
    }, { $set: { status: 'GENERATING', lastError: null }, $inc: { retryVersion: 1 } }, { returnDocument: 'after' });
    if (!campaign) throw new AppError('No failed campaign to resume', 409);
    const jobId = 'gen_' + campaign.id + '_' + campaign.retryVersion;
    await generationQueue.add('generate-campaign', { campaignId: campaign.id, userId: String(req.user._id),
      simulation: campaign.parameters.executionMode === 'simulation' }, { jobId });
    res.status(202).json({ campaignId: campaign.id, status: campaign.status });
  } catch (error) { next(error); }
}

import Campaign from '../models/Campaign.js';
import Post from '../models/Post.js';
export function counters(posts, requested, terminal = false, drafts = {}) {
  const queuedCount = posts.filter(p => p.registeredAt).length;
  const savedCount = posts.length;
  const failedCount = posts.filter(p => ['failed','requires_reauth','unknown_outcome'].includes(p.status) ||
    (terminal && !p.registeredAt && p.status !== 'cancelled')).length + (terminal ? Math.max(0, requested - savedCount) : 0);
  const generated = new Set(posts.filter(p => p.content && Number.isInteger(p.slotIndex)).map(p => p.slotIndex));
  for (const key of Object.keys(drafts)) if (drafts[key] && Number(key) < requested) generated.add(Number(key));
  return { generatedCount: generated.size, savedCount, queuedCount, failedCount };
}
export async function progress(campaign, finalError) {
  const posts = await Post.find({ campaignId: campaign.id, accountId: campaign.accountId })
    .select('content slotIndex registeredAt status').lean();
  const snapshot = await Campaign.findById(campaign.id).select('drafts').lean();
  const counts = counters(posts, campaign.requestedCount, Boolean(finalError), snapshot?.drafts);
  const complete = counts.queuedCount === campaign.requestedCount && counts.savedCount === campaign.requestedCount;
  const status = complete ? 'SCHEDULED' : finalError ? 'FAILED' : 'GENERATING';
  await Campaign.updateOne({ _id: campaign._id, status: 'GENERATING' }, { ...counts, status, lastError: complete ? null : finalError });
  return { ...counts, status };
}

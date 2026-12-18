import Post from '../models/Post.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { changePost } from '../services/execution.js';
export async function getFailedJobs(req, res, next) {
  try {
    const ids = await TwitterAccount.distinct('_id', { user: req.user._id });
    const posts = await Post.find({ accountId: { $in: ids }, status: { $in: ['failed', 'unknown_outcome', 'requires_reauth'] } })
      .sort({ updatedAt: -1 }).limit(100);
    res.json(posts);
  } catch (err) { next(err); }
}
export const retryFailedJob = changePost('retry');

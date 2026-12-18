import Post from '../models/Post.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { AppError } from '../utils/AppError.js';
import { notifyUser } from './socketService.js';

export async function reconcilePublication(req, res, next) {
  try {
    const userId = req.user._id;
    const filter = { _id: req.params.id, userId, status: 'unknown_outcome' };
    const post = await Post.findOne(filter);
    if (!post) throw new AppError('No uncertain publication found', 404);
    const account = await TwitterAccount.findOne({ _id: post.accountId, user: userId }).select('+accessToken');
    if (!account?.twitterId || !account.accessToken || account.simulation || process.env.TEST_MODE === 'true')
      throw new AppError('Reconnect the official X account first', 409);
    const ids = req.body.externalIds;
    const texts = [post.content].flat();
    if (!Array.isArray(ids) || ids.length !== texts.length || new Set(ids).size !== ids.length ||
        !ids.every(id => typeof id === 'string' && /^\d{1,24}$/.test(id)) ||
        post.externalIds.some((id,i) => id !== ids[i])) throw new AppError('Provide each X ID in order', 400);
    const response = await fetch('https://api.x.com/2/tweets?tweet.fields=author_id,referenced_tweets,created_at&ids=' + ids.join(','), {
      headers: { Authorization: 'Bearer ' + account.accessToken }, redirect: 'error', signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new AppError('X lookup unavailable', 502);
    const { data } = await response.json();
    const verified = ids.every((id, i) => {
      const item = data?.find(x => x.id === id);
      return item?.author_id === account.twitterId && item.text === texts[i] && Date.parse(item.created_at) >= +post.createdAt &&
        (!i || item.referenced_tweets?.some(ref => ref.type === 'replied_to' && ref.id === ids[i-1]));
    });
    if (!verified) throw new AppError('Evidence mismatch; review required', 409);
    const result = await Post.findOneAndUpdate(filter, { status: 'posted', externalIds: ids, lastError: null, failureReason: null }, { returnDocument: 'after' });
    if (!result) throw new AppError('Already reconciled', 409);
    notifyUser(userId, 'post.updated', { postId: result.id, status: result.status });
    res.json({ post: result });
  } catch (error) { next(error); }
}

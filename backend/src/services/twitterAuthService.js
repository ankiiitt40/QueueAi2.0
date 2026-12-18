import { TwitterApi } from 'twitter-api-v2';
import { redisConnection } from '../config/redis.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { config } from '../config/env.js';

const CLIENT_ID = config.twitterClientId;
const CLIENT_SECRET = config.twitterClientSecret;
const REDIRECT_URI = config.twitterCallbackUrl;

export const generateAuthUrl = async (userId) => {
  const client = new TwitterApi({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET });
  const { url, codeVerifier, state } = client.generateOAuth2AuthLink(REDIRECT_URI, {
    scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access']
  });

  await redisConnection.set(`twitter_auth:${state}`, JSON.stringify({ userId, codeVerifier }), 'EX', 600);
  return url;
};

export const handleCallback = async (code, state, owner) => {
  const sessionData = await redisConnection.getdel(`twitter_auth:${state}`);
  if (!sessionData) throw new Error('Invalid or expired auth session');

  const { userId, codeVerifier } = JSON.parse(sessionData);
  if (owner && String(owner) !== String(userId)) throw Error('OAuth owner mismatch');

  const client = new TwitterApi({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET });
  const { accessToken, refreshToken, expiresIn, client: loggedClient } = await client.loginWithOAuth2({
    code, codeVerifier, redirectUri: REDIRECT_URI
  });

  const { data: userProfile } = await loggedClient.v2.me();

  // 🛡️ Tokens are automatically encrypted by Mongoose Model setters
  const account = await TwitterAccount.findOneAndUpdate(
    { user: userId, twitterId: userProfile.id },
    {
      user: userId,
      username: userProfile.username,
      accessToken,
      refreshToken,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
      isActive: true,
      needsReconnect: false
    },
    { upsert: true, returnDocument: 'after' }
  );

  return account;
};

// Publication already holds the per-account lease. A version check prevents
// refresh responses from overwriting a newer user-initiated reconnect.
export async function refreshAccessToken(account) {
  if (account.needsReconnect) return null;
  if (account.accessToken && (!account.expiresAt || account.expiresAt > new Date(Date.now() + 60000))) return account.accessToken;
  const match = { _id: account._id, user: account.user, updatedAt: account.updatedAt };
  if (!account.refreshToken) {
    await TwitterAccount.updateOne(match, { needsReconnect: true });
    return null;
  }
  const response = await fetch('https://api.x.com/2/oauth2/token', {
    method: 'POST', signal: AbortSignal.timeout(12000), redirect: 'error',
    headers: { Authorization: 'Basic ' + Buffer.from(CLIENT_ID + ':' + CLIENT_SECRET).toString('base64') },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: account.refreshToken, client_id: CLIENT_ID })
  });
  const data = await response.json();
  if (!response.ok && data.error === 'invalid_grant') {
    await TwitterAccount.updateOne(match, { needsReconnect: true });
    return null;
  }
  if (!response.ok || !data.access_token || !(data.expires_in > 0)) throw Error('REFRESH_UNAVAILABLE');
  const updated = await TwitterAccount.findOneAndUpdate(match, {
    accessToken: data.access_token, refreshToken: data.refresh_token || account.refreshToken,
    expiresAt: new Date(Date.now() + data.expires_in * 1000), needsReconnect: false
  }, { returnDocument: 'after' });
  if (!updated) throw Error('CREDENTIALS_CHANGED');
  account.updatedAt = updated.updatedAt;
  // Avoid replacing a reconnect that happened during refresh.
  return data.access_token;
}

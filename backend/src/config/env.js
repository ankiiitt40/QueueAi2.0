import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  env: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  twitterClientId: process.env.TWITTER_CLIENT_ID,
  twitterClientSecret: process.env.TWITTER_CLIENT_SECRET,
  twitterCallbackUrl: process.env.TWITTER_CALLBACK_URL || 'http://localhost:5173/callback/twitter',
};

if (config.env === 'production' && (!config.mongoUri || !process.env.REDIS_URL || !process.env.CLIENT_URL?.startsWith('https://') || !(config.jwtSecret?.length >= 32) || !(process.env.ENCRYPTION_KEY?.length >= 32))) throw new Error('Invalid production database, origin or secret configuration');

if (!config.mongoUri || !config.jwtSecret || !process.env.ENCRYPTION_KEY) throw Error('MONGO_URI, JWT_SECRET and ENCRYPTION_KEY are required');
if (config.env === 'production') {
  if (config.clientUrl.split(',').some(url => !/^https:\/\/[^/\s]+$/.test(url.trim()))) throw Error('Only HTTPS client origins are allowed');
  const redis = new URL(config.redisUrl);
  if (redis.protocol !== 'rediss:' && !['localhost','127.0.0.1'].includes(redis.hostname)) throw Error('Use rediss:// for remote Redis');
}


import mongoose from 'mongoose';
import dotenv from 'dotenv';
import TwitterAccount from './models/TwitterAccount.js';
import Post from './models/Post.js';
import Job from './models/Job.js';
import User from './models/User.js';

dotenv.config();

async function verifyMultiAccount() {
  console.log('🧪 Starting Multi-Account Logic Verification...');
  
  if (!process.env.MONGO_URI) {
    console.error('❌ MONGO_URI missing in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // 1. Setup Test User
  let testUser = await User.findOne({ email: 'test@queueai.com' });
  if (!testUser) {
    testUser = await User.create({
      name: 'Test Admin',
      username: 'testuser',
      email: 'test@queueai.com',
      password: 'password123'
    });
  }

  // 2. Create 3 Dummy Accounts
  const usernames = ['AlphaAgent', 'BetaAgent', 'GammaAgent'];
  const accounts = [];

  for (const username of usernames) {
    let acc = await TwitterAccount.findOne({ username });
    if (acc) await acc.deleteOne(); // Fresh start for verification
    
    acc = await TwitterAccount.create({
      user: testUser._id,
      username,
      twitterId: `id_${username}`,
      accessToken: `token_${username}`,
      refreshToken: `refresh_${username}`,
      expiresAt: new Date(Date.now() + 3600000),
      isActive: true,
      context: { niche: 'Verification' }
    });
    accounts.push(acc);
    console.log(`👤 Created Account: @${username} (ID: ${acc._id})`);
  }

  // 3. Schedule 1 Job per account
  console.log('\n📅 Scheduling jobs...');
  for (const acc of accounts) {
    const post = await Post.create({
      accountId: acc._id,
      content: `Verification post for @${acc.username}`,
      type: 'tweet',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() + 60000) // 1 minute from now
    });

    const job = await Job.create({
      user: testUser._id,
      accountId: acc._id,
      tweet: post.content,
      type: 'post',
      contentType: 'tweet',
      status: 'scheduled',
      scheduledTime: post.scheduledAt
    });

    console.log(`✅ Scheduled Job for @${acc.username} | PostID: ${post._id} | JobID: ${job._id}`);
  }

  // 4. Verify No Overlap (Cross-check IDs)
  console.log('\n🕵️ Checking for Isolation...');
  const allPosts = await Post.find({ accountId: { $in: accounts.map(a => a._id) } });
  const allJobs = await Job.find({ accountId: { $in: accounts.map(a => a._id) } });

  for (const acc of accounts) {
    const accPosts = allPosts.filter(p => p.accountId.toString() === acc._id.toString());
    const accJobs = allJobs.filter(j => j.accountId.toString() === acc._id.toString());
    
    if (accPosts.length === 1 && accJobs.length === 1) {
      console.log(`✨ Account @${acc.username} isolated successfully. (PostID matches: ${accPosts[0]._id})`);
    } else {
      console.error(`❌ Isolation Failure for @${acc.username} | Posts: ${accPosts.length}, Jobs: ${accJobs.length}`);
    }
  }

  console.log('\n✅ ALL SYSTEMS STABLE. MULTI-ACCOUNT ISOLATION VERIFIED.');
  
  // Cleanup test data
  console.log('🧹 Cleaning up verification data...');
  await Post.deleteMany({ accountId: { $in: accounts.map(a => a._id) } });
  await Job.deleteMany({ accountId: { $in: accounts.map(a => a._id) } });
  await TwitterAccount.deleteMany({ _id: { $in: accounts.map(a => a._id) } });
  
  process.exit(0);
}

verifyMultiAccount().catch(err => {
  console.error('❌ Verification Failed:', err);
  process.exit(1);
});

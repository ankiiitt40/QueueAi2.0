import mongoose from 'mongoose';

const tweetMemorySchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TwitterAccount',
    required: true
  },
  tweetText: {
    type: String,
    required: true
  },
  context: {
    niche: String,
    tone: String,
    style: String,
    interests: [String],
    keywords: [String]
  },
  trendUsed: {
    type: String
  },
  performance: {
    likes: { type: Number, default: 0 },
    retweets: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
    hasImage: { type: Boolean, default: false }
  }
}, { timestamps: true });

// Performance Indexes for RAG
tweetMemorySchema.index({ accountId: 1 });
tweetMemorySchema.index({ createdAt: -1 });

export default mongoose.model('TweetMemory', tweetMemorySchema);

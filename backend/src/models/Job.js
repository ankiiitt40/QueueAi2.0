import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TwitterAccount',
    required: [true, 'Account ID is required']
  },
  contextSnapshot: {
    type: Object
  },
  userContext: {
    type: String
  },
  tweet: {
    type: mongoose.Schema.Types.Mixed, // String for tweet, Array for thread
    required: [true, 'Tweet content is required']
  },
  variations: {
    type: [String],
    default: []
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'queued', 'processing', 'posted', 'failed'],
    default: 'draft'
  },
  type: {
    type: String,
    enum: ['generate', 'post'],
    default: 'post'
  },
  contentType: {
    type: String,
    enum: ['tweet', 'thread'],
    default: 'tweet'
  },
  attempts: {
    type: Number,
    default: 0
  },
  errorMessage: {
    type: String
  },
  scheduledTime: {
    type: Date,
    required: [true, 'Scheduled time is required']
  }
}, { timestamps: true });

// Performance Indexes
jobSchema.index({ accountId: 1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ status: 1 });

const Job = mongoose.model('Job', jobSchema);

export default Job;

import mongoose from 'mongoose';

const deadJobSchema = new mongoose.Schema({
  originalJobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TwitterAccount',
    required: true
  },
  tweet: {
    type: String,
    required: true
  },
  errorMessage: {
    type: String
  },
  attempts: {
    type: Number
  },
  status: {
    type: String,
    enum: ['failed', 'retried'],
    default: 'failed'
  }
}, { timestamps: true });

// Index for fast retrieval in dashboard
deadJobSchema.index({ accountId: 1, createdAt: -1 });

export default mongoose.model('DeadJob', deadJobSchema);

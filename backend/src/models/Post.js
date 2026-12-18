import { validateText } from '../services/outcome.js';
import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  manualKey: String, requestHash: String, registeredAt: Date, mediaName: String,
  evidence: mongoose.Schema.Types.Mixed, executionVersion: Number,
  userId: mongoose.Schema.Types.ObjectId, queueJobId: String,
  attemptCount: { type: Number, default: 0 }, claim: String,
  externalIds: [String], lastError: String, strategy: String, executionMode: String,
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TwitterAccount',
    required: true
  },
  content: {
    type: mongoose.Schema.Types.Mixed,
    validate: { validator: validateText, message: 'Invalid text or thread' },
    required: true
  },
  type: {
    type: String,
    enum: ['tweet', 'thread'],
    required: true
  },
  status: { type: String, enum: ['scheduled', 'queued', 'processing', 'posting', 'posted', 'failed', 'unknown_outcome', 'requires_reauth', 'cancelled', 'manual', 'simulated'], default: 'scheduled' },
  failureReason: { type: String },
  scheduledAt: { type: Date, required: true },
  topic: String,
  campaignId: { type: String, index: true },
  slotIndex: { type: Number },
  imagePrompt: String,
  imagePath: String,
  errorMessage: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

postSchema.index({ userId: 1, manualKey: 1 }, {
  unique: true, partialFilterExpression: { manualKey: { $type: 'string' } }
});
postSchema.index({ campaignId: 1, slotIndex: 1 }, {
  unique: true, partialFilterExpression: { campaignId: { $type: 'string' }, slotIndex: { $type: 'number' } }
});
postSchema.index({ status: 1, scheduledAt: 1 });
postSchema.virtual('executionStatus').get(function () {
  return ({ posted: 'PUBLISHED', posting: 'SUBMITTING', queued: 'WAITING' })[this.status] || this.status.toUpperCase();
});
postSchema.set('toJSON', { virtuals: true, transform(_, data) { delete data.claim; return data; } });

postSchema.index({ accountId: 1, createdAt: -1 });

postSchema.index({ accountId: 1, status: 1 });
postSchema.index({ scheduledAt: -1 });

export default mongoose.model('Post', postSchema);

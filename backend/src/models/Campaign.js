import mongoose from 'mongoose';

const campaignSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'TwitterAccount', required: true },
    idempotencyKey: { type: String, required: true },
    requestHash: { type: String, required: true },
    requestedCount: { type: Number, required: true },
    parameters: mongoose.Schema.Types.Mixed, lastError: String,
    drafts: { type: mongoose.Schema.Types.Mixed, select: false },
    reservedSlots: { type: [Number], default: undefined },
    research: mongoose.Schema.Types.Mixed, savedCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 }, generationVersion: Number, retryVersion: { type: Number, default: 0 },
    generatedCount: { type: Number, default: 0 },
    queuedCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['RESERVING', 'GENERATING', 'SCHEDULED', 'PARTIALLY_SCHEDULED', 'FAILED'],
      default: 'RESERVING',
    },
  },
  { timestamps: true }
);

campaignSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });

// One atomic multikey insert reserves the complete campaign or none of it.
campaignSchema.index({ accountId: 1, reservedSlots: 1 }, {
  unique: true, partialFilterExpression: { reservedSlots: { $type: 'array' } }
});
export default mongoose.model('Campaign', campaignSchema);

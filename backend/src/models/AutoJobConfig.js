import mongoose from 'mongoose';

const autoJobConfigSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TwitterAccount',
    required: true,
    unique: true
  },
  frequency: {
    type: String,
    enum: ['hourly', 'daily'],
    default: 'daily'
  },
  niches: [{
    type: String
  }],
  enabled: {
    type: Boolean,
    default: false
  },
  lastRunAt: {
    type: Date
  }
}, { timestamps: true });

export default mongoose.model('AutoJobConfig', autoJobConfigSchema);

import mongoose from 'mongoose';

const trendSchema = new mongoose.Schema({
  topic: { 
    type: String, 
    required: true, 
    unique: true 
  },
  volume: { 
    type: Number, 
    default: 0 
  },
  relevanceScore: { 
    type: Number, 
    default: 0 
  },
  score: { 
    type: Number, 
    default: 0 // volume + relevanceScore
  },
  category: { 
    type: String, 
    required: true 
  },
  keywords: [String],
}, { timestamps: true });

// 🛡️ CRITICAL: Text index for high-performance niche matching
trendSchema.index({ topic: 'text', category: 'text', keywords: 'text' });
// 🚀 Compound index for volume-based sorting
trendSchema.index({ category: 1, volume: -1 });

export default mongoose.model('Trend', trendSchema);

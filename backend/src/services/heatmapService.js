import TweetMemory from '../models/TweetMemory.js';
import mongoose from 'mongoose';

/**
 * 📊 Heatmap Service
 * Analyzes historical performance to find the "Winning" slot
 */
export const getStrategicSlot = async (accountId) => {
  try {
    const stats = await TweetMemory.aggregate([
      { $match: { accountId: new mongoose.Types.ObjectId(accountId) } },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          avgLikes: { $avg: '$performance.likes' },
          count: { $sum: 1 }
        }
      },
      { $sort: { avgLikes: -1 } }
    ]);

    if (stats.length === 0) return null;

    // Return the best hour found
    return stats[0]._id;
  } catch (err) {
    return null;
  }
};

/**
 * 🚀 Neural Scheduler Hook
 * Adjusts the scheduled time based on heatmap
 */
export const applyNeuralScheduling = (job) => {
  // Logic to shift job to the best hour tomorrow if needed
  // This will be called by our Mongoose hook
};

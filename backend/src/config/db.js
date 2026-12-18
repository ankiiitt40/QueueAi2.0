import mongoose from 'mongoose';
import { config } from './env.js';

export const connectDB = async (retries = 5) => {
  for (let i = 0; i < retries; i++) {
    try {
      const conn = await mongoose.connect(config.mongoUri, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 5000 });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return;
    } catch (error) {
      console.error(`[DB] Attempt ${i + 1} failed`);
      if (i === retries - 1) {
        console.error('[DB] Critical failure: Could not connect to MongoDB after retries.');
        throw new Error('MongoDB unavailable');
      }
      await new Promise(r => setTimeout(r, 5000));
    }
  }
};

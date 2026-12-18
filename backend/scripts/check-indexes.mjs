import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { validateIndexes } from '../src/services/indexes.js';
try {
  await connectDB(1);
  await validateIndexes(false);
  console.log('Unique index preflight OK; no changes made');
} finally { await mongoose.disconnect(); }

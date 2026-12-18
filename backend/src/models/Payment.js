import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderId: { type: String, required: true, unique: true },
  paymentId: { type: String, sparse: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  plan: { type: String, enum: ['STANDARD', 'ELITE'], default: 'ELITE' },
  status: { type: String, enum: ['created', 'captured', 'failed'], default: 'created' },
  environment: { type: String, enum: ['test', 'live'], default: 'test' },
  completedAt: { type: Date },
}, { timestamps: true });

export default mongoose.model('Payment', paymentSchema);

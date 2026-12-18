import mongoose from 'mongoose';
import './User.js'; // Ensure User model is registered for populate
import { encrypt, decrypt } from '../utils/encryption.js';

const twitterAccountSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  simulation: Boolean,
  sessionData: { type: String, select: false },
  authToken: { type: String, select: false },
  twitterId: {
    type: String,
    sparse: true
  },
  username: { 
    type: String, 
    required: true 
  },
  displayName: {
    type: String
  },
  accessToken: {
    type: String,
    select: false,
    set: (val) => encrypt(val),
    get: (val) => decrypt(val)
  },
  refreshToken: {
    type: String,
    set: (val) => val ? encrypt(val) : val,
    get: (val) => val ? decrypt(val) : val,
    select: false
  },
  expiresAt: {
    type: Date
  },
  // --- IDENTITY & SESSION (Browser-Sync First) ---
  authToken: {
    type: String,
    required: false,
    select: false
  },
  ct0: {
    type: String, // X.com CSRF token
    select: false
  },
  cookies: {
    type: Array, // Full session cookie array
    select: false
  },
  userAgent: String,
  storageState: {
    type: Object,
    select: false
  },
  isVerified: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  needsReconnect: {
    type: Boolean,
    default: false
  },
  context: {
    niche: String,
    geography: String,
    tone: String,
    interests: [String],
    style: String,
    keywords: [String]
  },
  browserProfile: {
    userAgent: String,
    viewport: {
      width: { type: Number, default: 1280 },
      height: { type: Number, default: 720 }
    },
    deviceScaleFactor: { type: Number, default: 1 }
  },
  settings: {
    postsPerDay: {
      type: Number,
      default: 4,
      min: 1,
      max: 24
    },
    frequencyType: {
      type: String,
      enum: ['daily', 'hourly'],
      default: 'daily'
    },
    timezone: { 
      type: String, 
      default: 'UTC' 
    },
    schedulingMode: { 
      type: String, 
      enum: ['auto', 'manual'], 
      default: 'auto' 
    },
    preferredSlots: { 
      type: [String], 
      default: ['09:00', '13:00', '20:00'] 
    },
    frequencyValue: {
      type: Number,
      default: 4,
      min: 1,
      max: 24
    },
    paused: {
      type: Boolean,
      default: false
    },
    visualEnabled: { type: Boolean, default: false },
    imageFrequency: {
      type: Number,
      default: 2,
      min: 0,
      max: 24
    },
    lastSync: {
      type: Date
    }
  }
}, { timestamps: true });

twitterAccountSchema.index({ user: 1, username: 1 }, { unique: true });
twitterAccountSchema.index({ isActive: 1 });

twitterAccountSchema.set('toJSON', {
  getters: true,
  transform: (doc, ret) => {
    for (const key of ['cookies','authToken','ct0','storageState','accessToken']) delete ret[key];
    delete ret.refreshToken;
    return ret;
  }
});

twitterAccountSchema.set('toObject', { getters: true });

export default mongoose.model('TwitterAccount', twitterAccountSchema);

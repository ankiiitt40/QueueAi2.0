import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please fill a valid email address']
  },
  name: {
    type: String,
    required: [true, 'Please provide your name'],
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false // Ensures password is not returned in queries by default
  },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    // --- SUBSCRIPTION & CREDITS ---
    plan: {
      type: String,
      enum: ['free', 'elite', 'enterprise'],
      default: 'free'
    },
    credits: {
      type: Number,
      default: 5 // Free tier limit
    },
    subscriptionExpires: {
      type: Date
    },
    razorpayOrderId: {
      type: String
    }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;

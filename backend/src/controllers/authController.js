import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

// Senior Config: Production-ready cookie settings
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

/**
 * Sign JWT Token with security checks
 */
const signToken = (userId, role) => {
  if (!config.jwtSecret) throw new Error('CRITICAL: JWT_SECRET missing');
  return jwt.sign({ userId, role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn || '90d'
  });
};

/**
 * Unified Token Sender
 */
const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken(user._id, user.role);


  res.cookie('token', token, cookieOptions);
  user.password = undefined; // Strip sensitive data

  res.status(statusCode).json({
    status: 'success',
    token,
    user: {
      id: user._id, _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;


    // 1. Validation
    if (!name || !email || !password) {
      return next(new AppError('All fields are required', 400));
    }

    // 2. Check duplicate
    const exists = await User.findOne({ email });
    if (exists) return next(new AppError('User already exists', 400));

    // 3. Create & Save
    const user = await User.create({ name, email, password });


    // 4. Send Response
    sendTokenResponse(user, 201, res);
  } catch (error) {

    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;


    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return next(new AppError('Invalid credentials', 401));
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {

    next(error);
  }
};

export const logout = (req, res) => {
  res.clearCookie('token');
  res.status(200).json({ status: 'success' });
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({ status: 'success', user });
  } catch (error) {
    next(error);
  }
};

export const twitterLogin = async (req, res, next) => {
  try {
    const twitterAuthService = await import('../services/twitterAuthService.js');
    const authUrl = await twitterAuthService.generateAuthUrl(req.user._id);
    res.json({ url: authUrl });
  } catch (error) {

    next(error);
  }
};

export const twitterCallback = async (req, res, next) => {
  try {
    const twitterAuthService = await import('../services/twitterAuthService.js');
    const { code, state } = req.query;
    await twitterAuthService.handleCallback(code, state);
    const frontendUrl = config.clientUrl || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/?connection=success`);
  } catch (error) {

    const frontendUrl = config.clientUrl || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/?connection=failed`);
  }
};

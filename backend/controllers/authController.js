import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { sendWelcomeEmail } from '../utils/sendEmail.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * Generate a signed JWT for the given user ID.
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    // Create user (password is hashed by the pre-save hook)
    const user = await User.create({ name, email, password });

    // Send welcome email (non-blocking — don't fail registration if email fails)
    sendWelcomeEmail({ to: user.email, userName: user.name }).catch((err) => {
      console.error('Welcome email failed:', err.message);
    });

    const token = generateToken(user._id);

    return sendSuccess(res, 201, 'Account created successfully', {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        currency: user.currency,
        emailNotifications: user.emailNotifications,
        monthlyBudgetAlerts: user.monthlyBudgetAlerts,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return sendError(res, 500, 'Server error during registration.');
  }
};

/**
 * @desc    Login an existing user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  const { email, password } = req.body;

  try {
    // Explicitly select password field (it's excluded by default via `select: false`)
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    const token = generateToken(user._id);

    return sendSuccess(res, 200, 'Login successful', {
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        currency: user.currency,
        emailNotifications: user.emailNotifications,
        monthlyBudgetAlerts: user.monthlyBudgetAlerts,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return sendError(res, 500, 'Server error during login.');
  }
};

/**
 * @desc    Get the currently authenticated user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    // req.user is set by the protect middleware
    const user = await User.findById(req.user._id);

    if (!user) {
      return sendError(res, 404, 'User not found.');
    }

    return sendSuccess(res, 200, 'User profile fetched', {
      _id: user._id,
      name: user.name,
      email: user.email,
      profilePicture: user.profilePicture,
      currency: user.currency,
      emailNotifications: user.emailNotifications,
      monthlyBudgetAlerts: user.monthlyBudgetAlerts,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  } catch (error) {
    console.error('GetMe error:', error);
    return sendError(res, 500, 'Server error fetching profile.');
  }
};

import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { upload, uploadToCloudinary, deleteFromCloudinary } from '../middleware/upload.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    Get current user profile
 * @route   GET /api/user/profile
 * @access  Private
 */
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return sendError(res, 404, 'User not found.');

    return sendSuccess(res, 200, 'Profile fetched successfully', {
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
    console.error('getProfile error:', error);
    return sendError(res, 500, 'Server error fetching profile.');
  }
};

/**
 * @desc    Update current user profile (name, currency, notification prefs)
 * @route   PUT /api/user/profile
 * @access  Private
 */
export const updateProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  try {
    const { name, currency, emailNotifications, monthlyBudgetAlerts } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) return sendError(res, 404, 'User not found.');

    if (name !== undefined) user.name = name.trim();
    if (currency !== undefined) user.currency = currency;
    if (emailNotifications !== undefined) user.emailNotifications = Boolean(emailNotifications);
    if (monthlyBudgetAlerts !== undefined) user.monthlyBudgetAlerts = Boolean(monthlyBudgetAlerts);

    await user.save();

    return sendSuccess(res, 200, 'Profile updated successfully', {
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
    console.error('updateProfile error:', error);
    return sendError(res, 500, 'Server error updating profile.');
  }
};

/**
 * @desc    Change the authenticated user's password
 * @route   PUT /api/user/password
 * @access  Private
 */
export const changePassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  try {
    const { currentPassword, newPassword } = req.body;

    // Explicitly select password (excluded by default)
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return sendError(res, 404, 'User not found.');

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return sendError(res, 401, 'Current password is incorrect.');
    }

    // Ensure new password is different
    const isSame = await user.matchPassword(newPassword);
    if (isSame) {
      return sendError(res, 400, 'New password must be different from your current password.');
    }

    user.password = newPassword; // Pre-save hook will hash it
    await user.save();

    return sendSuccess(res, 200, 'Password changed successfully.');
  } catch (error) {
    console.error('changePassword error:', error);
    return sendError(res, 500, 'Server error changing password.');
  }
};

/**
 * @desc    Upload / replace profile picture
 * @route   PUT /api/user/avatar
 * @access  Private
 * Middleware: upload.single('avatar') applied in the route
 */
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 400, 'No image file provided. Please upload a JPEG, PNG, or WebP image.');
    }

    const user = await User.findById(req.user._id);
    if (!user) return sendError(res, 404, 'User not found.');

    // Delete existing Cloudinary asset if present
    if (user.profilePicturePublicId) {
      await deleteFromCloudinary(user.profilePicturePublicId);
    }

    // Upload new image to Cloudinary
    const result = await uploadToCloudinary(
      req.file.buffer,
      'smart-finance-tracker/avatars'
    );

    user.profilePicture = result.secure_url;
    user.profilePicturePublicId = result.public_id;
    await user.save();

    return sendSuccess(res, 200, 'Profile picture updated successfully', {
      profilePicture: user.profilePicture,
    });
  } catch (error) {
    console.error('uploadAvatar error:', error);
    return sendError(res, 500, 'Server error uploading profile picture.');
  }
};

/**
 * @desc    Remove the user's profile picture (reset to default)
 * @route   DELETE /api/user/avatar
 * @access  Private
 */
export const removeAvatar = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return sendError(res, 404, 'User not found.');

    if (!user.profilePicture) {
      return sendError(res, 400, 'No profile picture to remove.');
    }

    // Delete from Cloudinary
    if (user.profilePicturePublicId) {
      await deleteFromCloudinary(user.profilePicturePublicId);
    }

    user.profilePicture = '';
    user.profilePicturePublicId = '';
    await user.save();

    return sendSuccess(res, 200, 'Profile picture removed successfully');
  } catch (error) {
    console.error('removeAvatar error:', error);
    return sendError(res, 500, 'Server error removing profile picture.');
  }
};

/**
 * @desc    Delete user account and all associated data
 * @route   DELETE /api/user/account
 * @access  Private
 */
export const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return sendError(res, 400, 'Please provide your password to confirm account deletion.');
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) return sendError(res, 404, 'User not found.');

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, 'Incorrect password. Account deletion cancelled.');
    }

    // Clean up Cloudinary avatar
    if (user.profilePicturePublicId) {
      await deleteFromCloudinary(user.profilePicturePublicId);
    }

    // Import models lazily to avoid circular dependency issues
    const { default: Transaction } = await import('../models/Transaction.js');
    const { default: Budget } = await import('../models/Budget.js');

    // Delete all user data
    await Promise.all([
      Transaction.deleteMany({ user: user._id }),
      Budget.deleteMany({ user: user._id }),
      User.findByIdAndDelete(user._id),
    ]);

    return sendSuccess(res, 200, 'Account and all associated data deleted successfully.');
  } catch (error) {
    console.error('deleteAccount error:', error);
    return sendError(res, 500, 'Server error deleting account.');
  }
};

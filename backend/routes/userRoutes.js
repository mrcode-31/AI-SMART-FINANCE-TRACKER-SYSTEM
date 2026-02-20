import express from 'express';
import { body } from 'express-validator';
import protect from '../middleware/auth.js';
import {
  getProfile,
  updateProfile,
  changePassword,
  uploadAvatar,
  removeAvatar,
  deleteAccount,
} from '../controllers/userController.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Validation rules for updating profile
const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('currency')
    .optional()
    .isIn(['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD'])
    .withMessage('Invalid currency selection'),
  body('emailNotifications')
    .optional()
    .isBoolean()
    .withMessage('emailNotifications must be a boolean'),
  body('monthlyBudgetAlerts')
    .optional()
    .isBoolean()
    .withMessage('monthlyBudgetAlerts must be a boolean'),
];

// Validation rules for changing password
const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters')
    .matches(/\d/)
    .withMessage('New password must contain at least one number'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your new password')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

// GET    /api/user/profile   — get current user profile
// PUT    /api/user/profile   — update name, currency, notification prefs
router
  .route('/profile')
  .get(getProfile)
  .put(updateProfileValidation, updateProfile);

// PUT    /api/user/password  — change password
router.put('/password', changePasswordValidation, changePassword);

// PUT    /api/user/avatar    — upload / replace profile picture
// DELETE /api/user/avatar    — remove profile picture
router
  .route('/avatar')
  .put(upload.single('avatar'), uploadAvatar)
  .delete(removeAvatar);

// DELETE /api/user/account   — permanently delete account + all data
router.delete('/account', deleteAccount);

export default router;

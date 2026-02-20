import express from 'express';
import { body, query } from 'express-validator';
import protect from '../middleware/auth.js';
import {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  deleteMultipleTransactions,
  getMonthlySummary,
  getCategoryBreakdown,
  getMonthlyTotals,
  getDashboardStats,
} from '../controllers/transactionController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Validation rules for creating/updating a transaction
const transactionValidation = [
  body('type')
    .notEmpty().withMessage('Transaction type is required')
    .isIn(['income', 'expense']).withMessage('Type must be "income" or "expense"'),
  body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isLength({ max: 50 }).withMessage('Category cannot exceed 50 characters'),
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0.01 }).withMessage('Amount must be a positive number greater than 0'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters'),
  body('date')
    .optional()
    .isISO8601().withMessage('Date must be a valid ISO 8601 date'),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'card', 'bank_transfer', 'upi', 'other'])
    .withMessage('Invalid payment method'),
  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),
  body('isRecurring')
    .optional()
    .isBoolean().withMessage('isRecurring must be a boolean'),
  body('recurringFrequency')
    .optional({ nullable: true })
    .isIn(['daily', 'weekly', 'monthly', 'yearly', null])
    .withMessage('Invalid recurring frequency'),
];

const updateTransactionValidation = [
  body('type')
    .optional()
    .isIn(['income', 'expense']).withMessage('Type must be "income" or "expense"'),
  body('category')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Category must be between 1 and 50 characters'),
  body('amount')
    .optional()
    .isFloat({ min: 0.01 }).withMessage('Amount must be a positive number greater than 0'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters'),
  body('date')
    .optional()
    .isISO8601().withMessage('Date must be a valid ISO 8601 date'),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'card', 'bank_transfer', 'upi', 'other'])
    .withMessage('Invalid payment method'),
  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),
  body('isRecurring')
    .optional()
    .isBoolean().withMessage('isRecurring must be a boolean'),
  body('recurringFrequency')
    .optional({ nullable: true })
    .isIn(['daily', 'weekly', 'monthly', 'yearly', null])
    .withMessage('Invalid recurring frequency'),
];

// ─── Specific routes (must come BEFORE /:id routes) ───────────────────────────

// GET  /api/transactions/dashboard
router.get('/dashboard', getDashboardStats);

// GET  /api/transactions/summary?month=6&year=2025
router.get('/summary', getMonthlySummary);

// GET  /api/transactions/categories?type=expense&months=1
router.get('/categories', getCategoryBreakdown);

// GET  /api/transactions/monthly-totals?months=6
router.get('/monthly-totals', getMonthlyTotals);

// ─── Collection routes ─────────────────────────────────────────────────────────

// GET    /api/transactions          — list with filters & pagination
// POST   /api/transactions          — create new transaction
// DELETE /api/transactions          — bulk delete (body: { ids: [...] })
router.route('/')
  .get(getTransactions)
  .post(transactionValidation, createTransaction)
  .delete(deleteMultipleTransactions);

// ─── Single resource routes ────────────────────────────────────────────────────

// GET    /api/transactions/:id
// PUT    /api/transactions/:id
// DELETE /api/transactions/:id
router.route('/:id')
  .get(getTransactionById)
  .put(updateTransactionValidation, updateTransaction)
  .delete(deleteTransaction);

export default router;

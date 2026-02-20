import express from 'express';
import { body } from 'express-validator';
import protect from '../middleware/auth.js';
import {
  getBudgets,
  getBudgetById,
  createBudget,
  updateBudget,
  deleteBudget,
  getBudgetOverview,
  getUnbudgetedCategories,
} from '../controllers/budgetController.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Validation rules for creating a budget
const createBudgetValidation = [
  body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isLength({ max: 50 }).withMessage('Category cannot exceed 50 characters'),
  body('amount')
    .notEmpty().withMessage('Budget amount is required')
    .isFloat({ min: 1 }).withMessage('Budget amount must be at least 1'),
  body('month')
    .optional()
    .isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  body('year')
    .optional()
    .isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000 and 2100'),
  body('alertThreshold')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Alert threshold must be between 1 and 100'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Notes cannot exceed 200 characters'),
];

// Validation rules for updating a budget
const updateBudgetValidation = [
  body('category')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Category must be between 1 and 50 characters'),
  body('amount')
    .optional()
    .isFloat({ min: 1 }).withMessage('Budget amount must be at least 1'),
  body('alertThreshold')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Alert threshold must be between 1 and 100'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Notes cannot exceed 200 characters'),
];

// ─── Specific routes (must come BEFORE /:id routes) ───────────────────────────

// GET /api/budget/overview
router.get('/overview', getBudgetOverview);

// GET /api/budget/unbudgeted?month=6&year=2025
router.get('/unbudgeted', getUnbudgetedCategories);

// ─── Collection routes ─────────────────────────────────────────────────────────

// GET  /api/budget?month=6&year=2025   — list all budgets with live spending
// POST /api/budget                     — create a new budget entry
router.route('/')
  .get(getBudgets)
  .post(createBudgetValidation, createBudget);

// ─── Single resource routes ────────────────────────────────────────────────────

// GET    /api/budget/:id
// PUT    /api/budget/:id
// DELETE /api/budget/:id
router.route('/:id')
  .get(getBudgetById)
  .put(updateBudgetValidation, updateBudget)
  .delete(deleteBudget);

export default router;

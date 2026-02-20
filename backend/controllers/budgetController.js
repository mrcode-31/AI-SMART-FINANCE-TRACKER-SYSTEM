import { validationResult } from 'express-validator';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    Get all budgets for the current user (with live spending data)
 * @route   GET /api/budget?month=6&year=2025
 * @access  Private
 */
export const getBudgets = async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year  = parseInt(req.query.year)  || now.getFullYear();

    if (month < 1 || month > 12) {
      return sendError(res, 400, 'Invalid month. Must be between 1 and 12.');
    }

    const budgetsWithSpending = await Budget.getBudgetsWithSpending(
      req.user._id,
      month,
      year
    );

    // Total budgeted vs total spent this month
    const totalBudgeted = budgetsWithSpending.reduce((s, b) => s + b.amount, 0);
    const totalSpent    = budgetsWithSpending.reduce((s, b) => s + b.spent,  0);

    return sendSuccess(res, 200, 'Budgets fetched successfully', {
      month,
      year,
      budgets: budgetsWithSpending,
      summary: {
        totalBudgeted: parseFloat(totalBudgeted.toFixed(2)),
        totalSpent:    parseFloat(totalSpent.toFixed(2)),
        totalRemaining: parseFloat(Math.max(totalBudgeted - totalSpent, 0).toFixed(2)),
        overallPercentage:
          totalBudgeted > 0
            ? parseFloat(Math.min((totalSpent / totalBudgeted) * 100, 100).toFixed(1))
            : 0,
      },
    });
  } catch (error) {
    console.error('getBudgets error:', error);
    return sendError(res, 500, 'Server error fetching budgets.');
  }
};

/**
 * @desc    Get a single budget by ID (with live spending)
 * @route   GET /api/budget/:id
 * @access  Private
 */
export const getBudgetById = async (req, res) => {
  try {
    const budget = await Budget.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).lean();

    if (!budget) {
      return sendError(res, 404, 'Budget not found.');
    }

    // Attach live spending for this budget's category/month/year
    const [enriched] = await Budget.getBudgetsWithSpending(
      req.user._id,
      budget.month,
      budget.year
    );

    const result = enriched || budget;

    return sendSuccess(res, 200, 'Budget fetched successfully', result);
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 400, 'Invalid budget ID.');
    }
    console.error('getBudgetById error:', error);
    return sendError(res, 500, 'Server error fetching budget.');
  }
};

/**
 * @desc    Create a new budget entry for a category/month/year
 * @route   POST /api/budget
 * @access  Private
 */
export const createBudget = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  try {
    const now = new Date();
    const {
      category,
      amount,
      month          = now.getMonth() + 1,
      year           = now.getFullYear(),
      alertThreshold = 80,
      notes          = '',
    } = req.body;

    // Enforce unique budget per user/category/month/year
    const existing = await Budget.findOne({
      user: req.user._id,
      category,
      month: parseInt(month),
      year:  parseInt(year),
    });

    if (existing) {
      return sendError(
        res,
        409,
        `A budget for "${category}" in this month already exists. Update it instead.`
      );
    }

    const budget = await Budget.create({
      user:           req.user._id,
      category,
      amount:         parseFloat(amount),
      month:          parseInt(month),
      year:           parseInt(year),
      alertThreshold: parseInt(alertThreshold),
      notes,
    });

    return sendSuccess(res, 201, 'Budget created successfully', budget);
  } catch (error) {
    if (error.code === 11000) {
      return sendError(
        res,
        409,
        'A budget for this category and month already exists.'
      );
    }
    console.error('createBudget error:', error);
    return sendError(res, 500, 'Server error creating budget.');
  }
};

/**
 * @desc    Update an existing budget
 * @route   PUT /api/budget/:id
 * @access  Private
 */
export const updateBudget = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  try {
    const budget = await Budget.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!budget) {
      return sendError(res, 404, 'Budget not found.');
    }

    const { amount, alertThreshold, notes, category } = req.body;

    // If category is being changed, check for duplicate
    if (category && category !== budget.category) {
      const duplicate = await Budget.findOne({
        user:     req.user._id,
        category,
        month:    budget.month,
        year:     budget.year,
        _id:      { $ne: budget._id },
      });
      if (duplicate) {
        return sendError(
          res,
          409,
          `A budget for "${category}" already exists for this month.`
        );
      }
      budget.category = category;
    }

    if (amount      !== undefined) budget.amount         = parseFloat(amount);
    if (alertThreshold !== undefined) budget.alertThreshold = parseInt(alertThreshold);
    if (notes       !== undefined) budget.notes          = notes;

    // Reset alertSent so the updated threshold is re-evaluated
    budget.alertSent = false;

    await budget.save();

    return sendSuccess(res, 200, 'Budget updated successfully', budget);
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 400, 'Invalid budget ID.');
    }
    if (error.code === 11000) {
      return sendError(
        res,
        409,
        'A budget for this category and month already exists.'
      );
    }
    console.error('updateBudget error:', error);
    return sendError(res, 500, 'Server error updating budget.');
  }
};

/**
 * @desc    Delete a budget
 * @route   DELETE /api/budget/:id
 * @access  Private
 */
export const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!budget) {
      return sendError(res, 404, 'Budget not found.');
    }

    return sendSuccess(res, 200, 'Budget deleted successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 400, 'Invalid budget ID.');
    }
    console.error('deleteBudget error:', error);
    return sendError(res, 500, 'Server error deleting budget.');
  }
};

/**
 * @desc    Get a quick overview — budgets vs actual spending for the current month
 *          plus a list of categories that are over budget or near the limit.
 * @route   GET /api/budget/overview
 * @access  Private
 */
export const getBudgetOverview = async (req, res) => {
  try {
    const now   = new Date();
    const month = now.getMonth() + 1;
    const year  = now.getFullYear();

    const budgetsWithSpending = await Budget.getBudgetsWithSpending(
      req.user._id,
      month,
      year
    );

    const overBudget  = budgetsWithSpending.filter((b) => b.isOverBudget);
    const nearLimit   = budgetsWithSpending.filter(
      (b) => !b.isOverBudget && b.percentage >= b.alertThreshold
    );
    const onTrack     = budgetsWithSpending.filter(
      (b) => !b.isOverBudget && b.percentage < b.alertThreshold
    );

    const totalBudgeted = budgetsWithSpending.reduce((s, b) => s + b.amount, 0);
    const totalSpent    = budgetsWithSpending.reduce((s, b) => s + b.spent,  0);

    return sendSuccess(res, 200, 'Budget overview fetched', {
      month,
      year,
      totalBudgets: budgetsWithSpending.length,
      totalBudgeted: parseFloat(totalBudgeted.toFixed(2)),
      totalSpent:    parseFloat(totalSpent.toFixed(2)),
      totalRemaining: parseFloat(Math.max(totalBudgeted - totalSpent, 0).toFixed(2)),
      overBudgetCount:  overBudget.length,
      nearLimitCount:   nearLimit.length,
      onTrackCount:     onTrack.length,
      overBudget,
      nearLimit,
      onTrack,
    });
  } catch (error) {
    console.error('getBudgetOverview error:', error);
    return sendError(res, 500, 'Server error fetching budget overview.');
  }
};

/**
 * @desc    Get unbudgeted expense categories for the current month
 *          (categories that have spending but no budget set)
 * @route   GET /api/budget/unbudgeted
 * @access  Private
 */
export const getUnbudgetedCategories = async (req, res) => {
  try {
    const now   = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year  = parseInt(req.query.year)  || now.getFullYear();

    const start = new Date(year, month - 1, 1);
    const end   = new Date(year, month, 0, 23, 59, 59);

    // Categories with actual spending this month
    const spentCategories = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id:   '$category',
          spent: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Categories that already have a budget
    const budgetedCategories = await Budget.find({
      user:  req.user._id,
      month,
      year,
    })
      .select('category')
      .lean();

    const budgetedSet = new Set(budgetedCategories.map((b) => b.category));

    const unbudgeted = spentCategories
      .filter((c) => !budgetedSet.has(c._id))
      .map((c) => ({
        category: c._id,
        spent:    parseFloat(c.spent.toFixed(2)),
        count:    c.count,
      }))
      .sort((a, b) => b.spent - a.spent);

    return sendSuccess(res, 200, 'Unbudgeted categories fetched', {
      month,
      year,
      unbudgeted,
    });
  } catch (error) {
    console.error('getUnbudgetedCategories error:', error);
    return sendError(res, 500, 'Server error fetching unbudgeted categories.');
  }
};

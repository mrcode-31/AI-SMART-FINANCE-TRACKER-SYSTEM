import { validationResult } from 'express-validator';
import Transaction from '../models/Transaction.js';
import { sendSuccess, sendError, sendPaginated } from '../utils/response.js';

// Valid categories
export const INCOME_CATEGORIES = [
  'Salary', 'Freelance', 'Investment', 'Business', 'Gift', 'Bonus', 'Rental', 'Other',
];
export const EXPENSE_CATEGORIES = [
  'Food & Dining', 'Transportation', 'Housing', 'Entertainment', 'Healthcare',
  'Shopping', 'Education', 'Bills & Utilities', 'Travel', 'Personal Care',
  'Subscriptions', 'Insurance', 'Savings', 'Other',
];

/**
 * @desc    Get all transactions for the logged-in user (with filters + pagination)
 * @route   GET /api/transactions
 * @access  Private
 */
export const getTransactions = async (req, res) => {
  try {
    const {
      type,
      category,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      search,
      paymentMethod,
      page = 1,
      limit = 20,
      sort = '-date',
    } = req.query;

    const filter = { user: req.user._id };

    if (type && ['income', 'expense'].includes(type)) {
      filter.type = type;
    }
    if (category) {
      filter.category = category;
    }
    if (paymentMethod) {
      filter.paymentMethod = paymentMethod;
    }
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
    if (minAmount !== undefined || maxAmount !== undefined) {
      filter.amount = {};
      if (minAmount !== undefined) filter.amount.$gte = parseFloat(minAmount);
      if (maxAmount !== undefined) filter.amount.$lte = parseFloat(maxAmount);
    }
    if (search) {
      filter.$or = [
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.min(Math.max(parseInt(limit), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    // Allowed sort fields
    const allowedSorts = ['date', '-date', 'amount', '-amount', 'category', '-category', 'createdAt', '-createdAt'];
    const sortField = allowedSorts.includes(sort) ? sort : '-date';

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort(sortField)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    return sendPaginated(res, 'Transactions fetched successfully', transactions, total, pageNum, limitNum);
  } catch (error) {
    console.error('getTransactions error:', error);
    return sendError(res, 500, 'Server error fetching transactions.');
  }
};

/**
 * @desc    Get a single transaction by ID
 * @route   GET /api/transactions/:id
 * @access  Private
 */
export const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return sendError(res, 404, 'Transaction not found.');
    }

    return sendSuccess(res, 200, 'Transaction fetched', transaction);
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 400, 'Invalid transaction ID.');
    }
    console.error('getTransactionById error:', error);
    return sendError(res, 500, 'Server error fetching transaction.');
  }
};

/**
 * @desc    Create a new transaction
 * @route   POST /api/transactions
 * @access  Private
 */
export const createTransaction = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  try {
    const {
      type,
      category,
      amount,
      description,
      date,
      paymentMethod,
      tags,
      isRecurring,
      recurringFrequency,
    } = req.body;

    const transaction = await Transaction.create({
      user: req.user._id,
      type,
      category,
      amount: parseFloat(amount),
      description: description || '',
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || 'other',
      tags: Array.isArray(tags) ? tags.map((t) => t.trim()).filter(Boolean) : [],
      isRecurring: isRecurring || false,
      recurringFrequency: recurringFrequency || null,
    });

    return sendSuccess(res, 201, 'Transaction created successfully', transaction);
  } catch (error) {
    console.error('createTransaction error:', error);
    return sendError(res, 500, 'Server error creating transaction.');
  }
};

/**
 * @desc    Update an existing transaction
 * @route   PUT /api/transactions/:id
 * @access  Private
 */
export const updateTransaction = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return sendError(res, 404, 'Transaction not found.');
    }

    const {
      type,
      category,
      amount,
      description,
      date,
      paymentMethod,
      tags,
      isRecurring,
      recurringFrequency,
    } = req.body;

    if (type !== undefined) transaction.type = type;
    if (category !== undefined) transaction.category = category;
    if (amount !== undefined) transaction.amount = parseFloat(amount);
    if (description !== undefined) transaction.description = description;
    if (date !== undefined) transaction.date = new Date(date);
    if (paymentMethod !== undefined) transaction.paymentMethod = paymentMethod;
    if (tags !== undefined) {
      transaction.tags = Array.isArray(tags) ? tags.map((t) => t.trim()).filter(Boolean) : [];
    }
    if (isRecurring !== undefined) transaction.isRecurring = isRecurring;
    if (recurringFrequency !== undefined) transaction.recurringFrequency = recurringFrequency;

    await transaction.save();

    return sendSuccess(res, 200, 'Transaction updated successfully', transaction);
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 400, 'Invalid transaction ID.');
    }
    console.error('updateTransaction error:', error);
    return sendError(res, 500, 'Server error updating transaction.');
  }
};

/**
 * @desc    Delete a transaction
 * @route   DELETE /api/transactions/:id
 * @access  Private
 */
export const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return sendError(res, 404, 'Transaction not found.');
    }

    return sendSuccess(res, 200, 'Transaction deleted successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 400, 'Invalid transaction ID.');
    }
    console.error('deleteTransaction error:', error);
    return sendError(res, 500, 'Server error deleting transaction.');
  }
};

/**
 * @desc    Delete multiple transactions at once
 * @route   DELETE /api/transactions
 * @access  Private
 */
export const deleteMultipleTransactions = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return sendError(res, 400, 'Please provide an array of transaction IDs.');
    }

    const result = await Transaction.deleteMany({
      _id: { $in: ids },
      user: req.user._id,
    });

    return sendSuccess(res, 200, `${result.deletedCount} transaction(s) deleted successfully`);
  } catch (error) {
    console.error('deleteMultipleTransactions error:', error);
    return sendError(res, 500, 'Server error deleting transactions.');
  }
};

/**
 * @desc    Get summary for a specific month (income, expense, balance, counts)
 * @route   GET /api/transactions/summary?month=6&year=2025
 * @access  Private
 */
export const getMonthlySummary = async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month) || now.getMonth() + 1;
    const year = parseInt(req.query.year) || now.getFullYear();

    if (month < 1 || month > 12) {
      return sendError(res, 400, 'Invalid month. Must be between 1 and 12.');
    }

    const summary = await Transaction.getMonthlySummary(req.user._id, year, month);

    return sendSuccess(res, 200, 'Monthly summary fetched', { month, year, ...summary });
  } catch (error) {
    console.error('getMonthlySummary error:', error);
    return sendError(res, 500, 'Server error fetching summary.');
  }
};

/**
 * @desc    Get category breakdown for expenses (last N months)
 * @route   GET /api/transactions/categories?type=expense&months=1
 * @access  Private
 */
export const getCategoryBreakdown = async (req, res) => {
  try {
    const type = req.query.type || 'expense';
    const months = Math.min(parseInt(req.query.months) || 1, 12);

    if (!['income', 'expense'].includes(type)) {
      return sendError(res, 400, 'Type must be "income" or "expense".');
    }

    const breakdown = await Transaction.getCategoryBreakdown(req.user._id, type, months);

    const total = breakdown.reduce((sum, c) => sum + c.total, 0);
    const result = breakdown.map((c) => ({
      category: c._id,
      amount: parseFloat(c.total.toFixed(2)),
      count: c.count,
      percentage: total > 0 ? parseFloat(((c.total / total) * 100).toFixed(1)) : 0,
    }));

    return sendSuccess(res, 200, 'Category breakdown fetched', { type, months, total: parseFloat(total.toFixed(2)), breakdown: result });
  } catch (error) {
    console.error('getCategoryBreakdown error:', error);
    return sendError(res, 500, 'Server error fetching category breakdown.');
  }
};

/**
 * @desc    Get monthly totals for the last N months (for charts)
 * @route   GET /api/transactions/monthly-totals?months=6
 * @access  Private
 */
export const getMonthlyTotals = async (req, res) => {
  try {
    const months = Math.min(parseInt(req.query.months) || 6, 24);

    const raw = await Transaction.getMonthlyTotals(req.user._id, months);

    // Build a structured array of { label, income, expense, balance }
    const now = new Date();
    const result = [];

    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yr = d.getFullYear();
      const mo = d.getMonth() + 1;

      const incomeEntry = raw.find(
        (r) => r._id.year === yr && r._id.month === mo && r._id.type === 'income'
      );
      const expenseEntry = raw.find(
        (r) => r._id.year === yr && r._id.month === mo && r._id.type === 'expense'
      );

      const income = incomeEntry ? parseFloat(incomeEntry.total.toFixed(2)) : 0;
      const expense = expenseEntry ? parseFloat(expenseEntry.total.toFixed(2)) : 0;

      result.push({
        label: d.toLocaleString('default', { month: 'short', year: 'numeric' }),
        year: yr,
        month: mo,
        income,
        expense,
        balance: parseFloat((income - expense).toFixed(2)),
      });
    }

    return sendSuccess(res, 200, 'Monthly totals fetched', { months, totals: result });
  } catch (error) {
    console.error('getMonthlyTotals error:', error);
    return sendError(res, 500, 'Server error fetching monthly totals.');
  }
};

/**
 * @desc    Get dashboard stats (current month + recent transactions)
 * @route   GET /api/transactions/dashboard
 * @access  Private
 */
export const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const [monthlySummary, categoryBreakdown, recentTransactions, monthlyTotalsRaw] =
      await Promise.all([
        Transaction.getMonthlySummary(req.user._id, year, month),
        Transaction.getCategoryBreakdown(req.user._id, 'expense', 1),
        Transaction.find({ user: req.user._id })
          .sort('-date')
          .limit(5)
          .lean(),
        Transaction.getMonthlyTotals(req.user._id, 6),
      ]);

    // Build 6-month chart data
    const chartData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yr = d.getFullYear();
      const mo = d.getMonth() + 1;

      const incomeEntry = monthlyTotalsRaw.find(
        (r) => r._id.year === yr && r._id.month === mo && r._id.type === 'income'
      );
      const expenseEntry = monthlyTotalsRaw.find(
        (r) => r._id.year === yr && r._id.month === mo && r._id.type === 'expense'
      );

      chartData.push({
        label: d.toLocaleString('default', { month: 'short' }),
        income: incomeEntry ? parseFloat(incomeEntry.total.toFixed(2)) : 0,
        expense: expenseEntry ? parseFloat(expenseEntry.total.toFixed(2)) : 0,
      });
    }

    const totalCategorySpend = categoryBreakdown.reduce((s, c) => s + c.total, 0);
    const formattedCategories = categoryBreakdown.slice(0, 5).map((c) => ({
      category: c._id,
      amount: parseFloat(c.total.toFixed(2)),
      percentage: totalCategorySpend > 0
        ? parseFloat(((c.total / totalCategorySpend) * 100).toFixed(1))
        : 0,
    }));

    return sendSuccess(res, 200, 'Dashboard stats fetched', {
      currentMonth: { month, year, ...monthlySummary },
      topCategories: formattedCategories,
      recentTransactions,
      chartData,
    });
  } catch (error) {
    console.error('getDashboardStats error:', error);
    return sendError(res, 500, 'Server error fetching dashboard stats.');
  }
};

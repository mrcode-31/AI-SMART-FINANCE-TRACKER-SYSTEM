import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [1, 'Budget amount must be at least 1'],
    },
    month: {
      type: Number,
      required: [true, 'Month is required'],
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: 2000,
    },
    alertThreshold: {
      type: Number,
      default: 80, // alert when 80% of budget is used
      min: 1,
      max: 100,
    },
    alertSent: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, 'Notes cannot exceed 200 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: one budget entry per user per category per month/year
budgetSchema.index({ user: 1, category: 1, month: 1, year: 1 }, { unique: true });
budgetSchema.index({ user: 1, month: 1, year: 1 });

// Virtual: get the period label e.g. "June 2025"
budgetSchema.virtual('periodLabel').get(function () {
  const date = new Date(this.year, this.month - 1, 1);
  return date.toLocaleString('default', { month: 'long', year: 'numeric' });
});

// Static: get all budgets for a user in a given month/year with spending totals
budgetSchema.statics.getBudgetsWithSpending = async function (userId, month, year) {
  const Transaction = mongoose.model('Transaction');
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const budgets = await this.find({ user: userId, month, year }).lean();

  const spending = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        type: 'expense',
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: '$category',
        spent: { $sum: '$amount' },
      },
    },
  ]);

  const spendingMap = {};
  spending.forEach((s) => {
    spendingMap[s._id] = s.spent;
  });

  return budgets.map((b) => {
    const spent = spendingMap[b.category] || 0;
    const percentage = Math.min((spent / b.amount) * 100, 100);
    const remaining = Math.max(b.amount - spent, 0);
    const isOverBudget = spent > b.amount;
    return { ...b, spent, percentage, remaining, isOverBudget };
  });
};

const Budget = mongoose.model('Budget', budgetSchema);
export default Budget;

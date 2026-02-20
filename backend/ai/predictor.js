import { SimpleLinearRegression } from 'ml-regression';

/**
 * Given an array of monthly totals (numbers), use simple linear regression
 * to predict the next month's value.
 * @param {number[]} values - Array of monthly totals in chronological order
 * @returns {number} predicted next value (floored to 2 decimal places, min 0)
 */
const predictNext = (values) => {
  if (!values || values.length === 0) return 0;
  if (values.length === 1) return values[0];

  const x = values.map((_, i) => i);
  const y = values;

  try {
    const regression = new SimpleLinearRegression(x, y);
    const predicted = regression.predict(values.length);
    return Math.max(parseFloat(predicted.toFixed(2)), 0);
  } catch {
    // Fallback: return average of last 3 months
    const recent = values.slice(-3);
    const avg = recent.reduce((sum, v) => sum + v, 0) / recent.length;
    return Math.max(parseFloat(avg.toFixed(2)), 0);
  }
};

/**
 * Build a month-indexed map from the raw aggregation result returned by
 * Transaction.getMonthlyTotals().
 *
 * @param {Array}  rawData - aggregation result [{ _id: {year, month, type}, total }]
 * @param {number} numMonths - how many months back to include
 * @returns {{ income: number[], expense: number[], labels: string[] }}
 */
const buildMonthlyArrays = (rawData, numMonths = 6) => {
  const now = new Date();
  const months = [];

  for (let i = numMonths - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }

  // Index raw data: "YYYY-MM-type" -> total
  const lookup = {};
  rawData.forEach(({ _id, total }) => {
    const key = `${_id.year}-${_id.month}-${_id.type}`;
    lookup[key] = total;
  });

  const income = months.map(({ year, month }) => lookup[`${year}-${month}-income`] || 0);
  const expense = months.map(({ year, month }) => lookup[`${year}-${month}-expense`] || 0);
  const labels = months.map(({ year, month }) => {
    const d = new Date(year, month - 1, 1);
    return d.toLocaleString('default', { month: 'short', year: 'numeric' });
  });

  return { income, expense, labels };
};

/**
 * Analyse spending patterns and return human-readable insight strings.
 * @param {number[]} expenseArr
 * @param {number[]} incomeArr
 * @param {string[]} labels
 * @param {number}   predictedExpense
 * @param {number}   predictedIncome
 * @returns {string[]}
 */
const generateInsights = (expenseArr, incomeArr, labels, predictedExpense, predictedIncome) => {
  const insights = [];

  if (expenseArr.length === 0) {
    insights.push('Not enough data yet. Start logging transactions to get personalised insights.');
    return insights;
  }

  // Trend
  const recent = expenseArr.slice(-2);
  if (recent.length === 2) {
    if (recent[1] > recent[0] * 1.1) {
      const pct = (((recent[1] - recent[0]) / (recent[0] || 1)) * 100).toFixed(1);
      insights.push(`⚠️ Your expenses increased by ${pct}% last month compared to the month before.`);
    } else if (recent[1] < recent[0] * 0.9) {
      const pct = (((recent[0] - recent[1]) / (recent[0] || 1)) * 100).toFixed(1);
      insights.push(`✅ Great job! Your expenses decreased by ${pct}% last month.`);
    } else {
      insights.push('📊 Your spending has been relatively stable over the last two months.');
    }
  }

  // Savings rate
  const lastIncome = incomeArr[incomeArr.length - 1] || 0;
  const lastExpense = expenseArr[expenseArr.length - 1] || 0;
  if (lastIncome > 0) {
    const savingsRate = (((lastIncome - lastExpense) / lastIncome) * 100).toFixed(1);
    if (parseFloat(savingsRate) >= 20) {
      insights.push(`💰 Excellent savings rate of ${savingsRate}% last month. Keep it up!`);
    } else if (parseFloat(savingsRate) > 0) {
      insights.push(`💡 Your savings rate was ${savingsRate}% last month. Aim for at least 20% to build a healthy emergency fund.`);
    } else if (lastExpense > lastIncome) {
      insights.push(`🚨 You spent more than you earned last month. Consider reviewing your expenses.`);
    }
  }

  // Prediction warning
  if (predictedExpense > 0) {
    const currentMonth = new Date().toLocaleString('default', { month: 'long' });
    insights.push(
      `🔮 Based on your history, you are predicted to spend $${predictedExpense.toFixed(2)} this month (${currentMonth}).`
    );

    if (predictedIncome > 0 && predictedExpense > predictedIncome) {
      insights.push(
        `⚠️ Your predicted expenses ($${predictedExpense.toFixed(2)}) exceed your predicted income ($${predictedIncome.toFixed(2)}). Consider cutting back.`
      );
    }
  }

  // Average monthly spend
  const avgExpense = expenseArr.reduce((a, b) => a + b, 0) / (expenseArr.filter((v) => v > 0).length || 1);
  insights.push(`📈 Your average monthly spending over the tracked period is $${avgExpense.toFixed(2)}.`);

  // Best month
  const minExpense = Math.min(...expenseArr.filter((v) => v > 0));
  const minIdx = expenseArr.lastIndexOf(minExpense);
  if (minIdx !== -1 && labels[minIdx]) {
    insights.push(`🏆 Your lowest spending month was ${labels[minIdx]} at $${minExpense.toFixed(2)}.`);
  }

  return insights;
};

/**
 * Main prediction function — called by the AI controller.
 *
 * @param {Array}  rawMonthlyData  - result from Transaction.getMonthlyTotals()
 * @param {Array}  categoryData    - result from Transaction.getCategoryBreakdown()
 * @param {number} numMonths       - how many months to include in analysis
 * @returns {Object} full AI analysis payload
 */
export const analyzefinances = (rawMonthlyData, categoryData, numMonths = 6) => {
  const { income, expense, labels } = buildMonthlyArrays(rawMonthlyData, numMonths);

  const predictedExpense = predictNext(expense.filter((_, i) => expense[i] > 0 || i < expense.length - 1)
    .length > 0 ? expense : []);
  const predictedIncome = predictNext(income.filter((_, i) => income[i] > 0 || i < income.length - 1)
    .length > 0 ? income : []);

  const balance = income.map((inc, i) => parseFloat((inc - expense[i]).toFixed(2)));

  // Category percentages
  const totalCategorySpend = categoryData.reduce((sum, c) => sum + c.total, 0);
  const categoryBreakdown = categoryData.map((c) => ({
    category: c._id,
    amount: parseFloat(c.total.toFixed(2)),
    count: c.count,
    percentage: totalCategorySpend > 0
      ? parseFloat(((c.total / totalCategorySpend) * 100).toFixed(1))
      : 0,
  }));

  // Top spending category
  const topCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;

  const insights = generateInsights(expense, income, labels, predictedExpense, predictedIncome);

  // Score: simple financial health score 0-100
  const lastIncome = income[income.length - 1] || 0;
  const lastExpense = expense[expense.length - 1] || 0;
  let score = 50;
  if (lastIncome > 0) {
    const ratio = lastExpense / lastIncome;
    if (ratio <= 0.5) score = 90;
    else if (ratio <= 0.7) score = 75;
    else if (ratio <= 0.9) score = 60;
    else if (ratio <= 1.0) score = 45;
    else score = 25;
  }

  const scoreLabel =
    score >= 80 ? 'Excellent' :
    score >= 65 ? 'Good' :
    score >= 45 ? 'Fair' : 'Needs Attention';

  return {
    chartData: {
      labels,
      income,
      expense,
      balance,
    },
    predictions: {
      nextMonthExpense: predictedExpense,
      nextMonthIncome: predictedIncome,
      nextMonthBalance: parseFloat((predictedIncome - predictedExpense).toFixed(2)),
    },
    categoryBreakdown,
    topCategory,
    insights,
    financialHealthScore: score,
    financialHealthLabel: scoreLabel,
  };
};

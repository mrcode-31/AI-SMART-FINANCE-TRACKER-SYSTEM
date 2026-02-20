import Transaction from '../models/Transaction.js';
import { analyzefinances } from '../ai/predictor.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    Get full AI-powered financial analysis & predictions
 * @route   GET /api/ai/insights
 * @access  Private
 */
export const getInsights = async (req, res) => {
  try {
    const months = Math.min(parseInt(req.query.months) || 6, 12);

    const [rawMonthlyData, categoryData] = await Promise.all([
      Transaction.getMonthlyTotals(req.user._id, months),
      Transaction.getCategoryBreakdown(req.user._id, 'expense', months),
    ]);

    const analysis = analyzefinances(rawMonthlyData, categoryData, months);

    return sendSuccess(res, 200, 'AI insights generated successfully', analysis);
  } catch (error) {
    console.error('getInsights error:', error);
    return sendError(res, 500, 'Server error generating AI insights.');
  }
};

/**
 * @desc    Get next-month expense & income predictions only
 * @route   GET /api/ai/predict
 * @access  Private
 */
export const getPredictions = async (req, res) => {
  try {
    const months = Math.min(parseInt(req.query.months) || 6, 12);

    const rawMonthlyData = await Transaction.getMonthlyTotals(req.user._id, months);
    const analysis = analyzefinances(rawMonthlyData, [], months);

    return sendSuccess(res, 200, 'Predictions generated successfully', {
      predictions: analysis.predictions,
      chartData: analysis.chartData,
    });
  } catch (error) {
    console.error('getPredictions error:', error);
    return sendError(res, 500, 'Server error generating predictions.');
  }
};

/**
 * @desc    Get spending tips & insights text only
 * @route   GET /api/ai/tips
 * @access  Private
 */
export const getTips = async (req, res) => {
  try {
    const months = Math.min(parseInt(req.query.months) || 3, 6);

    const [rawMonthlyData, categoryData] = await Promise.all([
      Transaction.getMonthlyTotals(req.user._id, months),
      Transaction.getCategoryBreakdown(req.user._id, 'expense', months),
    ]);

    const analysis = analyzefinances(rawMonthlyData, categoryData, months);

    return sendSuccess(res, 200, 'Tips fetched successfully', {
      insights: analysis.insights,
      financialHealthScore: analysis.financialHealthScore,
      financialHealthLabel: analysis.financialHealthLabel,
      topCategory: analysis.topCategory,
    });
  } catch (error) {
    console.error('getTips error:', error);
    return sendError(res, 500, 'Server error fetching tips.');
  }
};

/**
 * @desc    Get financial health score
 * @route   GET /api/ai/health-score
 * @access  Private
 */
export const getHealthScore = async (req, res) => {
  try {
    const rawMonthlyData = await Transaction.getMonthlyTotals(req.user._id, 3);
    const analysis = analyzefinances(rawMonthlyData, [], 3);

    const { financialHealthScore, financialHealthLabel, predictions } = analysis;

    let advice = '';
    if (financialHealthScore >= 80) {
      advice = 'Your finances are in great shape! Keep maintaining your savings discipline.';
    } else if (financialHealthScore >= 65) {
      advice = 'You are doing well. Try to increase your savings rate to above 20% for a stronger financial cushion.';
    } else if (financialHealthScore >= 45) {
      advice = 'There is room for improvement. Review your expense categories and identify areas to cut back.';
    } else {
      advice = 'Your expenses are significantly outpacing your income. Consider creating a strict budget and reducing non-essential spending immediately.';
    }

    return sendSuccess(res, 200, 'Health score fetched successfully', {
      score: financialHealthScore,
      label: financialHealthLabel,
      advice,
      predictions,
    });
  } catch (error) {
    console.error('getHealthScore error:', error);
    return sendError(res, 500, 'Server error fetching health score.');
  }
};

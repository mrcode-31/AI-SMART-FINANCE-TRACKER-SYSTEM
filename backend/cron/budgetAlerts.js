import cron from 'node-cron';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Budget from '../models/Budget.js';
import User from '../models/User.js';
import { sendBudgetAlertEmail } from '../utils/sendEmail.js';

dotenv.config();

/**
 * Daily cron job — runs at 09:00 AM every day.
 * Checks all budgets for the current month and sends alert emails
 * when a user's spending has reached or exceeded the alertThreshold.
 */
cron.schedule('0 9 * * *', async () => {
  console.log('⏰ [Cron] Running daily budget alert check...');

  // Only run if MongoDB is connected
  if (mongoose.connection.readyState !== 1) {
    console.warn('[Cron] MongoDB not connected. Skipping budget alert check.');
    return;
  }

  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // Get all budgets for this month that have not already had an alert sent
    const budgets = await Budget.find({
      month,
      year,
      alertSent: false,
    }).lean();

    if (budgets.length === 0) {
      console.log('[Cron] No budgets to check this cycle.');
      return;
    }

    // Group budgets by user
    const budgetsByUser = {};
    budgets.forEach((b) => {
      const uid = b.user.toString();
      if (!budgetsByUser[uid]) budgetsByUser[uid] = [];
      budgetsByUser[uid].push(b);
    });

    let alertsSent = 0;

    for (const [userId, userBudgets] of Object.entries(budgetsByUser)) {
      // Fetch user with email notifications enabled
      const user = await User.findById(userId).select(
        'name email emailNotifications monthlyBudgetAlerts'
      );

      if (!user || !user.emailNotifications || !user.monthlyBudgetAlerts) {
        continue;
      }

      // Get spending data for this user/month
      const budgetsWithSpending = await Budget.getBudgetsWithSpending(
        userId,
        month,
        year
      );

      for (const budget of budgetsWithSpending) {
        // Only alert if not yet sent AND spending >= alertThreshold
        if (!budget.alertSent && budget.percentage >= budget.alertThreshold) {
          const monthLabel = new Date(year, month - 1, 1).toLocaleString(
            'default',
            { month: 'long', year: 'numeric' }
          );

          // Send the alert email
          const result = await sendBudgetAlertEmail({
            to: user.email,
            userName: user.name,
            category: budget.category,
            budgetAmount: budget.amount,
            spentAmount: budget.spent,
            percentage: budget.percentage,
            month: monthLabel,
          });

          if (result.success) {
            // Mark this budget as alert sent so we don't spam
            await Budget.findByIdAndUpdate(budget._id, { alertSent: true });
            alertsSent++;
            console.log(
              `[Cron] Alert sent → ${user.email} | ${budget.category} | ${budget.percentage.toFixed(1)}% used`
            );
          } else {
            console.error(
              `[Cron] Failed to send alert to ${user.email}: ${result.error}`
            );
          }
        }
      }
    }

    console.log(
      `✅ [Cron] Budget alert check complete. ${alertsSent} alert(s) sent.`
    );
  } catch (error) {
    console.error(`❌ [Cron] Budget alert error: ${error.message}`);
  }
});

/**
 * Monthly reset job — runs at midnight on the 1st of every month.
 * Resets the alertSent flag on all budgets from the previous month
 * so alerts can fire again in the new month if needed.
 * (In practice, new Budget documents are created each month, but this
 *  handles any carry-over entries.)
 */
cron.schedule('0 0 1 * *', async () => {
  console.log('⏰ [Cron] Running monthly budget alert reset...');

  if (mongoose.connection.readyState !== 1) {
    console.warn('[Cron] MongoDB not connected. Skipping monthly reset.');
    return;
  }

  try {
    const now = new Date();
    // Target last month
    const prevMonth = now.getMonth() === 0 ? 12 : now.getMonth();
    const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

    const result = await Budget.updateMany(
      { month: prevMonth, year: prevYear, alertSent: true },
      { $set: { alertSent: false } }
    );

    console.log(
      `✅ [Cron] Monthly reset complete. ${result.modifiedCount} budget(s) reset.`
    );
  } catch (error) {
    console.error(`❌ [Cron] Monthly reset error: ${error.message}`);
  }
});

console.log('📅 Budget alert cron jobs registered.');

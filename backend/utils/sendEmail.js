import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Create a reusable transporter using environment credentials.
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false, // true for port 465, false for 587
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
};

/**
 * Send an email.
 * @param {Object} options
 * @param {string} options.to        - Recipient email address
 * @param {string} options.subject   - Email subject
 * @param {string} options.text      - Plain text body (fallback)
 * @param {string} [options.html]    - HTML body (preferred)
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `"Smart Finance Tracker" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html: html || text,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`📧 Email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Email send error: ${error.message}`);
    return { success: false, error: error.message };
  }
};

/**
 * Send a budget alert email when spending approaches/exceeds the limit.
 * @param {Object} params
 * @param {string} params.to           - Recipient email
 * @param {string} params.userName     - User's display name
 * @param {string} params.category     - Budget category name
 * @param {number} params.budgetAmount - Total budget amount
 * @param {number} params.spentAmount  - Amount spent so far
 * @param {number} params.percentage   - Percentage used
 * @param {string} params.month        - Month label e.g. "June 2025"
 */
export const sendBudgetAlertEmail = async ({
  to,
  userName,
  category,
  budgetAmount,
  spentAmount,
  percentage,
  month,
}) => {
  const isOverBudget = spentAmount > budgetAmount;
  const subject = isOverBudget
    ? `⚠️ Budget Exceeded: ${category} — ${month}`
    : `🔔 Budget Alert: ${category} is ${Math.round(percentage)}% used — ${month}`;

  const statusColor = isOverBudget ? '#ef4444' : '#f59e0b';
  const statusText = isOverBudget
    ? `You have <strong>exceeded</strong> your budget by <strong>$${(spentAmount - budgetAmount).toFixed(2)}</strong>.`
    : `You have used <strong>${Math.round(percentage)}%</strong> of your budget.`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          body { font-family: Arial, sans-serif; background: #f9fafb; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 32px 40px; color: white; }
          .header h1 { margin: 0; font-size: 24px; }
          .header p { margin: 4px 0 0; opacity: 0.85; font-size: 14px; }
          .body { padding: 32px 40px; }
          .alert-box { background: #fef3c7; border-left: 4px solid ${statusColor}; padding: 16px 20px; border-radius: 6px; margin-bottom: 24px; }
          .progress-bar-bg { background: #e5e7eb; border-radius: 9999px; height: 12px; margin: 12px 0; overflow: hidden; }
          .progress-bar-fill { height: 12px; border-radius: 9999px; background: ${statusColor}; width: ${Math.min(percentage, 100).toFixed(1)}%; }
          .detail-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          .detail-table td { padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
          .detail-table td:last-child { text-align: right; font-weight: 600; }
          .footer { background: #f9fafb; padding: 20px 40px; text-align: center; font-size: 12px; color: #9ca3af; }
          .btn { display: inline-block; background: #4f46e5; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; margin-top: 24px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>💰 Smart Finance Tracker</h1>
            <p>Budget Notification for ${month}</p>
          </div>
          <div class="body">
            <p>Hi <strong>${userName}</strong>,</p>
            <div class="alert-box">
              <strong>${category} Budget Update</strong><br/>
              ${statusText}
            </div>
            <div class="progress-bar-bg">
              <div class="progress-bar-fill"></div>
            </div>
            <p style="font-size:13px; color:#6b7280; margin-top:4px;">${Math.min(percentage, 100).toFixed(1)}% of budget used</p>
            <table class="detail-table">
              <tr><td>Category</td><td>${category}</td></tr>
              <tr><td>Monthly Budget</td><td>$${budgetAmount.toFixed(2)}</td></tr>
              <tr><td>Amount Spent</td><td style="color:${statusColor};">$${spentAmount.toFixed(2)}</td></tr>
              <tr><td>Remaining</td><td>$${Math.max(budgetAmount - spentAmount, 0).toFixed(2)}</td></tr>
            </table>
            <p style="margin-top:24px; font-size:14px; color:#6b7280;">
              Log in to your dashboard to review your spending and adjust your budget if needed.
            </p>
            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/budget" class="btn">View Budget Dashboard</a>
          </div>
          <div class="footer">
            You are receiving this email because budget alerts are enabled on your account.<br/>
            &copy; ${new Date().getFullYear()} Smart Finance Tracker. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${userName},\n\nBudget Alert for ${category} — ${month}\n${statusText.replace(/<[^>]+>/g, '')}\n\nBudget: $${budgetAmount.toFixed(2)}\nSpent: $${spentAmount.toFixed(2)}\nRemaining: $${Math.max(budgetAmount - spentAmount, 0).toFixed(2)}\n\nVisit your dashboard: ${process.env.CLIENT_URL || 'http://localhost:5173'}/budget`;

  return sendEmail({ to, subject, text, html });
};

/**
 * Send a welcome email to a newly registered user.
 * @param {Object} params
 * @param {string} params.to       - Recipient email
 * @param {string} params.userName - User's display name
 */
export const sendWelcomeEmail = async ({ to, userName }) => {
  const subject = '🎉 Welcome to Smart Finance Tracker!';

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          body { font-family: Arial, sans-serif; background: #f9fafb; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 32px 40px; color: white; text-align: center; }
          .header h1 { margin: 0; font-size: 28px; }
          .body { padding: 32px 40px; }
          .feature { display: flex; align-items: flex-start; margin-bottom: 16px; }
          .feature-icon { font-size: 24px; margin-right: 16px; flex-shrink: 0; }
          .feature-text h3 { margin: 0 0 4px; font-size: 15px; }
          .feature-text p { margin: 0; font-size: 13px; color: #6b7280; }
          .btn { display: inline-block; background: #4f46e5; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin-top: 24px; }
          .footer { background: #f9fafb; padding: 20px 40px; text-align: center; font-size: 12px; color: #9ca3af; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>💰 Smart Finance Tracker</h1>
            <p style="opacity:0.85; margin:8px 0 0;">Your personal finance companion</p>
          </div>
          <div class="body">
            <p style="font-size:16px;">Hi <strong>${userName}</strong>, welcome aboard! 🎉</p>
            <p style="color:#6b7280; font-size:14px;">You're all set to take control of your finances. Here's what you can do:</p>
            <div class="feature">
              <div class="feature-icon">📊</div>
              <div class="feature-text">
                <h3>Track Transactions</h3>
                <p>Log income and expenses, tag them by category, and view your history at a glance.</p>
              </div>
            </div>
            <div class="feature">
              <div class="feature-icon">🎯</div>
              <div class="feature-text">
                <h3>Set Monthly Budgets</h3>
                <p>Create spending limits per category and receive alerts before you overspend.</p>
              </div>
            </div>
            <div class="feature">
              <div class="feature-icon">🤖</div>
              <div class="feature-text">
                <h3>AI-Powered Insights</h3>
                <p>Get smart predictions and personalized tips based on your spending patterns.</p>
              </div>
            </div>
            <div class="feature">
              <div class="feature-icon">📈</div>
              <div class="feature-text">
                <h3>Visual Reports</h3>
                <p>Interactive charts to visualize income vs expenses and spending breakdowns.</p>
              </div>
            </div>
            <div style="text-align:center;">
              <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}" class="btn">Go to Dashboard</a>
            </div>
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} Smart Finance Tracker. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `Hi ${userName},\n\nWelcome to Smart Finance Tracker!\n\nStart tracking your income and expenses, set budgets, and get AI-powered insights.\n\nVisit your dashboard: ${process.env.CLIENT_URL || 'http://localhost:5173'}`;

  return sendEmail({ to, subject, text, html });
};

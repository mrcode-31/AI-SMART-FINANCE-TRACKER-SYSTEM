# 💰 Smart Finance Tracker

A full-stack personal finance management web application built with **React + Vite** (frontend) and **Node.js + Express + MongoDB** (backend). Track income and expenses, set budgets, visualize spending patterns, and get AI-powered financial insights.

---

## 🖥️ Live Preview

> Run locally — see [Getting Started](#-getting-started) below.

---

## ✨ Features

- **🔐 Authentication** — Secure JWT-based register/login with password hashing (bcrypt)
- **💸 Transaction Management** — Add, edit, delete, filter, search, and bulk-delete income/expense transactions
- **🎯 Budget Tracking** — Set monthly spending limits per category with real-time progress bars
- **📊 Dashboard** — Summary cards (income, expenses, balance, savings rate) with recent transactions
- **📈 Charts** — Interactive monthly bar chart (income vs expense) and spending pie chart (by category)
- **🤖 AI Insights** — Spending predictions, financial health score, and personalised tips
- **👤 Profile Management** — Update name, email, currency preference, avatar (Cloudinary upload)
- **📧 Email Notifications** — Welcome emails and budget alert emails via Nodemailer
- **🔔 Budget Alerts** — Cron job that automatically emails users when they approach/exceed budget limits
- **📱 Responsive Design** — Works on desktop and mobile browsers
- **🌙 Recurring Transactions** — Mark transactions as recurring with daily/weekly/monthly/yearly frequency

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| Vite 7 | Build tool & dev server |
| React Router v7 | Client-side routing |
| Tailwind CSS v4 | Utility-first styling |
| Recharts | Interactive charts |
| Axios | HTTP client |
| React Toastify | Toast notifications |

### Backend
| Technology | Purpose |
|---|---|
| Node.js + Express | REST API server |
| MongoDB + Mongoose | Database & ODM |
| JSON Web Tokens | Authentication |
| bcryptjs | Password hashing |
| express-validator | Request validation |
| Nodemailer | Email sending |
| Cloudinary | Profile picture uploads |
| node-cron | Scheduled budget alert jobs |
| ml-regression | AI spending predictions |

---

## 📁 Project Structure

```
smart-finance-tracker/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # Register, login, getMe
│   │   ├── transactionController.js
│   │   ├── budgetController.js
│   │   ├── userController.js
│   │   └── aiController.js
│   ├── cron/
│   │   └── budgetAlerts.js        # Scheduled email alerts
│   ├── middleware/
│   │   ├── auth.js                # JWT protect middleware
│   │   └── upload.js              # Multer + Cloudinary
│   ├── models/
│   │   ├── User.js
│   │   ├── Transaction.js
│   │   └── Budget.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── transactionRoutes.js
│   │   ├── budgetRoutes.js
│   │   ├── userRoutes.js
│   │   └── aiRoutes.js
│   ├── utils/
│   │   ├── sendEmail.js           # Nodemailer helpers
│   │   └── response.js            # Uniform API response helpers
│   ├── .env                       # Environment variables (not committed)
│   ├── package.json
│   └── server.js                  # Express app entry point
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axiosInstance.js   # Axios with auth interceptors
│   │   ├── components/
│   │   │   ├── charts/
│   │   │   │   ├── MonthlyBarChart.jsx
│   │   │   │   └── SpendingPieChart.jsx
│   │   │   ├── Layout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # Global auth state
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Transactions.jsx
│   │   │   ├── Budget.jsx
│   │   │   ├── AIInsights.jsx
│   │   │   └── Profile.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css              # Tailwind + custom component classes
│   ├── vite.config.js
│   └── package.json
│
├── start.bat                      # One-click launcher (Windows)
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [MongoDB](https://www.mongodb.com/try/download/community) running locally on port `27017`
- A [Cloudinary](https://cloudinary.com/) account (free tier is fine) — for profile picture uploads
- A Gmail account with an [App Password](https://myaccount.google.com/apppasswords) — for email notifications

---

### 1. Clone the repository

```bash
git clone https://github.com/mrcode-31/smart-finance-tracker.git
cd smart-finance-tracker
```

---

### 2. Configure the backend environment

Create a `.env` file inside the `backend/` folder:

```bash
cd backend
cp .env.example .env   # or create it manually
```

Fill in your values:

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGO_URI=mongodb://localhost:27017/smart-finance-tracker

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Cloudinary (profile picture uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email (Gmail + App Password recommended)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password

# Frontend URL (for CORS and email links)
CLIENT_URL=http://localhost:5173
```

---

### 3. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

### 4. Start the application

#### Option A — One-click (Windows)
Double-click **`start.bat`** in the project root. It opens two terminal windows (backend + frontend) and launches your browser automatically.

#### Option B — Manual (two terminals)

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server running on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App running on http://localhost:5173
```

Then open **http://localhost:5173** in your browser.

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Create new account | Public |
| POST | `/api/auth/login` | Login & get token | Public |
| GET | `/api/auth/me` | Get current user | 🔒 Required |

### Transactions
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/transactions` | List (with filters, pagination, search) | 🔒 Required |
| POST | `/api/transactions` | Create transaction | 🔒 Required |
| PUT | `/api/transactions/:id` | Update transaction | 🔒 Required |
| DELETE | `/api/transactions/:id` | Delete transaction | 🔒 Required |
| DELETE | `/api/transactions` | Bulk delete | 🔒 Required |
| GET | `/api/transactions/summary` | Income/expense totals | 🔒 Required |
| GET | `/api/transactions/monthly` | Monthly breakdown | 🔒 Required |
| GET | `/api/transactions/categories` | Spending by category | 🔒 Required |

### Budgets
| Method | Endpoint | Description | Auth |
|-----
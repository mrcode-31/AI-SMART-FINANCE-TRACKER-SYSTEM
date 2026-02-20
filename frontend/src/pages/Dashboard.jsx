import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import axiosInstance from "../api/axiosInstance.js";
import MonthlyBarChart from "../components/charts/MonthlyBarChart.jsx";
import SpendingPieChart from "../components/charts/SpendingPieChart.jsx";

// ── Helpers ────────────────────────────────────────────────────────────────────
const fmt = (value, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value ?? 0);

const fmtDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// ── Sub-components ─────────────────────────────────────────────────────────────
const SummaryCard = ({ icon, label, value, sub, bg, color, trend }) => (
  <div className="summary-card">
    <div className="summary-card-icon" style={{ background: bg }}>
      {icon}
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <p
        style={{
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "#6b7280",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          margin: "0 0 0.25rem",
        }}
      >
        {label}
      </p>
      <p
        style={{
          fontSize: "1.375rem",
          fontWeight: 700,
          color: color || "#111827",
          margin: "0 0 0.25rem",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </p>
      {(sub || trend !== undefined) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.375rem",
          }}
        >
          {trend !== undefined && (
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: trend >= 0 ? "#10b981" : "#ef4444",
              }}
            >
              {trend >= 0 ? "↑" : "↓"} {Math.abs(trend).toFixed(1)}%
            </span>
          )}
          {sub && (
            <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
              {sub}
            </p>
          )}
        </div>
      )}
    </div>
  </div>
);

const SkeletonCard = () => (
  <div className="summary-card">
    <div
      className="skeleton"
      style={{
        width: "3rem",
        height: "3rem",
        borderRadius: "0.75rem",
        flexShrink: 0,
      }}
    />
    <div style={{ flex: 1 }}>
      <div
        className="skeleton"
        style={{ height: "0.75rem", width: "60%", marginBottom: "0.5rem" }}
      />
      <div
        className="skeleton"
        style={{ height: "1.5rem", width: "80%", marginBottom: "0.375rem" }}
      />
      <div className="skeleton" style={{ height: "0.625rem", width: "45%" }} />
    </div>
  </div>
);

const TransactionRow = ({ transaction, currency }) => {
  const isIncome = transaction.type === "income";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.875rem",
        padding: "0.875rem 1rem",
        borderBottom: "1px solid #f3f4f6",
        transition: "background 0.1s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#fafafa")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {/* Category icon */}
      <div
        style={{
          width: "2.375rem",
          height: "2.375rem",
          borderRadius: "0.625rem",
          background: isIncome ? "#d1fae5" : "#fee2e2",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1rem",
          flexShrink: 0,
        }}
      >
        {isIncome ? "💚" : "🔴"}
      </div>

      {/* Category + description */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: "0.875rem",
            fontWeight: 600,
            color: "#111827",
            margin: "0 0 0.125rem",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {transaction.category}
        </p>
        <p
          style={{
            fontSize: "0.75rem",
            color: "#9ca3af",
            margin: 0,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {transaction.description || fmtDate(transaction.date)}
        </p>
      </div>

      {/* Amount + date */}
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <p
          style={{
            fontSize: "0.9375rem",
            fontWeight: 700,
            color: isIncome ? "#10b981" : "#ef4444",
            margin: "0 0 0.125rem",
          }}
        >
          {isIncome ? "+" : "-"}
          {fmt(transaction.amount, currency)}
        </p>
        <p style={{ fontSize: "0.6875rem", color: "#9ca3af", margin: 0 }}>
          {fmtDate(transaction.date)}
        </p>
      </div>
    </div>
  );
};

const QuickActionBtn = ({ icon, label, to, color }) => (
  <Link
    to={to}
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "0.5rem",
      padding: "1rem",
      borderRadius: "0.75rem",
      background: "#f9fafb",
      border: "1px solid #e5e7eb",
      textDecoration: "none",
      transition: "all 0.15s",
      cursor: "pointer",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.background = color + "10";
      e.currentTarget.style.borderColor = color + "40";
      e.currentTarget.style.transform = "translateY(-2px)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.background = "#f9fafb";
      e.currentTarget.style.borderColor = "#e5e7eb";
      e.currentTarget.style.transform = "translateY(0)";
    }}
  >
    <span style={{ fontSize: "1.5rem" }}>{icon}</span>
    <span
      style={{
        fontSize: "0.75rem",
        fontWeight: 600,
        color: "#374151",
        textAlign: "center",
      }}
    >
      {label}
    </span>
  </Link>
);

// ── Main Dashboard Component ───────────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuth();
  const currency = user?.currency || "USD";

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await axiosInstance.get("/transactions/dashboard");
      if (data.success) {
        setStats(data.data);
      } else {
        setError("Failed to load dashboard data.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const now = new Date();
  const monthName = now.toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  const cm = stats?.currentMonth;
  const income = cm?.income ?? 0;
  const expense = cm?.expense ?? 0;
  const balance = cm?.balance ?? 0;
  const txCount = (cm?.incomeCount ?? 0) + (cm?.expenseCount ?? 0);

  // Greeting
  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // ── Error state ──────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "50vh",
          gap: "1rem",
          textAlign: "center",
        }}
      >
        <span style={{ fontSize: "3rem" }}>⚠️</span>
        <h2 style={{ fontSize: "1.125rem", color: "#111827" }}>
          Could not load dashboard
        </h2>
        <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>{error}</p>
        <button className="btn btn-primary" onClick={fetchDashboard}>
          Try again
        </button>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────────────────────────
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* ── Greeting banner ─────────────────────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
          borderRadius: "1rem",
          padding: "1.75rem 2rem",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p
            style={{
              fontSize: "0.8125rem",
              opacity: 0.75,
              margin: "0 0 0.25rem",
            }}
          >
            {greeting} 👋
          </p>
          <h2
            style={{
              fontSize: "1.5rem",
              fontWeight: 700,
              margin: "0 0 0.375rem",
            }}
          >
            {user?.name || "Welcome back"}
          </h2>
          <p style={{ fontSize: "0.875rem", opacity: 0.8, margin: 0 }}>
            Here's your financial summary for {monthName}
          </p>
        </div>
        <div
          style={{
            background: "rgba(255,255,255,0.12)",
            borderRadius: "0.75rem",
            padding: "1rem 1.5rem",
            textAlign: "center",
            minWidth: "160px",
            backdropFilter: "blur(10px)",
          }}
        >
          <p
            style={{
              fontSize: "0.75rem",
              opacity: 0.75,
              margin: "0 0 0.25rem",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Net Balance
          </p>
          {loading ? (
            <div
              className="skeleton"
              style={{
                height: "2rem",
                width: "120px",
                background: "rgba(255,255,255,0.2)",
              }}
            />
          ) : (
            <p
              style={{
                fontSize: "1.625rem",
                fontWeight: 800,
                margin: 0,
                color: balance >= 0 ? "#a7f3d0" : "#fca5a5",
              }}
            >
              {fmt(balance, currency)}
            </p>
          )}
          <p
            style={{
              fontSize: "0.6875rem",
              opacity: 0.65,
              margin: "0.25rem 0 0",
            }}
          >
            {txCount} transaction{txCount !== 1 ? "s" : ""} this month
          </p>
        </div>
      </div>

      {/* ── Summary cards ────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
        }}
      >
        {loading ? (
          [1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <SummaryCard
              icon="💵"
              label="Total Income"
              value={fmt(income, currency)}
              sub={`${cm?.incomeCount ?? 0} transactions`}
              bg="#d1fae5"
              color="#059669"
            />
            <SummaryCard
              icon="💸"
              label="Total Expenses"
              value={fmt(expense, currency)}
              sub={`${cm?.expenseCount ?? 0} transactions`}
              bg="#fee2e2"
              color="#dc2626"
            />
            <SummaryCard
              icon="💰"
              label="Net Savings"
              value={fmt(balance, currency)}
              sub={
                income > 0
                  ? `${(((income - expense) / income) * 100).toFixed(1)}% savings rate`
                  : "No income yet"
              }
              bg={balance >= 0 ? "#dbeafe" : "#fef3c7"}
              color={balance >= 0 ? "#1d4ed8" : "#b45309"}
            />
            <SummaryCard
              icon="📋"
              label="Transactions"
              value={txCount.toString()}
              sub={monthName}
              bg="#ede9fe"
              color="#5b21b6"
            />
          </>
        )}
      </div>

      {/* ── Charts row ───────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1.25rem",
        }}
      >
        {/* Monthly bar chart */}
        <div className="card" style={{ gridColumn: "span 1" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.25rem",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: "0.9375rem",
                  fontWeight: 700,
                  color: "#111827",
                  margin: "0 0 0.125rem",
                }}
              >
                Income vs Expenses
              </h3>
              <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                Last 6 months overview
              </p>
            </div>
            <Link
              to="/transactions"
              style={{
                fontSize: "0.75rem",
                color: "#4f46e5",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div
              className="skeleton"
              style={{ height: "280px", borderRadius: "0.5rem" }}
            />
          ) : (
            <MonthlyBarChart
              data={stats?.chartData || []}
              currency={currency}
              height={280}
            />
          )}
        </div>

        {/* Spending pie chart */}
        <div className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.25rem",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: "0.9375rem",
                  fontWeight: 700,
                  color: "#111827",
                  margin: "0 0 0.125rem",
                }}
              >
                Spending by Category
              </h3>
              <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                This month's breakdown
              </p>
            </div>
            <Link
              to="/budget"
              style={{
                fontSize: "0.75rem",
                color: "#4f46e5",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Manage budgets →
            </Link>
          </div>

          {loading ? (
            <div
              className="skeleton"
              style={{ height: "280px", borderRadius: "0.5rem" }}
            />
          ) : (
            <SpendingPieChart
              data={stats?.topCategories || []}
              currency={currency}
              height={240}
              innerRadius={55}
            />
          )}
        </div>
      </div>

      {/* ── Bottom row: Recent transactions + Quick actions ─────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1.25rem",
        }}
      >
        {/* Recent transactions */}
        <div
          className="card"
          style={{ padding: 0, overflow: "hidden", gridColumn: "span 1" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "1.25rem 1rem 1rem",
              borderBottom: "1px solid #f3f4f6",
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: "0.9375rem",
                  fontWeight: 700,
                  color: "#111827",
                  margin: "0 0 0.125rem",
                }}
              >
                Recent Transactions
              </h3>
              <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                Your latest activity
              </p>
            </div>
            <Link
              to="/transactions"
              style={{
                fontSize: "0.75rem",
                fontWeight: 500,
                color: "#4f46e5",
                textDecoration: "none",
                padding: "0.375rem 0.75rem",
                borderRadius: "0.375rem",
                background: "#ede9fe",
              }}
            >
              See all
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: "0.5rem 1rem" }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    gap: "0.875rem",
                    padding: "0.875rem 0",
                    borderBottom: "1px solid #f3f4f6",
                    alignItems: "center",
                  }}
                >
                  <div
                    className="skeleton"
                    style={{
                      width: "2.375rem",
                      height: "2.375rem",
                      borderRadius: "0.625rem",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div
                      className="skeleton"
                      style={{
                        height: "0.75rem",
                        width: "55%",
                        marginBottom: "0.375rem",
                      }}
                    />
                    <div
                      className="skeleton"
                      style={{ height: "0.625rem", width: "40%" }}
                    />
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div
                      className="skeleton"
                      style={{
                        height: "0.875rem",
                        width: "70px",
                        marginBottom: "0.375rem",
                      }}
                    />
                    <div
                      className="skeleton"
                      style={{ height: "0.625rem", width: "50px" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : stats?.recentTransactions?.length > 0 ? (
            <div>
              {stats.recentTransactions.map((tx) => (
                <TransactionRow
                  key={tx._id}
                  transaction={tx}
                  currency={currency}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">💸</div>
              <p className="empty-state-title">No transactions yet</p>
              <p className="empty-state-text">
                Start by adding your first transaction
              </p>
              <Link
                to="/transactions"
                className="btn btn-primary btn-sm"
                style={{ marginTop: "1rem" }}
              >
                + Add Transaction
              </Link>
            </div>
          )}
        </div>

        {/* Quick actions + AI teaser */}
        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}
        >
          {/* Quick actions */}
          <div className="card">
            <h3
              style={{
                fontSize: "0.9375rem",
                fontWeight: 700,
                color: "#111827",
                margin: "0 0 1rem",
              }}
            >
              Quick Actions
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0.75rem",
              }}
            >
              <QuickActionBtn
                icon="➕"
                label="Add Transaction"
                to="/transactions"
                color="#4f46e5"
              />
              <QuickActionBtn
                icon="🎯"
                label="Set Budget"
                to="/budget"
                color="#10b981"
              />
              <QuickActionBtn
                icon="🤖"
                label="AI Insights"
                to="/ai-insights"
                color="#8b5cf6"
              />
              <QuickActionBtn
                icon="👤"
                label="Profile"
                to="/profile"
                color="#f59e0b"
              />
            </div>
          </div>

          {/* AI teaser card */}
          <div
            style={{
              borderRadius: "0.875rem",
              background: "linear-gradient(135deg, #312e81 0%, #4c1d95 100%)",
              padding: "1.375rem",
              color: "#ffffff",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                marginBottom: "0.875rem",
              }}
            >
              <div
                style={{
                  width: "2.5rem",
                  height: "2.5rem",
                  borderRadius: "0.625rem",
                  background: "rgba(255,255,255,0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.25rem",
                  flexShrink: 0,
                }}
              >
                🤖
              </div>
              <div>
                <p
                  style={{
                    fontSize: "0.9375rem",
                    fontWeight: 700,
                    margin: "0 0 0.125rem",
                  }}
                >
                  AI Financial Insights
                </p>
                <p
                  style={{
                    fontSize: "0.75rem",
                    opacity: 0.7,
                    margin: 0,
                  }}
                >
                  Powered by machine learning
                </p>
              </div>
            </div>
            <p
              style={{
                fontSize: "0.8125rem",
                opacity: 0.8,
                lineHeight: 1.6,
                margin: "0 0 1rem",
              }}
            >
              Get personalised predictions, spending tips, and a financial
              health score based on your data.
            </p>
            <Link
              to="/ai-insights"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.375rem",
                padding: "0.5rem 1.125rem",
                borderRadius: "0.5rem",
                background: "rgba(255,255,255,0.18)",
                color: "#ffffff",
                fontSize: "0.8125rem",
                fontWeight: 600,
                textDecoration: "none",
                backdropFilter: "blur(4px)",
                border: "1px solid rgba(255,255,255,0.2)",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(255,255,255,0.28)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "rgba(255,255,255,0.18)")
              }
            >
              View Insights →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

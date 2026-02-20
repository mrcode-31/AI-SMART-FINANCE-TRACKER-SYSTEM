import { useState, useEffect, useCallback } from "react";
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

// ── Health Score Ring ──────────────────────────────────────────────────────────
const HealthScoreRing = ({ score = 0, label = "", size = 140 }) => {
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? "#10b981" :
    score >= 65 ? "#3b82f6" :
    score >= 45 ? "#f59e0b" : "#ef4444";

  const emoji =
    score >= 80 ? "🏆" :
    score >= 65 ? "👍" :
    score >= 45 ? "📊" : "⚠️";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.75rem",
      }}
    >
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={10}
          />
          {/* Progress */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1s ease" }}
          />
        </svg>
        {/* Centre label */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span style={{ fontSize: "1.75rem", lineHeight: 1 }}>{emoji}</span>
          <span
            style={{
              fontSize: "1.625rem",
              fontWeight: 800,
              color,
              lineHeight: 1.1,
            }}
          >
            {score}
          </span>
          <span style={{ fontSize: "0.625rem", color: "#9ca3af", fontWeight: 600 }}>
            / 100
          </span>
        </div>
      </div>
      <div style={{ textAlign: "center" }}>
        <p
          style={{
            fontSize: "1rem",
            fontWeight: 700,
            color,
            margin: "0 0 0.125rem",
          }}
        >
          {label}
        </p>
        <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
          Financial Health Score
        </p>
      </div>
    </div>
  );
};

// ── Prediction Card ────────────────────────────────────────────────────────────
const PredictionCard = ({ icon, label, value, sub, bg, color }) => (
  <div
    style={{
      background: "#ffffff",
      borderRadius: "0.875rem",
      padding: "1.375rem",
      border: "1px solid #e5e7eb",
      display: "flex",
      alignItems: "flex-start",
      gap: "1rem",
      boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
    }}
  >
    <div
      style={{
        width: "3rem",
        height: "3rem",
        borderRadius: "0.75rem",
        background: bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "1.375rem",
        flexShrink: 0,
      }}
    >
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
          fontSize: "1.5rem",
          fontWeight: 800,
          color: color || "#111827",
          margin: "0 0 0.25rem",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </p>
      {sub && (
        <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>{sub}</p>
      )}
    </div>
  </div>
);

// ── Insight Bubble ─────────────────────────────────────────────────────────────
const InsightBubble = ({ text, index }) => {
  const isWarning = text.startsWith("⚠️") || text.startsWith("🚨");
  const isSuccess = text.startsWith("✅") || text.startsWith("💰") || text.startsWith("🏆");

  const bg = isWarning
    ? "#fef3c7"
    : isSuccess
    ? "#ecfdf5"
    : "#eff6ff";

  const border = isWarning
    ? "#fde68a"
    : isSuccess
    ? "#a7f3d0"
    : "#bfdbfe";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "0.875rem",
        padding: "1rem 1.125rem",
        borderRadius: "0.75rem",
        background: bg,
        border: `1px solid ${border}`,
        animation: `fadeSlideIn 0.3s ease ${index * 0.07}s both`,
      }}
    >
      <p
        style={{
          fontSize: "0.875rem",
          color: "#1f2937",
          margin: 0,
          lineHeight: 1.65,
        }}
      >
        {text}
      </p>
    </div>
  );
};

// ── Category Breakdown Row ─────────────────────────────────────────────────────
const CategoryRow = ({ item, currency, maxAmount }) => {
  const pct = maxAmount > 0 ? (item.amount / maxAmount) * 100 : 0;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
      <p
        style={{
          fontSize: "0.8125rem",
          fontWeight: 600,
          color: "#374151",
          margin: 0,
          width: "140px",
          flexShrink: 0,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {item.category}
      </p>
      <div
        style={{
          flex: 1,
          height: "8px",
          background: "#f3f4f6",
          borderRadius: "9999px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: "linear-gradient(90deg, #4f46e5, #7c3aed)",
            borderRadius: "9999px",
            transition: "width 0.6s ease",
          }}
        />
      </div>
      <p
        style={{
          fontSize: "0.8125rem",
          fontWeight: 700,
          color: "#374151",
          margin: 0,
          width: "80px",
          textAlign: "right",
          flexShrink: 0,
        }}
      >
        {fmt(item.amount, currency)}
      </p>
      <p
        style={{
          fontSize: "0.75rem",
          color: "#9ca3af",
          margin: 0,
          width: "42px",
          textAlign: "right",
          flexShrink: 0,
        }}
      >
        {item.percentage?.toFixed(1)}%
      </p>
    </div>
  );
};

// ── Skeleton loader ────────────────────────────────────────────────────────────
const Skeleton = ({ height = "1rem", width = "100%", radius = "0.375rem" }) => (
  <div
    className="skeleton"
    style={{ height, width, borderRadius: radius }}
  />
);

// ── Main AIInsights Component ──────────────────────────────────────────────────
const AIInsights = () => {
  const { user } = useAuth();
  const currency = user?.currency || "USD";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [months, setMonths] = useState(6);
  const [activeTab, setActiveTab] = useState("overview");

  const fetchInsights = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const { data: res } = await axiosInstance.get(
        `/ai/insights?months=${months}`
      );
      if (res.success) {
        setData(res.data);
      } else {
        setError("Failed to generate insights.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load AI insights. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  const predictions = data?.predictions;
  const chartData = data?.chartData;
  const categoryBreakdown = data?.categoryBreakdown || [];
  const insights = data?.insights || [];
  const score = data?.financialHealthScore ?? 0;
  const scoreLabel = data?.financialHealthLabel ?? "";
  const topCategory = data?.topCategory;

  // Build recharts-friendly data for the bar chart
  const barChartData =
    chartData?.labels?.map((label, i) => ({
      label,
      income: chartData.income[i] ?? 0,
      expense: chartData.expense[i] ?? 0,
    })) || [];

  const TABS = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "predictions", label: "Predictions", icon: "🔮" },
    { id: "categories", label: "Categories", icon: "🥧" },
    { id: "tips", label: "Tips & Insights", icon: "💡" },
  ];

  // ── Error state ────────────────────────────────────────────────────────────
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
          Could not load AI insights
        </h2>
        <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>{error}</p>
        <button className="btn btn-primary" onClick={fetchInsights}>
          Try again
        </button>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* ── Hero banner ───────────────────────────────────────────── */}
      <div
        style={{
          background: "linear-gradient(135deg, #312e81 0%, #4c1d95 100%)",
          borderRadius: "1rem",
          padding: "1.75rem 2rem",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "0.5rem",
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
            <h2
              style={{
                fontSize: "1.375rem",
                fontWeight: 700,
                margin: 0,
              }}
            >
              AI Financial Insights
            </h2>
          </div>
          <p style={{ fontSize: "0.875rem", opacity: 0.75, margin: 0 }}>
            Machine-learning predictions and personalised tips based on your
            spending history
          </p>
        </div>

        {/* Months selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <p
            style={{
              fontSize: "0.8125rem",
              opacity: 0.8,
              margin: 0,
              whiteSpace: "nowrap",
            }}
          >
            Analysis window:
          </p>
          <select
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            style={{
              padding: "0.4rem 0.875rem",
              borderRadius: "0.5rem",
              border: "1px solid rgba(255,255,255,0.25)",
              background: "rgba(255,255,255,0.12)",
              color: "#ffffff",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
              outline: "none",
            }}
          >
            {[3, 6, 9, 12].map((m) => (
              <option key={m} value={m} style={{ background: "#312e81" }}>
                {m} months
              </option>
            ))}
          </select>
          <button
            onClick={fetchInsights}
            disabled={loading}
            style={{
              padding: "0.4rem 1rem",
              borderRadius: "0.5rem",
              background: "rgba(255,255,255,0.18)",
              border: "1px solid rgba(255,255,255,0.25)",
              color: "#ffffff",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.375rem",
              transition: "background 0.15s",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "rgba(255,255,255,0.28)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "rgba(255,255,255,0.18)")
            }
          >
            {loading ? (
              <>
                <span
                  style={{
                    display: "inline-block",
                    width: "14px",
                    height: "14px",
                    border: "2px solid rgba(255,255,255,0.35)",
                    borderTopColor: "#fff",
                    borderRadius: "50%",
                    animation: "spin 0.7s linear infinite",
                  }}
                />
                Analysing…
              </>
            ) : (
              "↻ Refresh"
            )}
          </button>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>

      {/* ── Tab navigation ────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          gap: "0.375rem",
          background: "#f3f4f6",
          padding: "0.25rem",
          borderRadius: "0.75rem",
          overflowX: "auto",
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: "1 0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              padding: "0.625rem 1.125rem",
              borderRadius: "0.5rem",
              border: "none",
              background:
                activeTab === tab.id ? "#ffffff" : "transparent",
              color: activeTab === tab.id ? "#4f46e5" : "#6b7280",
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: "0.875rem",
              cursor: "pointer",
              boxShadow:
                activeTab === tab.id
                  ? "0 1px 3px rgba(0,0,0,0.1)"
                  : "none",
              transition: "all 0.15s",
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ fontSize: "1rem" }}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════
           TAB: OVERVIEW
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Health score + quick stats */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "auto 1fr",
              gap: "1.5rem",
              alignItems: "start",
            }}
          >
            {/* Score ring */}
            <div
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "2rem 1.75rem",
                minWidth: "220px",
              }}
            >
              {loading ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                  <Skeleton height="140px" width="140px" radius="50%" />
                  <Skeleton height="1rem" width="80px" />
                  <Skeleton height="0.75rem" width="120px" />
                </div>
              ) : (
                <HealthScoreRing score={score} label={scoreLabel} size={160} />
              )}
            </div>

            {/* Top-category + advice */}
            <div
              className="card"
              style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}
            >
              {loading ? (
                <>
                  <Skeleton height="1.125rem" width="60%" />
                  <Skeleton height="3rem" width="100%" />
                  <Skeleton height="0.875rem" width="80%" />
                  <Skeleton height="0.875rem" width="70%" />
                </>
              ) : (
                <>
                  <div>
                    <p
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: "#6b7280",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        margin: "0 0 0.625rem",
                      }}
                    >
                      Score Breakdown
                    </p>
                    <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                      {[
                        { range: "80–100", label: "Excellent", color: "#10b981", bg: "#ecfdf5" },
                        { range: "65–79", label: "Good",      color: "#3b82f6", bg: "#eff6ff" },
                        { range: "45–64", label: "Fair",      color: "#f59e0b", bg: "#fffbeb" },
                        { range: "0–44",  label: "Needs Attention", color: "#ef4444", bg: "#fef2f2" },
                      ].map((s) => (
                        <div
                          key={s.label}
                          style={{
                            padding: "0.375rem 0.875rem",
                            borderRadius: "9999px",
                            background: s.bg,
                            color: s.color,
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            border: `1px solid ${s.color}30`,
                          }}
                        >
                          {s.label}: {s.range}
                        </div>
                      ))}
                    </div>
                  </div>

                  {topCategory && (
                    <div
                      style={{
                        padding: "1rem",
                        borderRadius: "0.625rem",
                        background: "#fef3c7",
                        border: "1px solid #fde68a",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.875rem",
                      }}
                    >
                      <span style={{ fontSize: "1.5rem", flexShrink: 0 }}>🏷️</span>
                      <div>
                        <p style={{ fontSize: "0.875rem", fontWeight: 700, color: "#92400e", margin: "0 0 0.25rem" }}>
                          Top Spending: {topCategory.category}
                        </p>
                        <p style={{ fontSize: "0.8125rem", color: "#b45309", margin: 0 }}>
                          {fmt(topCategory.amount, currency)} — {topCategory.percentage?.toFixed(1)}% of total expenses in the last {months} months
                        </p>
                      </div>
                    </div>
                  )}

                  {insights.length > 0 && (
                    <div
                      style={{
                        padding: "1rem",
                        borderRadius: "0.625rem",
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                      }}
                    >
                      <p
                        style={{
                          fontSize: "0.8125rem",
                          color: "#166534",
                          margin: 0,
                          lineHeight: 1.6,
                        }}
                      >
                        {insights[0]}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Monthly bar chart */}
          <div className="card">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "1.25rem",
                flexWrap: "wrap",
                gap: "0.5rem",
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
                  Last {months} months trend
                </p>
              </div>
            </div>
            {loading ? (
              <Skeleton height="300px" radius="0.5rem" />
            ) : (
              <MonthlyBarChart
                data={barChartData}
                currency={currency}
                height={300}
              />
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
           TAB: PREDICTIONS
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === "predictions" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Prediction cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "1rem",
            }}
          >
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="card" style={{ display: "flex", gap: "1rem" }}>
                  <Skeleton height="3rem" width="3rem" radius="0.75rem" />
                  <div style={{ flex: 1 }}>
                    <Skeleton height="0.75rem" width="60%" />
                    <div style={{ marginTop: "0.5rem" }}>
                      <Skeleton height="1.5rem" width="80%" />
                    </div>
                    <div style={{ marginTop: "0.375rem" }}>
                      <Skeleton height="0.625rem" width="50%" />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <>
                <PredictionCard
                  icon="📈"
                  label="Predicted Income"
                  value={fmt(predictions?.nextMonthIncome ?? 0, currency)}
                  sub="Next month forecast"
                  bg="#d1fae5"
                  color="#059669"
                />
                <PredictionCard
                  icon="📉"
                  label="Predicted Expenses"
                  value={fmt(predictions?.nextMonthExpense ?? 0, currency)}
                  sub="Next month forecast"
                  bg="#fee2e2"
                  color="#dc2626"
                />
                <PredictionCard
                  icon="💰"
                  label="Predicted Balance"
                  value={fmt(predictions?.nextMonthBalance ?? 0, currency)}
                  sub={
                    (predictions?.nextMonthBalance ?? 0) >= 0
                      ? "Expected surplus"
                      : "Expected deficit"
                  }
                  bg={
                    (predictions?.nextMonthBalance ?? 0) >= 0
                      ? "#dbeafe"
                      : "#fef3c7"
                  }
                  color={
                    (predictions?.nextMonthBalance ?? 0) >= 0
                      ? "#1d4ed8"
                      : "#b45309"
                  }
                />
              </>
            )}
          </div>

          {/* Prediction explainer */}
          <div
            style={{
              background: "#ede9fe",
              borderRadius: "0.875rem",
              padding: "1.375rem",
              display: "flex",
              alignItems: "flex-start",
              gap: "1rem",
              border: "1px solid #c4b5fd",
            }}
          >
            <span style={{ fontSize: "1.5rem", flexShrink: 0 }}>🔮</span>
            <div>
              <p
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  color: "#4c1d95",
                  margin: "0 0 0.375rem",
                }}
              >
                How predictions work
              </p>
              <p style={{ fontSize: "0.8125rem", color: "#5b21b6", margin: 0, lineHeight: 1.65 }}>
                Predictions are generated using{" "}
                <strong>Simple Linear Regression</strong> on your last{" "}
                {months} months of transaction data. The model analyses trends in
                your income and expense patterns to forecast next month's
                figures. Accuracy improves with more historical data.
              </p>
            </div>
          </div>

          {/* Line chart (balance trend + prediction) */}
          <div className="card">
            <div style={{ marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: "0 0 0.125rem" }}>
                Income & Expense Trend
              </h3>
              <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                Historical data used for prediction
              </p>
            </div>
            {loading ? (
              <Skeleton height="300px" radius="0.5rem" />
            ) : (
              <MonthlyBarChart
                data={barChartData}
                currency={currency}
                height={300}
                showLegend={true}
              />
            )}
          </div>

          {/* Balance trend mini cards */}
          {!loading && chartData?.balance && (
            <div className="card">
              <h3
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  color: "#374151",
                  margin: "0 0 1rem",
                }}
              >
                Monthly Net Balance History
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                  gap: "0.75rem",
                }}
              >
                {chartData.labels.map((label, i) => {
                  const bal = chartData.balance[i] ?? 0;
                  return (
                    <div
                      key={label}
                      style={{
                        padding: "0.75rem",
                        borderRadius: "0.625rem",
                        background: bal >= 0 ? "#f0fdf4" : "#fef2f2",
                        border: `1px solid ${bal >= 0 ? "#bbf7d0" : "#fecaca"}`,
                        textAlign: "center",
                      }}
                    >
                      <p style={{ fontSize: "0.7rem", fontWeight: 600, color: "#6b7280", margin: "0 0 0.25rem", textTransform: "uppercase" }}>
                        {label}
                      </p>
                      <p
                        style={{
                          fontSize: "0.875rem",
                          fontWeight: 800,
                          color: bal >= 0 ? "#059669" : "#dc2626",
                          margin: 0,
                        }}
                      >
                        {bal >= 0 ? "+" : ""}
                        {fmt(bal, currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
           TAB: CATEGORIES
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === "categories" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Charts row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "1.25rem",
            }}
          >
            {/* Pie chart */}
            <div className="card">
              <div style={{ marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: "0 0 0.125rem" }}>
                  Spending Distribution
                </h3>
                <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                  Last {months} months
                </p>
              </div>
              {loading ? (
                <Skeleton height="280px" radius="50%" />
              ) : (
                <SpendingPieChart
                  data={categoryBreakdown}
                  currency={currency}
                  height={280}
                  innerRadius={60}
                />
              )}
            </div>

            {/* Category list */}
            <div className="card">
              <div style={{ marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: "0 0 0.125rem" }}>
                  Category Breakdown
                </h3>
                <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                  Ranked by spending
                </p>
              </div>

              {loading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
                      <Skeleton height="0.75rem" width="120px" />
                      <div style={{ flex: 1 }}>
                        <Skeleton height="8px" radius="9999px" />
                      </div>
                      <Skeleton height="0.75rem" width="70px" />
                    </div>
                  ))}
                </div>
              ) : categoryBreakdown.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🥧</div>
                  <p className="empty-state-title">No expense data yet</p>
                  <p className="empty-state-text">
                    Add expense transactions to see your spending breakdown.
                  </p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                  {categoryBreakdown.map((item) => (
                    <CategoryRow
                      key={item.category}
                      item={item}
                      currency={currency}
                      maxAmount={categoryBreakdown[0]?.amount ?? 1}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Category stats summary */}
          {!loading && categoryBreakdown.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "1rem",
              }}
            >
              <div
                className="card"
                style={{
                  background: "linear-gradient(135deg, #fef3c7, #fffbeb)",
                  border: "1px solid #fde68a",
                }}
              >
                <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "#92400e", margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Top Category
                </p>
                <p style={{ fontSize: "1.125rem", fontWeight: 800, color: "#78350f", margin: "0 0 0.25rem" }}>
                  {categoryBreakdown[0]?.category}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "#b45309", margin: 0 }}>
                  {fmt(categoryBreakdown[0]?.amount, currency)} ({categoryBreakdown[0]?.percentage?.toFixed(1)}%)
                </p>
              </div>

              <div
                className="card"
                style={{
                  background: "linear-gradient(135deg, #ecfdf5, #f0fdf4)",
                  border: "1px solid #a7f3d0",
                }}
              >
                <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "#065f46", margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Lowest Category
                </p>
                <p style={{ fontSize: "1.125rem", fontWeight: 800, color: "#064e3b", margin: "0 0 0.25rem" }}>
                  {categoryBreakdown[categoryBreakdown.length - 1]?.category}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "#059669", margin: 0 }}>
                  {fmt(categoryBreakdown[categoryBreakdown.length - 1]?.amount, currency)}
                </p>
              </div>

              <div
                className="card"
                style={{
                  background: "linear-gradient(135deg, #eff6ff, #dbeafe)",
                  border: "1px solid #bfdbfe",
                }}
              >
                <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "#1e40af", margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Categories Tracked
                </p>
                <p style={{ fontSize: "1.75rem", fontWeight: 800, color: "#1e3a8a", margin: "0 0 0.25rem" }}>
                  {categoryBreakdown.length}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "#2563eb", margin: 0 }}>
                  In last {months} months
                </p>
              </div>

              <div
                className="card"
                style={{
                  background: "linear-gradient(135deg, #fdf4ff, #fae8ff)",
                  border: "1px solid #e9d5ff",
                }}
              >
                <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6b21a8", margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Total Expenses
                </p>
                <p style={{ fontSize: "1.125rem", fontWeight: 800, color: "#581c87", margin: "0 0 0.25rem" }}>
                  {fmt(
                    categoryBreakdown.reduce((s, c) => s + (c.amount ?? 0), 0),
                    currency
                  )}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "#7e22ce", margin: 0 }}>
                  Last {months} months
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
           TAB: TIPS & INSIGHTS
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === "tips" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Health score summary */}
          <div
            className="card"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1.5rem",
              flexWrap: "wrap",
            }}
          >
            {loading ? (
              <>
                <Skeleton height="140px" width="140px" radius="50%" />
                <div style={{ flex: 1 }}>
                  <Skeleton height="1.125rem" width="50%" />
                  <div style={{ marginTop: "0.75rem" }}>
                    <Skeleton height="0.875rem" width="90%" />
                  </div>
                  <div style={{ marginTop: "0.5rem" }}>
                    <Skeleton height="0.875rem" width="75%" />
                  </div>
                </div>
              </>
            ) : (
              <>
                <HealthScoreRing score={score} label={scoreLabel} size={140} />
                <div style={{ flex: 1, minWidth: "200px" }}>
                  <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#111827", margin: "0 0 0.75rem" }}>
                    What your score means
                  </h3>
                  <p style={{ fontSize: "0.875rem", color: "#374151", lineHeight: 1.65, margin: 0 }}>
                    {score >= 80
                      ? "Your finances are in excellent shape! You're saving a healthy portion of your income, your expenses are well under control, and you're on track for long-term financial stability."
                      : score >= 65
                      ? "You're managing your finances well. There's still room to grow your savings rate and reduce discretionary spending, but overall you're in a solid position."
                      : score >= 45
                      ? "Your finances are fair. You're covering your expenses but the savings rate is lower than ideal. Consider creating a stricter budget for discretionary categories."
                      : "Your finances need attention. Expenses are outpacing or approaching income levels. It's important to review your spending habits and cut back on non-essential categories immediately."}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Insights list */}
          <div className="card">
            <div style={{ marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: "0 0 0.25rem" }}>
                Personalised Insights
              </h3>
              <p style={{ fontSize: "0.8125rem", color: "#9ca3af", margin: 0 }}>
                Based on your last {months} months of activity
              </p>
            </div>

            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} height="3.5rem" radius="0.75rem" />
                ))}
              </div>
            ) : insights.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">💡</div>
                <p className="empty-state-title">Not enough data yet</p>
                <p className="empty-state-text">
                  Add more transactions to unlock personalised insights and
                  recommendations.
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {insights.map((text, i) => (
                  <InsightBubble key={i} text={text} index={i} />
                ))}
              </div>
            )}
          </div>

          {/* General tips */}
          <div className="card">
            <h3
              style={{
                fontSize: "0.9375rem",
                fontWeight: 700,
                color: "#111827",
                margin: "0 0 1.125rem",
              }}
            >
              💡 General Financial Tips
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                gap: "0.875rem",
              }}
            >
              {[
                {
                  icon: "🎯",
                  title: "50/30/20 Rule",
                  tip: "Allocate 50% of income to needs, 30% to wants, and 20% to savings and debt repayment.",
                  color: "#4f46e5",
                  bg: "#ede9fe",
                },
                {
                  icon: "🏦",
                  title: "Emergency Fund",
                  tip: "Keep 3–6 months of living expenses in a liquid savings account for unexpected events.",
                  color: "#10b981",
                  bg: "#d1fae5",
                },
                {
                  icon: "💳",
                  title: "Avoid Credit Debt",
                  tip: "Pay off your full credit card balance every month to avoid high-interest charges.",
                  color: "#ef4444",
                  bg: "#fee2e2",
                },
                {
                  icon: "📈",
                  title: "Invest Early",
                  tip: "Start investing as early as possible. Even small amounts benefit from compound growth over time.",
                  color: "#3b82f6",
                  bg: "#dbeafe",
                },
                {
                  icon: "✂️",
                  title: "Cut Subscriptions",
                  tip: "Regularly audit recurring subscriptions. Cancel any service you haven't used in the past 30 days.",
                  color: "#f59e0b",
                  bg: "#fef3c7",
                },
                {
                  icon: "📊",
                  title: "Review Monthly",
                  tip: "Schedule a monthly finance review to compare actual spending vs. your budget goals.",
                  color: "#8b5cf6",
                  bg: "#ede9fe",
                },
              ].map((tip) => (
                <div
                  key={tip.title}
                  style={{
                    padding: "1rem",
                    borderRadius: "0.75rem",
                    background: tip.bg,
                    border: `1px solid ${tip.color}25`,
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span style={{ fontSize: "1.125rem" }}>{tip.icon}</span>
                    <p style={{ fontSize: "0.875rem", fontWeight: 700, color: tip.color, margin: 0 }}>
                      {tip.title}
                    </p>
                  </div>
                  <p style={{ fontSize: "0.8125rem", color: "#374151", margin: 0, lineHeight: 1.6 }}>
                    {tip.tip}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInsights;

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const CustomTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload || !payload.length) return null;

  const income = payload.find((p) => p.dataKey === "income");
  const expense = payload.find((p) => p.dataKey === "expense");
  const balance = (income?.value || 0) - (expense?.value || 0);

  const fmt = (v) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(v);

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "0.625rem",
        padding: "0.75rem 1rem",
        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
        minWidth: "160px",
      }}
    >
      <p
        style={{
          fontSize: "0.75rem",
          fontWeight: 700,
          color: "#6b7280",
          margin: "0 0 0.5rem",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </p>

      {income && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "0.25rem",
          }}
        >
          <span
            style={{ fontSize: "0.8125rem", color: "#10b981", fontWeight: 500 }}
          >
            ↑ Income
          </span>
          <span
            style={{ fontSize: "0.8125rem", color: "#10b981", fontWeight: 600 }}
          >
            {fmt(income.value)}
          </span>
        </div>
      )}

      {expense && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "0.25rem",
          }}
        >
          <span
            style={{ fontSize: "0.8125rem", color: "#ef4444", fontWeight: 500 }}
          >
            ↓ Expense
          </span>
          <span
            style={{ fontSize: "0.8125rem", color: "#ef4444", fontWeight: 600 }}
          >
            {fmt(expense.value)}
          </span>
        </div>
      )}

      <div
        style={{
          height: "1px",
          background: "#f3f4f6",
          margin: "0.5rem 0",
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "1rem",
        }}
      >
        <span
          style={{ fontSize: "0.8125rem", color: "#6b7280", fontWeight: 500 }}
        >
          Balance
        </span>
        <span
          style={{
            fontSize: "0.8125rem",
            fontWeight: 700,
            color: balance >= 0 ? "#10b981" : "#ef4444",
          }}
        >
          {balance >= 0 ? "+" : ""}
          {fmt(balance)}
        </span>
      </div>
    </div>
  );
};

const CustomLegend = ({ payload }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "center",
      gap: "1.5rem",
      paddingTop: "0.5rem",
    }}
  >
    {payload?.map((entry) => (
      <div
        key={entry.value}
        style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}
      >
        <div
          style={{
            width: "10px",
            height: "10px",
            borderRadius: "2px",
            background: entry.color,
          }}
        />
        <span
          style={{
            fontSize: "0.8125rem",
            color: "#6b7280",
            fontWeight: 500,
            textTransform: "capitalize",
          }}
        >
          {entry.value}
        </span>
      </div>
    ))}
  </div>
);

const MonthlyBarChart = ({
  data = [],
  currency = "USD",
  height = 300,
  showLegend = true,
}) => {
  if (!data || data.length === 0) {
    return (
      <div
        style={{
          height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#9ca3af",
          gap: "0.5rem",
        }}
      >
        <span style={{ fontSize: "2rem" }}>📊</span>
        <p style={{ fontSize: "0.875rem", margin: 0 }}>No data available yet</p>
        <p style={{ fontSize: "0.75rem", margin: 0, color: "#d1d5db" }}>
          Add transactions to see your chart
        </p>
      </div>
    );
  }

  const fmt = (v) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      notation: "compact",
      compactDisplay: "short",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(v);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
        barSize={20}
        barGap={4}
      >
        <defs>
          <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
            <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
          </linearGradient>
          <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f87171" stopOpacity={1} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity={0.85} />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#f3f4f6"
          vertical={false}
        />

        <XAxis
          dataKey="label"
          tick={{ fontSize: 12, fill: "#9ca3af", fontWeight: 500 }}
          axisLine={false}
          tickLine={false}
          dy={6}
        />

        <YAxis
          tick={{ fontSize: 11, fill: "#9ca3af" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={fmt}
          width={56}
        />

        <Tooltip
          content={<CustomTooltip currency={currency} />}
          cursor={{ fill: "rgba(243,244,246,0.6)", radius: 4 }}
        />

        {showLegend && <Legend content={<CustomLegend />} />}

        <Bar
          dataKey="income"
          name="Income"
          fill="url(#incomeGradient)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="expense"
          name="Expense"
          fill="url(#expenseGradient)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default MonthlyBarChart;

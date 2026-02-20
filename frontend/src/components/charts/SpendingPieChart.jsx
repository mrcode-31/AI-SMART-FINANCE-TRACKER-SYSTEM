import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = [
  "#4f46e5",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#f97316",
  "#84cc16",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
  "#a3e635",
  "#fb923c",
  "#e879f9",
  "#34d399",
];

const CustomTooltip = ({ active, payload, currency }) => {
  if (!active || !payload || !payload.length) return null;

  const item = payload[0];
  const fmt = (v) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "0.375rem",
        }}
      >
        <div
          style={{
            width: "10px",
            height: "10px",
            borderRadius: "50%",
            background: item.payload.fill,
            flexShrink: 0,
          }}
        />
        <p
          style={{
            fontSize: "0.8125rem",
            fontWeight: 700,
            color: "#111827",
            margin: 0,
          }}
        >
          {item.name}
        </p>
      </div>
      <p
        style={{
          fontSize: "0.875rem",
          fontWeight: 600,
          color: "#374151",
          margin: "0 0 0.25rem",
        }}
      >
        {fmt(item.value)}
      </p>
      <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
        {item.payload.percentage?.toFixed(1)}% of total
      </p>
    </div>
  );
};

const CustomLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percentage,
}) => {
  if (percentage < 5) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#ffffff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight={700}
    >
      {`${percentage.toFixed(0)}%`}
    </text>
  );
};

const CustomLegend = ({ payload }) => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "0.375rem 1rem",
      paddingTop: "0.75rem",
      maxHeight: "140px",
      overflowY: "auto",
    }}
  >
    {payload?.map((entry) => (
      <div
        key={entry.value}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.375rem",
          minWidth: 0,
        }}
      >
        <div
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: entry.color,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: "0.75rem",
            color: "#374151",
            fontWeight: 500,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {entry.value}
        </span>
      </div>
    ))}
  </div>
);

const SpendingPieChart = ({
  data = [],
  currency = "USD",
  height = 300,
  innerRadius = 60,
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
        <span style={{ fontSize: "2rem" }}>🥧</span>
        <p style={{ fontSize: "0.875rem", margin: 0 }}>No spending data yet</p>
        <p style={{ fontSize: "0.75rem", margin: 0, color: "#d1d5db" }}>
          Add expense transactions to see the breakdown
        </p>
      </div>
    );
  }

  // Normalise data — ensure each entry has a percentage field
  const total = data.reduce((sum, d) => sum + (d.amount || d.total || 0), 0);
  const chartData = data.map((d, i) => {
    const value = d.amount ?? d.total ?? 0;
    return {
      name: d.category ?? d._id ?? `Item ${i + 1}`,
      value: parseFloat(value.toFixed(2)),
      percentage: total > 0 ? (value / total) * 100 : 0,
      fill: COLORS[i % COLORS.length],
    };
  });

  const fmt = (v) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(v);

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={innerRadius + 70}
            paddingAngle={2}
            dataKey="value"
            labelLine={false}
            label={<CustomLabel />}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.fill}
                stroke="transparent"
              />
            ))}
          </Pie>

          <Tooltip content={<CustomTooltip currency={currency} />} />

          {showLegend && <Legend content={<CustomLegend />} />}
        </PieChart>
      </ResponsiveContainer>

      {/* Centre label for donut charts */}
      {innerRadius > 0 && (
        <div
          style={{
            textAlign: "center",
            marginTop: "-0.5rem",
          }}
        >
          <p
            style={{
              fontSize: "0.75rem",
              color: "#9ca3af",
              margin: "0 0 0.125rem",
            }}
          >
            Total Spent
          </p>
          <p
            style={{
              fontSize: "1.125rem",
              fontWeight: 700,
              color: "#111827",
              margin: 0,
            }}
          >
            {fmt(total)}
          </p>
        </div>
      )}
    </div>
  );
};

export default SpendingPieChart;

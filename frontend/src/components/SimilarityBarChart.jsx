import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Bar chart: similarity % per user label (short names).
 */
export default function SimilarityBarChart({ data }) {
  if (!data?.length) return null;

  const chartData = data.map((d) => ({
    name:
      (d.displayName || d.email || "?").length > 12
        ? `${(d.displayName || d.email).slice(0, 10)}…`
        : d.displayName || d.email,
    full: d.displayName || d.email,
    similarity: Math.round(Number(d.similarityPercent) * 10) / 10,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "#64748b", fontSize: 11 }}
            label={{ value: "%", position: "insideLeft", fill: "#94a3b8" }}
          />
          <Tooltip
            contentStyle={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              boxShadow: "0 4px 24px rgba(15,23,42,0.08)",
            }}
            labelStyle={{ color: "#0f172a", fontWeight: 600 }}
            labelFormatter={(_, p) => p?.[0]?.payload?.full}
            formatter={(v) => [`${v}%`, "Similarity"]}
          />
          <Bar dataKey="similarity" fill="#4F46E5" radius={[6, 6, 0, 0]} name="Similarity %" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

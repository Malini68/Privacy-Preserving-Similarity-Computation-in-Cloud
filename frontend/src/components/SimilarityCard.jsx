import { Brain } from "lucide-react";
import { statusLabelFromTier, tierTextClass } from "../utils/similarity.js";

/**
 * Animated similarity result with progress bar and tier styling.
 */
export default function SimilarityCard({ similarityPercent, tier, showSsed, ssed }) {
  const pct = similarityPercent != null ? Math.min(100, Math.max(0, Number(similarityPercent))) : 0;
  const label = tier ? statusLabelFromTier(tier) : "—";

  const barColor =
    tier === "high"
      ? "bg-emerald-500"
      : tier === "moderate"
        ? "bg-amber-400"
        : "bg-red-500";

  const emoji =
    tier === "high" ? "🟢" : tier === "moderate" ? "🟡" : tier === "low" ? "🔴" : "";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
      <div className="flex items-center gap-2 text-slate-900">
        <Brain className="h-6 w-6 text-primary-600" aria-hidden />
        <h3 className="font-display text-xl font-bold">Similarity Result</h3>
      </div>

      <p className="mt-4 text-4xl font-bold tracking-tight text-slate-900">
        Similarity:{" "}
        <span className={tier ? tierTextClass(tier) : "text-slate-700"}>
          {similarityPercent != null ? `${pct.toFixed(1)}%` : "—"}
        </span>
      </p>

      <div className="mt-4 h-4 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`animate-progress h-full rounded-full ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Status</p>
        <p className={`mt-1 text-lg font-semibold ${tier ? tierTextClass(tier) : "text-slate-600"}`}>
          {emoji} {label}
        </p>
      </div>

      {showSsed && ssed != null && (
        <p className="mt-4 font-mono text-xs text-slate-400">SSED (decrypted aggregate): {ssed}</p>
      )}
    </div>
  );
}

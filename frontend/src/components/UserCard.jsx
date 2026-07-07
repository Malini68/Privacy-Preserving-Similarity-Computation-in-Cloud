import { User, Mail, Lock, ShieldCheck, ShieldAlert } from "lucide-react";

/**
 * Privacy-safe user card: no interests, no vectors.
 */
export default function UserCard({ user, selected, onSelect, onCompare, compareDisabled, compareLoading }) {
  const name = user.displayName?.trim() || user.email || "User";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(user.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.(user.id);
        }
      }}
      className={`group rounded-2xl border bg-white p-5 shadow-card transition-all duration-200 hover:shadow-card-hover ${
        selected
          ? "border-primary-600 ring-2 ring-primary-500/25"
          : "border-slate-200/80 hover:border-primary-300"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-slate-900">
            <User className="h-5 w-5 shrink-0 text-primary-600" aria-hidden />
            <span className="truncate font-display text-lg font-semibold">{name}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            <Mail className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{user.email}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {user.hasProfile ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Profile Ready
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200/80">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                No Profile
              </span>
            )}
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
            <Lock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span>Interests: Hidden</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCompare?.(user.id);
            }}
            disabled={compareDisabled || !user.hasProfile}
            className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {compareLoading ? "…" : "Compare"}
          </button>
        </div>
      </div>
    </div>
  );
}

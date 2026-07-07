import { User, Check, X } from "lucide-react";

export default function RequestCard({ request, onAccept, onReject, busy }) {
  const name = request.fromUser?.displayName || request.fromUser?.email || "User";

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition hover:shadow-card-hover">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
            <User className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-slate-900">{name}</p>
            <p className="text-sm text-slate-500">{request.fromUser?.email}</p>
            <p className="mt-2 text-sm text-slate-600">wants to connect with you</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => onAccept?.(request.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            Accept
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onReject?.(request.id)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}

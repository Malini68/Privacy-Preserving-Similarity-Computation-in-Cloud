import { useEffect, useState } from "react";
import { Link2, User } from "lucide-react";
import { api } from "../api.js";
import Spinner from "../components/Spinner.jsx";

export default function ConnectionsPage() {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getConnections()
      .then((d) => setConnections(d.connections || []))
      .catch(() => setConnections([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="!h-8 !w-8 !border-primary-200 !border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          <span className="mr-2" aria-hidden>
            🔗
          </span>
          My Connections
        </h1>
        <p className="mt-1 text-slate-600">People you are connected with</p>
      </div>

      {connections.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center shadow-sm">
          <Link2 className="h-12 w-12 text-slate-300" />
          <p className="mt-4 font-medium text-slate-600">No connections yet</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Accept incoming requests from the Requests page to build your network.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {connections.map((c) => (
            <li
              key={c.connectionId}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition hover:shadow-card-hover"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                  <User className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display font-semibold text-slate-900">
                    {c.user?.displayName || c.user?.email || "User"}
                  </p>
                  <p className="truncate text-sm text-slate-500">{c.user?.email}</p>
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200/80">
                    Connected ✅
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

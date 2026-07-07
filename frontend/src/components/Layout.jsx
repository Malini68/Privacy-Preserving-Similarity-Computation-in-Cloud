import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { LayoutDashboard, Inbox, Users, LogOut, Link2 } from "lucide-react";
import { useAuth } from "../AuthContext.jsx";
import { api } from "../api.js";
import { UserCircle } from "lucide-react";

const navItem =
  "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-150";

export default function Layout() {
  const { user, logout } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    api
      .getPendingRequestCount()
      .then((d) => setPendingCount(d.count ?? 0))
      .catch(() => setPendingCount(0));
  }, []);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <NavLink to="/" className="font-display text-xl font-bold tracking-tight text-primary-600">
            SecureMatch <span aria-hidden>🔐</span>
          </NavLink>

          <nav className="flex flex-wrap items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `${navItem} ${isActive ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </NavLink>
            <NavLink
              to="/users"
              className={({ isActive }) =>
                `${navItem} ${isActive ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }
            >
              <Users className="h-4 w-4" />
              Discover
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `${navItem} ${isActive ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }
            >
              <UserCircle className="h-4 w-4" />
              Profile
            </NavLink>
            <NavLink
              to="/requests"
              className={({ isActive }) =>
                `relative ${navItem} ${isActive ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }
            >
              <Inbox className="h-4 w-4" />
              Requests
              {pendingCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {pendingCount > 9 ? "9+" : pendingCount}
                </span>
              )}
            </NavLink>
            <NavLink
              to="/connections"
              className={({ isActive }) =>
                `${navItem} ${isActive ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }
            >
              <Link2 className="h-4 w-4" />
              Connections
            </NavLink>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[12rem] truncate text-sm text-slate-500 sm:inline">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8">
        <main className="min-h-[60vh]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

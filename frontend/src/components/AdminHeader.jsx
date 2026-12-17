import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ThemeSwitcher } from './ThemeSwitcher';

export function AdminHeader({ connected, lastUpdated, incomingCount = 0 }) {
  const { user, logout } = useAuth();

  const navClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
      isActive
        ? 'bg-slate-900 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold tracking-wider text-white shadow-sm">
            DC
          </span>
          <div>
            <h1 className="text-sm font-bold text-slate-900 sm:text-base">
              Ops Admin Console
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  connected ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{user?.email}</span>
              <span>·</span>
              <span>{connected ? 'Live Socket.IO' : 'Syncing...'}</span>
              {lastUpdated && (
                <>
                  <span>·</span>
                  <span>{lastUpdated.toLocaleTimeString()}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          <ThemeSwitcher />

          <NavLink to="/admin" end className={navClass}>
            <span>Orders & Map</span>
            {incomingCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {incomingCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/admin/riders" className={navClass}>
            Riders & Fleet
          </NavLink>
          <button
            type="button"
            onClick={logout}
            className="ml-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Logout
          </button>
        </nav>
      </div>
    </header>
  );
}

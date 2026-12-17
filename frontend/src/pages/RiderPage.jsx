import { useAuth } from '../auth/AuthContext';

export function RiderPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Rider Console</h1>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Logout
        </button>
      </header>
      <main className="p-6 text-sm text-slate-600">
        Rider page shell ready for assigned orders and live status.
      </main>
    </div>
  );
}

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/rider'} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      navigate(loggedIn.role === 'admin' ? '/admin' : '/rider', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              ← Back
            </Link>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                DC
              </span>
              <span className="text-sm font-bold text-slate-900">
                Delivery Management Console
              </span>
            </div>
          </div>

          <ThemeSwitcher />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-6 py-10">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
          {/* Left Visual Role Panel */}
          <div
            className="flex flex-col justify-between p-8 lg:col-span-5"
            style={{
              backgroundColor: 'var(--dmc-accent)',
              color: 'var(--dmc-accent-text)',
            }}
          >
            <div>
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                JWT + bcrypt Auth
              </span>
              <h1 className="mt-4 text-2xl font-extrabold leading-tight">
                Sign in to your Operations Console
              </h1>
              <p className="mt-2 text-xs leading-relaxed opacity-90">
                Role-based access routes you straight to the Ops Admin Console
                or your personal Rider GPS Portal.
              </p>
            </div>

            <div className="mt-8 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                Quick-Fill Demo Accounts
              </div>

              <button
                type="button"
                onClick={() => fillDemo('admin@delivery.local', 'Admin@123')}
                className="flex w-full items-center justify-between rounded-xl bg-white/15 px-4 py-3 text-left text-xs transition-colors hover:bg-white/25"
              >
                <div>
                  <div className="font-bold">Admin Console</div>
                  <div className="opacity-85">admin@delivery.local</div>
                </div>
                <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                  Use →
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('rider1@delivery.local', 'Rider@123')}
                className="flex w-full items-center justify-between rounded-xl bg-white/15 px-4 py-3 text-left text-xs transition-colors hover:bg-white/25"
              >
                <div>
                  <div className="font-bold">Rider 1 Portal</div>
                  <div className="opacity-85">rider1@delivery.local</div>
                </div>
                <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                  Use →
                </span>
              </button>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 sm:p-10 lg:col-span-7">
            <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your credentials or pick a demo account on the left.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@delivery.local"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign in →'}
              </button>
            </form>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] leading-relaxed text-slate-500">
              Note: 10 seeded riders exist in the system (
              <span className="font-mono">rider1@delivery.local</span> through{' '}
              <span className="font-mono">rider10@delivery.local</span>) — only
              the number changes, and all use password{' '}
              <span className="font-mono font-semibold text-slate-700">
                Rider@123
              </span>
              .
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

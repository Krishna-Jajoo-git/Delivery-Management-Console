import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

const SIM_STEPS = [
  {
    status: 'PLACED',
    title: 'Order Created',
    detail: 'Validated via Zod · 2m auto-cancel timer starts in Postgres',
    progress: 12,
  },
  {
    status: 'ACCEPTED',
    title: 'Admin Accepted',
    detail: 'Transaction locks rider rows in deterministic id order',
    progress: 34,
  },
  {
    status: 'RIDER ASSIGNED',
    title: 'Nearest Free Rider Picked',
    detail: 'Haversine shortest distance · Enforces max 2 active orders',
    progress: 58,
  },
  {
    status: 'PICKED UP',
    title: 'Arrived at Store',
    detail: 'Server simulator transitions status & routes to customer',
    progress: 82,
  },
  {
    status: 'DELIVERED',
    title: 'Drop Completed',
    detail: 'Slot freed automatically · Socket.IO pushes live update',
    progress: 100,
  },
];

const CAPABILITIES = [
  {
    tag: '01 · Concurrency Safe',
    title: 'Row-Locked 2-Order Limit',
    desc: 'PostgreSQL transactions with deterministic row locking ensure concurrent accepts never exceed 2 active orders per rider.',
  },
  {
    tag: '02 · Server-Side Physics',
    title: '30 km/h Fleet Simulator',
    desc: 'Riders move every second on the backend — to the store first, then to the customer — even with every browser closed.',
  },
  {
    tag: '03 · Zero-Refresh Sync',
    title: 'Socket.IO Real-Time Push',
    desc: 'Dedicated admin and rider WebSocket rooms broadcast instant order and GPS updates across all open consoles.',
  },
];

export function LandingPage() {
  const { user, loading } = useAuth();
  const [stepIdx, setStepIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [previewRole, setPreviewRole] = useState('admin');

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setStepIdx((i) => (i + 1) % SIM_STEPS.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [paused]);

  if (!loading && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/rider'} replace />;
  }

  const currentStep = SIM_STEPS[stepIdx];

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold tracking-wider text-white shadow-sm">
              DC
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Delivery Management Console
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                <span>Real-time Dispatch Engine</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <Link
              to="/login"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:opacity-95"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-10">
        {/* Hero Section */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Node + Express · PostgreSQL · Socket.IO · Leaflet</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
              Dispatch Riders & Track Deliveries in{' '}
              <span
                className="underline decoration-4 underline-offset-4"
                style={{ textDecorationColor: 'var(--dmc-accent)' }}
              >
                Real Time
              </span>
              .
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Built for food & grocery ops teams. Every rule — status
              transitions, Haversine nearest-rider assignment, 2-order limits,
              and 30 km/h movement — runs safely on the server.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-md transition-transform hover:-translate-y-0.5 hover:opacity-95"
              >
                <span>Login to Console</span>
                <span>→</span>
              </Link>
              <button
                type="button"
                onClick={() =>
                  setPreviewRole((r) => (r === 'admin' ? 'rider' : 'admin'))
                }
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Preview: {previewRole === 'admin' ? 'Admin Ops' : 'Rider GPS'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="text-lg font-bold text-slate-900">10+</div>
                <div className="text-[11px] text-slate-500">Live Riders</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="text-lg font-bold text-slate-900">Max 2</div>
                <div className="text-[11px] text-slate-500">Orders / Rider</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="text-lg font-bold text-slate-900">2 min</div>
                <div className="text-[11px] text-slate-500">Auto-Cancel</div>
              </div>
            </div>
          </div>

          {/* Interactive Live Dispatch Card */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-slate-700">
                    {previewRole === 'admin'
                      ? 'Live Dispatch Simulation'
                      : 'Rider GPS Route Preview'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  {paused ? 'Resume' : 'Pause'}
                </button>
              </div>

              <div className="space-y-5 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-slate-400">
                      {previewRole === 'admin'
                        ? 'Order #264 · Sitabuldi Fresh Mart'
                        : 'Rider #1 · Aarav Sharma'}
                    </div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">
                      {currentStep.title}
                    </div>
                  </div>
                  <span
                    className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide"
                    style={{
                      backgroundColor: 'var(--dmc-accent)',
                      color: 'var(--dmc-accent-text)',
                    }}
                  >
                    {currentStep.status}
                  </span>
                </div>

                {/* Stylized Route Track */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>Rider</span>
                    <span>Store Pickup</span>
                    <span>Customer Drop</span>
                  </div>
                  <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${currentStep.progress}%`,
                        backgroundColor: 'var(--dmc-accent)',
                      }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-slate-600">
                    {currentStep.detail}
                  </p>
                </div>

                {/* Interactive Stepper */}
                <div className="grid grid-cols-5 gap-1.5">
                  {SIM_STEPS.map((s, idx) => {
                    const active = idx === stepIdx;
                    return (
                      <button
                        key={s.status}
                        type="button"
                        onClick={() => {
                          setPaused(true);
                          setStepIdx(idx);
                        }}
                        className={`rounded-lg border px-2 py-2 text-center text-[10px] font-semibold transition-all ${
                          active
                            ? 'border-transparent bg-slate-900 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}. {s.status.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {CAPABILITIES.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <div
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--dmc-accent)' }}
              >
                {item.tag}
              </div>
              <h2 className="mt-2 text-base font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

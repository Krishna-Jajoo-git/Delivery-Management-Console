import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { applyTheme, getInitialTheme } from './utils/themes';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';

const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminRidersPage = lazy(() =>
  import('./pages/AdminRidersPage').then((m) => ({ default: m.AdminRidersPage }))
);
const RiderPage = lazy(() =>
  import('./pages/RiderPage').then((m) => ({ default: m.RiderPage }))
);

export default function App() {
  useEffect(() => {
    applyTheme(getInitialTheme());
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
              Loading...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/riders"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminRidersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rider"
              element={
                <ProtectedRoute allowedRoles={['rider']}>
                  <RiderPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Spinner } from './components/atoms';
import { DashboardLayout } from './components/templates';
import { useAuth } from './hooks/useAuth';
import { ROLES } from './utils/constants';

const LoginPage = lazy(() =>
  import('./components/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('./components/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AssetsPage = lazy(() =>
  import('./components/pages/AssetsPage').then((m) => ({ default: m.AssetsPage }))
);
const LogsPage = lazy(() =>
  import('./components/pages/LogsPage').then((m) => ({ default: m.LogsPage }))
);
const VulnerabilitiesPage = lazy(() =>
  import('./components/pages/VulnerabilitiesPage').then((m) => ({ default: m.VulnerabilitiesPage }))
);
const RisksPage = lazy(() =>
  import('./components/pages/RisksPage').then((m) => ({ default: m.RisksPage }))
);
const GovernancePage = lazy(() =>
  import('./components/pages/GovernancePage').then((m) => ({ default: m.GovernancePage }))
);
const UsersPage = lazy(() =>
  import('./components/pages/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const AuditLogsPage = lazy(() =>
  import('./components/pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);

function RouteFallback({ fullScreen = false }) {
  return (
    <div
      className={`flex items-center justify-center gap-3 text-sm font-medium text-ink-secondary ${
        fullScreen ? 'min-h-dvh bg-surface-app' : 'py-24'
      }`}
    >
      <Spinner />
      <span>Memuat halaman...</span>
    </div>
  );
}

function ProtectedShell({ allowedRoles, children }) {
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <DashboardLayout user={user} onLogout={logout}>
        <div className="rounded-2xl border border-risk-critical-border bg-risk-critical-bg p-6 text-sm text-risk-critical-ink">
          <p className="font-bold">Akses halaman dibatasi</p>
          <p className="mt-1 font-medium">
            Peran Anda tidak memiliki akses ke halaman ini. Penegakan izin utama tetap diterapkan
            oleh backend.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout user={user} onLogout={logout}>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Suspense fallback={<RouteFallback fullScreen />}>
            <LoginPage />
          </Suspense>
        }
      />

      <Route
        path="/"
        element={
          <ProtectedShell>
            <DashboardPage />
          </ProtectedShell>
        }
      />

      <Route
        path="/assets"
        element={
          <ProtectedShell>
            <AssetsPage />
          </ProtectedShell>
        }
      />

      <Route
        path="/logs"
        element={
          <ProtectedShell>
            <LogsPage />
          </ProtectedShell>
        }
      />

      <Route
        path="/vulnerabilities"
        element={
          <ProtectedShell>
            <VulnerabilitiesPage />
          </ProtectedShell>
        }
      />

      <Route
        path="/risks"
        element={
          <ProtectedShell>
            <RisksPage />
          </ProtectedShell>
        }
      />

      <Route
        path="/governance"
        element={
          <ProtectedShell>
            <GovernancePage />
          </ProtectedShell>
        }
      />

      <Route
        path="/users"
        element={
          <ProtectedShell allowedRoles={[ROLES.ADMIN]}>
            <UsersPage />
          </ProtectedShell>
        }
      />

      <Route
        path="/audit-logs"
        element={
          <ProtectedShell allowedRoles={[ROLES.ADMIN]}>
            <AuditLogsPage />
          </ProtectedShell>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

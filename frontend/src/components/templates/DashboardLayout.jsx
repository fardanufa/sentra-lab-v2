import { useRef, useState } from 'react';
import { APP_ENV_LABEL, APP_NAME } from '../../utils/constants';
import { Navbar, Sidebar } from '../organisms';

export function DashboardLayout({ user, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const menuButtonRef = useRef(null);

  return (
    <div className="flex h-dvh overflow-hidden bg-surface-app text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white"
      >
        Lewati ke konten utama
      </a>

      <Sidebar
        user={user}
        userRole={user?.role}
        collapsed={sidebarCollapsed}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={onLogout}
        returnFocusRef={menuButtonRef}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar
          user={user}
          sidebarCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onToggleMenu={() => setSidebarOpen((prev) => !prev)}
          menuButtonRef={menuButtonRef}
          onLogout={onLogout}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-y-auto px-4 py-5 focus:outline-none lg:px-6 lg:py-6"
        >
          <div className="mx-auto flex min-h-full max-w-[1440px] flex-col">
            <div className="flex-1">{children}</div>

            <footer className="mt-8 flex flex-col gap-2 border-t border-line/80 pt-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
              <span className="font-medium">
                &copy; {new Date().getFullYear()}{' '}
                <span className="font-semibold text-ink-secondary">{APP_NAME}</span> &middot;{' '}
                {APP_ENV_LABEL}
              </span>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span>Observasi Lab &middot; Simulasi Lab &middot; Kalkulasi Sistem</span>
                <span className="font-medium text-ink-secondary">
                  R = 100×(0,50V + 0,30K + 0,20U)
                </span>
              </div>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

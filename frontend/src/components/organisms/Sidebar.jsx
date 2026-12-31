import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { APP_NAME, NAV_ITEMS, ROLE_LABELS } from '../../utils/constants';
import { BrandMark, Icon } from '../atoms';

const GROUP_ORDER = ['Pemantauan', 'Risiko & Tata Kelola', 'Administrasi'];

function getInitials(name) {
  if (!name) return 'SL';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function NavItemLink({ item, collapsed, onClose }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onClose}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        `relative flex h-9 items-center rounded-[9px] text-[13px] leading-snug transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-3'
        } ${
          isActive
            ? 'border border-brand-500/30 bg-brand-50 font-semibold text-brand-700 dark:border-brand-500/30 dark:bg-brand-600/20 dark:text-white'
            : 'border border-transparent font-medium text-ink-secondary hover:bg-surface-elevated hover:text-ink dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="inline-flex w-4 shrink-0 items-center justify-center">
            <Icon
              name={item.icon}
              size={16}
              strokeWidth={isActive ? 2 : 1.75}
              className={
                isActive
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-ink-muted dark:text-slate-400'
              }
            />
          </span>
          {!collapsed && <span className="truncate">{item.label}</span>}
        </>
      )}
    </NavLink>
  );
}

function SidebarNavContent({ user, visibleItems, collapsed, onClose, onLogout }) {
  const groups = GROUP_ORDER.map((groupName) => ({
    label: groupName,
    items: visibleItems.filter((item) => item.group === groupName),
  })).filter((group) => group.items.length > 0);
  const roleLabel = ROLE_LABELS[user?.role] || 'Pengguna';

  return (
    <div className="flex min-h-full flex-col">
      <div
        className={`hidden h-[68px] shrink-0 items-center border-b border-line dark:border-white/10 lg:flex ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-4'
        }`}
      >
        <Link
          to="/"
          aria-label={`${APP_NAME} Dashboard`}
          className="flex min-w-0 items-center gap-3 focus-visible:outline-none"
        >
          <BrandMark size={28} />
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate font-display text-[15.5px] font-bold tracking-[-0.02em] text-ink dark:text-white">
                {APP_NAME}
              </span>
              <span className="block text-[11px] font-medium text-brand-600 dark:text-brand-400">
                Keamanan Siber Lab
              </span>
            </div>
          )}
        </Link>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-widest text-ink-muted dark:text-slate-400/85">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItemLink
                    key={item.key}
                    item={item}
                    collapsed={collapsed}
                    onClose={onClose}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="mt-auto space-y-2 border-t border-line p-3 dark:border-white/10">
        {!collapsed && user && (
          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-elevated px-3 py-2.5 dark:border-white/10 dark:bg-navy-800/70">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11.5px] font-bold text-white"
              aria-hidden="true"
            >
              {getInitials(user.name || roleLabel)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold leading-tight text-ink dark:text-white">
                {user.name || roleLabel}
              </p>
              <p className="truncate text-[11px] text-ink-muted dark:text-slate-400">
                {user.email || roleLabel}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-600/20 dark:text-brand-300">
              {roleLabel}
            </span>
          </div>
        )}

        {onLogout && (
          <button
            type="button"
            title={collapsed ? 'Keluar' : undefined}
            aria-label={collapsed ? 'Keluar' : undefined}
            onClick={() => {
              onClose?.();
              onLogout();
            }}
            className={`flex h-9 w-full items-center rounded-[9px] border border-transparent text-[13px] font-semibold text-ink-secondary transition-colors duration-150 hover:border-line hover:bg-surface-elevated hover:text-ink dark:text-slate-300 dark:hover:border-white/10 dark:hover:bg-white/8 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3'
            }`}
          >
            <span className="inline-flex w-4 shrink-0 items-center justify-center">
              <Icon name="LogOut" size={16} strokeWidth={1.85} className="text-ink-muted dark:text-slate-400" />
            </span>
            {!collapsed && <span>Keluar</span>}
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  user,
  userRole,
  collapsed = false,
  isOpen,
  onClose,
  onLogout,
  returnFocusRef,
}) {
  const visibleItems = NAV_ITEMS.filter((item) => !userRole || item.roles.includes(userRole));
  const closeButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();
      const onKeyDown = (event) => {
        if (event.key === 'Escape') {
          onClose?.();
          return;
        }
        if (event.key === 'Tab' && drawerRef.current) {
          const focusable = drawerRef.current.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (focusable.length === 0) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          } else if (!drawerRef.current.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener('keydown', onKeyDown);
      return () => document.removeEventListener('keydown', onKeyDown);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }
    return undefined;
  }, [isOpen, onClose, returnFocusRef]);

  return (
    <>
      <aside
        className={`hidden shrink-0 flex-col border-r border-line bg-surface-sidebar transition-all duration-200 dark:border-line lg:flex ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        <SidebarNavContent
          user={user}
          visibleItems={visibleItems}
          collapsed={collapsed}
          onClose={onClose}
          onLogout={onLogout}
        />
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-surface-scrim backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col border-r border-line bg-surface-sidebar shadow-xl dark:border-line"
          >
            <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-line px-4 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <BrandMark size={26} />
                <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-ink dark:text-white">
                  {APP_NAME}
                </span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Tutup menu navigasi"
                className="touch-target inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Icon name="X" size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarNavContent
                user={user}
                visibleItems={visibleItems}
                collapsed={false}
                onClose={onClose}
                onLogout={onLogout}
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

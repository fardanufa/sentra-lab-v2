import { Link, useLocation } from 'react-router-dom';
import { APP_NAME, NAV_ITEMS } from '../../utils/constants';
import { Icon } from '../atoms';

export function Breadcrumb() {
  const { pathname } = useLocation();
  const currentNav = NAV_ITEMS.find((item) => item.path === pathname);
  const currentLabel = currentNav?.label || 'Dashboard';

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted">
      <Link
        to="/"
        aria-label="Beranda Dashboard"
        className="inline-flex min-h-[24px] items-center gap-1.5 py-0.5 transition-colors hover:text-ink"
      >
        <Icon name="Home" size={13.5} strokeWidth={1.85} />
        <span>{APP_NAME}</span>
      </Link>
      {currentNav?.group && (
        <>
          <Icon name="ChevronRight" size={13.5} className="text-line-strong" />
          <span>{currentNav.group}</span>
        </>
      )}
      <Icon name="ChevronRight" size={13.5} className="text-line-strong" />
      <span aria-current="page" className="font-semibold text-ink">
        {currentLabel}
      </span>
    </nav>
  );
}

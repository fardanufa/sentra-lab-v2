import { Button, Icon } from '../atoms';

export function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 pt-3 text-xs text-ink-secondary">
      <span className="tabular-nums">
        Halaman {page} dari {totalPages}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <Icon name="ChevronLeft" size={14} />
          Sebelumnya
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          Berikutnya
          <Icon name="ChevronRight" size={14} />
        </Button>
      </div>
    </div>
  );
}

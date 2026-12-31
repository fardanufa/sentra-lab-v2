import { Icon, Input } from '../atoms';

export function SearchBar({ value, onChange, placeholder = 'Cari', ariaLabel, className = '', id }) {
  return (
    <div className={`relative ${className}`}>
      <Icon
        name="Search"
        size={15}
        strokeWidth={1.7}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
      />
      <Input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className="h-9 rounded-lg border-line-strong bg-surface-elevated pl-9 pr-3 text-[12.5px] focus:bg-surface-card"
      />
    </div>
  );
}

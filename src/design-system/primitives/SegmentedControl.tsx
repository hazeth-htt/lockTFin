import { Icon, type IconName } from '../icons';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  badge?: string | number;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  size?: 'sm' | 'md';
  variant?: 'default' | 'on-mesh';
  fullWidth?: boolean;
  ariaLabel?: string;
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  variant = 'default',
  fullWidth = false,
  ariaLabel,
}: SegmentedControlProps<T>) {
  const isOnMesh = variant === 'on-mesh';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-full p-[3px] gap-0.5 shadow-[var(--ds-shadow-inset)] ${
        isOnMesh
          ? 'bg-black/[0.045] dark:bg-white/[0.07]'
          : 'bg-[var(--ds-bg-inset)]'
      } ${fullWidth ? 'w-full' : ''}`}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={`ds-transition-fast inline-flex items-center justify-center gap-1.5 rounded-full cursor-pointer whitespace-nowrap ${
              fullWidth ? 'flex-1' : ''
            } ${size === 'sm' ? 'h-[26px] px-2.5 text-[12px]' : 'h-8 px-3.5 text-[13px]'} ${
              selected
                ? 'ds-surface-interactive-sm text-[var(--ds-text-primary)] font-semibold'
                : isOnMesh
                  ? 'text-[var(--mesh-fg)]/75 font-medium hover:text-[var(--mesh-fg)]'
                  : 'text-[var(--ds-text-secondary)] font-medium hover:text-[var(--ds-text-primary)]'
            }`}
          >
            {opt.icon && (
              <Icon
                name={opt.icon}
                size="xs"
                tone={selected ? 'accent' : 'secondary'}
              />
            )}
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium ${
                  selected
                    ? 'bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)]'
                    : 'bg-[var(--ds-bg-surface-hover)] text-[var(--ds-text-muted)]'
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

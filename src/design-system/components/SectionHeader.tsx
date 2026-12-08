import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  count?: number | string;
  actions?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function SectionHeader({
  title,
  subtitle,
  count,
  actions,
  size = 'md',
}: SectionHeaderProps) {
  const titleClass =
    size === 'lg'
      ? 'text-[22px] font-semibold tracking-[-0.015em]'
      : size === 'sm'
        ? 'text-[15px] font-semibold'
        : 'text-[18px] font-semibold tracking-[-0.01em]';

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className={`${titleClass} truncate text-[var(--ds-text-primary)]`}>{title}</h2>
          {count !== undefined && (
            <span className="inline-flex items-center rounded-full bg-[var(--ds-bg-surface-secondary)] px-2 py-0.5 text-[12px] font-medium text-[var(--ds-text-secondary)]">
              {count}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-0.5 text-[13px] text-[var(--ds-text-secondary)]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

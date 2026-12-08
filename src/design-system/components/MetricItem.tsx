import type { ReactNode } from 'react';

export interface MetricItemProps {
  value: string | number;
  label: string;
  leading?: ReactNode;
  tone?: 'default' | 'accent' | 'success' | 'warning';
}

const VALUE_TONE: Record<NonNullable<MetricItemProps['tone']>, string> = {
  default: 'text-[var(--ds-text-primary)]',
  accent: 'text-[var(--ds-accent-text)]',
  success: 'text-[var(--ds-status-success)]',
  warning: 'text-[var(--ds-status-warning)]',
};

export function MetricItem({
  value,
  label,
  leading,
  tone = 'default',
}: MetricItemProps) {
  return (
    <div className="inline-flex items-baseline gap-1.5">
      {leading && <span className="self-center">{leading}</span>}
      <span className={`text-[17px] font-semibold tabular-nums leading-none ${VALUE_TONE[tone]}`}>
        {value}
      </span>
      <span className="text-[12px] font-medium text-[var(--ds-text-muted)]">{label}</span>
    </div>
  );
}

import type { ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon = 'calendar',
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] text-center ${
        compact ? 'px-4 py-6' : 'px-6 py-10'
      }`}
    >
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ds-bg-surface)] text-[var(--ds-text-muted)] border border-[var(--ds-border-subtle)]">
        <Icon name={icon} size="md" />
      </span>
      <p className="mt-3 text-[14px] font-medium text-[var(--ds-text-primary)]">{title}</p>
      {description && (
        <p className="mt-1 max-w-xs text-[13px] text-[var(--ds-text-muted)]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

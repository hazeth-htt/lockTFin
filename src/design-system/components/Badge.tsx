import type { ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: IconName;
  dotColor?: string;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--ds-bg-surface-secondary)] text-[var(--ds-text-secondary)]',
  accent: 'bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)]',
  success: 'bg-[var(--ds-status-success-soft)] text-[var(--ds-status-success)]',
  warning: 'bg-[var(--ds-status-warning-soft)] text-[var(--ds-status-warning)]',
  danger: 'bg-[var(--ds-status-danger-soft)] text-[var(--ds-status-danger)]',
};

export function Badge({
  tone = 'neutral',
  icon,
  dotColor,
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`ds-surface-informational inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-tight whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {dotColor && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
      )}
      {icon && <Icon name={icon} size="xs" />}
      <span>{children}</span>
    </span>
  );
}

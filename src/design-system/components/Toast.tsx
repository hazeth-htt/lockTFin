import { Icon, type IconName } from '../icons';

export interface ToastProps {
  message: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
  icon?: IconName;
}

export function Toast({ message, tone = 'neutral', icon }: ToastProps) {
  const defaultIcon: IconName =
    tone === 'success'
      ? 'check-ring'
      : tone === 'warning' || tone === 'danger'
        ? 'info'
        : 'bell';

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] px-4 py-2.5 text-[13px] font-medium text-[var(--ds-text-primary)] shadow-[var(--ds-shadow-popover)]"
    >
      <Icon
        name={icon ?? defaultIcon}
        size="sm"
        tone={tone === 'neutral' ? 'accent' : tone}
      />
      <span>{message}</span>
    </div>
  );
}

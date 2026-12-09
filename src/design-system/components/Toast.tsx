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
      className="pointer-events-none fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-50 inline-flex items-center gap-2 rounded-[14px] bg-[var(--ds-accent-strong)] px-4 py-2.5 text-[13px] font-medium text-[var(--ds-accent-foreground)] shadow-[var(--ds-shadow-popover)] lg:bottom-6 lg:right-6"
    >
      <Icon
        name={icon ?? defaultIcon}
        size="sm"
        tone="inherit"
      />
      <span>{message}</span>
    </div>
  );
}

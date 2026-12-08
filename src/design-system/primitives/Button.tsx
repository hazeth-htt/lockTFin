import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from '../icons';
import type { IconName } from '../icons';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: IconName;
  rightIcon?: IconName;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px] rounded-[8px] gap-1.5',
  md: 'h-9 px-3.5 text-[14px] rounded-[12px] gap-2',
  lg: 'h-11 px-4 text-[15px] rounded-[12px] gap-2',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ds-accent-strong)] text-[var(--ds-accent-foreground)] border border-transparent hover:bg-[var(--ds-accent-hover)]',
  secondary:
    'bg-[var(--ds-bg-surface)] text-[var(--ds-text-primary)] border border-[var(--ds-border-default)] hover:bg-[var(--ds-bg-surface-secondary)]',
  soft:
    'bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)] border border-transparent hover:brightness-95',
  ghost:
    'bg-transparent text-[var(--ds-text-secondary)] border border-transparent hover:bg-[var(--ds-bg-surface-hover)] hover:text-[var(--ds-text-primary)]',
  danger:
    'bg-[var(--ds-status-danger-soft)] text-[var(--ds-status-danger)] border border-transparent hover:brightness-95',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  leftIcon,
  rightIcon,
  loading = false,
  fullWidth = false,
  disabled = false,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const iconSize = size === 'lg' ? 'md' : 'sm';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`ds-transition-fast inline-flex items-center justify-center font-medium cursor-pointer select-none whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <Icon name="refresh" size={iconSize} className="animate-spin" />
      ) : leftIcon ? (
        <Icon name={leftIcon} size={iconSize} />
      ) : null}
      <span>{children}</span>
      {!loading && rightIcon ? <Icon name={rightIcon} size={iconSize} /> : null}
    </button>
  );
}

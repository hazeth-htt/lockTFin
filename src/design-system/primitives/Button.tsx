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
  sm: 'min-h-[30px] px-3 text-[12.5px] rounded-full gap-1.5',
  md: 'min-h-[34px] px-3.5 text-[13.5px] rounded-full gap-1.5',
  lg: 'min-h-[40px] px-4.5 text-[14px] rounded-full gap-2',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ds-accent-strong)] text-[var(--ds-accent-foreground)] border border-transparent hover:brightness-95 active:translate-y-[1px]',
  secondary:
    'bg-[var(--ds-bg-control)] text-[var(--ds-text-primary)] border border-transparent hover:brightness-97 active:translate-y-[1px]',
  soft:
    'bg-[var(--ds-bg-selected)] text-[var(--ds-text-primary)] border border-transparent hover:brightness-97 active:translate-y-[1px]',
  ghost:
    'bg-transparent text-[var(--ds-text-secondary)] border border-transparent hover:bg-[var(--ds-bg-inset)] hover:text-[var(--ds-text-primary)]',
  danger:
    'bg-[var(--ds-bg-inset)] text-[var(--ds-status-danger)] border border-transparent hover:bg-[var(--ds-status-danger-soft)]',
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
      className={`ds-transition-fast inline-flex items-center justify-center leading-none font-medium cursor-pointer select-none whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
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

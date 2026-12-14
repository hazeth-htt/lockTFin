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
    'ds-surface-interactive-primary active:translate-y-[0.5px]',
  secondary:
    'ds-surface-interactive text-[var(--ds-text-primary)] active:translate-y-[0.5px]',
  soft:
    'ds-surface-interactive text-[var(--ds-text-primary)] active:translate-y-[0.5px]',
  ghost:
    'bg-transparent text-[var(--ds-text-secondary)] hover:bg-[var(--ds-bg-inset)] hover:text-[var(--ds-text-primary)]',
  danger:
    'ds-surface-interactive text-[var(--ds-status-danger)] hover:!bg-[var(--ds-status-danger-soft)] active:translate-y-[0.5px]',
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

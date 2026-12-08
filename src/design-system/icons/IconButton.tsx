import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';
import type { IconName, IconSize, IconTone } from './iconTypes';

export type IconButtonVariant = 'ghost' | 'secondary' | 'accent' | 'danger';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  iconSize?: IconSize;
  tone?: IconTone;
  active?: boolean;
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'h-7 w-7 rounded-[8px]',
  md: 'h-9 w-9 rounded-[12px]',
  lg: 'h-11 w-11 rounded-[12px]',
};

const DEFAULT_ICON_SIZE: Record<IconButtonSize, IconSize> = {
  sm: 'sm',
  md: 'sm',
  lg: 'md',
};

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  iconSize,
  tone,
  active = false,
  className = '',
  disabled = false,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const variantClasses = (() => {
    if (active) {
      return 'bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)] border border-transparent';
    }
    switch (variant) {
      case 'secondary':
        return 'bg-[var(--ds-bg-surface)] text-[var(--ds-text-primary)] border border-[var(--ds-border-default)] hover:bg-[var(--ds-bg-surface-secondary)]';
      case 'accent':
        return 'bg-[var(--ds-accent-strong)] text-[var(--ds-accent-foreground)] border border-transparent hover:bg-[var(--ds-accent-hover)]';
      case 'danger':
        return 'bg-transparent text-[var(--ds-text-muted)] border border-transparent hover:bg-[var(--ds-status-danger-soft)] hover:text-[var(--ds-status-danger)]';
      case 'ghost':
      default:
        return 'bg-transparent text-[var(--ds-text-secondary)] border border-transparent hover:bg-[var(--ds-bg-surface-hover)] hover:text-[var(--ds-text-primary)]';
    }
  })();

  return (
    <button
      type={type}
      aria-label={label}
      title={rest.title ?? label}
      disabled={disabled}
      className={`ds-transition-fast inline-flex shrink-0 items-center justify-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${SIZE_CLASSES[size]} ${variantClasses} ${className}`}
      {...rest}
    >
      <Icon
        name={icon}
        size={iconSize ?? DEFAULT_ICON_SIZE[size]}
        tone={tone ?? 'inherit'}
      />
    </button>
  );
}

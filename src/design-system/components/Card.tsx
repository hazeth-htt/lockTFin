import type { HTMLAttributes, ReactNode } from 'react';

export type CardVariant = 'surface' | 'secondary' | 'outline';
export type CardRadius = 'md' | 'lg' | 'xl';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  radius?: CardRadius;
  padding?: CardPadding;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  surface:
    'bg-[var(--ds-bg-surface)] border border-[var(--ds-border-default)] shadow-[var(--ds-shadow-surface)]',
  secondary:
    'bg-[var(--ds-bg-surface-secondary)] border border-[var(--ds-border-subtle)]',
  outline:
    'bg-transparent border border-[var(--ds-border-default)]',
};

const RADIUS_CLASSES: Record<CardRadius, string> = {
  md: 'rounded-[12px]',
  lg: 'rounded-[16px]',
  xl: 'rounded-[24px]',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  variant = 'surface',
  radius = 'xl',
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`${VARIANT_CLASSES[variant]} ${RADIUS_CLASSES[radius]} ${PADDING_CLASSES[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

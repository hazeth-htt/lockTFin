import type { HTMLAttributes, ReactNode } from 'react';

const GAP_MAP = {
  1: 'gap-1',
  2: 'gap-2',
  3: 'gap-3',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  8: 'gap-8',
} as const;

export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  gap?: keyof typeof GAP_MAP;
  children: ReactNode;
}

export function Stack({ gap = 4, className = '', children, ...rest }: StackProps) {
  return (
    <div className={`flex flex-col ${GAP_MAP[gap]} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export interface ClusterProps extends HTMLAttributes<HTMLDivElement> {
  gap?: keyof typeof GAP_MAP;
  wrap?: boolean;
  align?: 'start' | 'center' | 'end';
  justify?: 'start' | 'center' | 'between' | 'end';
  children: ReactNode;
}

export function Cluster({
  gap = 2,
  wrap = true,
  align = 'center',
  justify = 'start',
  className = '',
  children,
  ...rest
}: ClusterProps) {
  const alignClass =
    align === 'start' ? 'items-start' : align === 'end' ? 'items-end' : 'items-center';
  const justifyClass =
    justify === 'between'
      ? 'justify-between'
      : justify === 'center'
        ? 'justify-center'
        : justify === 'end'
          ? 'justify-end'
          : 'justify-start';

  return (
    <div
      className={`flex ${wrap ? 'flex-wrap' : 'flex-nowrap'} ${alignClass} ${justifyClass} ${GAP_MAP[gap]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

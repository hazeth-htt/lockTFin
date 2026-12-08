export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function Divider({ orientation = 'horizontal', className = '' }: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        className={`inline-block h-4 w-px shrink-0 bg-[var(--ds-border-default)] ${className}`}
      />
    );
  }
  return (
    <hr
      className={`my-0 border-0 border-t border-[var(--ds-border-subtle)] ${className}`}
    />
  );
}

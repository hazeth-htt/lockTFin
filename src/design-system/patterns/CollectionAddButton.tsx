import { Button } from '../primitives/Button';

export type CollectionAddPlacement = 'empty' | 'footer' | 'persistent-footer';

export interface CollectionAddButtonProps {
  label: string;
  onClick: () => void;
  placement?: CollectionAddPlacement;
  disabled?: boolean;
  fullWidthOnMobile?: boolean;
  className?: string;
}

export function CollectionAddButton({
  label,
  onClick,
  placement = 'empty',
  disabled = false,
  fullWidthOnMobile = false,
  className = '',
}: CollectionAddButtonProps) {
  const button = (
    <Button
      variant="primary"
      size="md"
      leftIcon="add"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[42px] sm:min-h-[36px] ${fullWidthOnMobile ? 'w-full sm:w-auto' : ''}`}
    >
      {label}
    </Button>
  );

  if (placement === 'empty') {
    return <div className={`flex justify-center pt-3 ${className}`}>{button}</div>;
  }

  if (placement === 'footer') {
    return (
      <div className={`flex justify-center pt-2.5 sm:justify-start ${className}`}>
        {button}
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface)] px-3.5 py-2.5 flex justify-center sm:justify-start ${className}`}
    >
      {button}
    </div>
  );
}

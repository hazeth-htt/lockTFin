import { Icon } from '../icons';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
  shape?: 'circle' | 'rounded';
  size?: 'sm' | 'md';
}

export function Checkbox({
  checked,
  onChange,
  label,
  ariaLabel,
  disabled = false,
  shape = 'circle',
  size = 'md',
}: CheckboxProps) {
  const boxSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const radius = shape === 'circle' ? 'rounded-full' : 'rounded-[6px]';

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span
        className={`ds-transition-fast inline-flex shrink-0 items-center justify-center border ${boxSize} ${radius} ${
          checked
            ? 'border-[var(--ds-accent-strong)] bg-[var(--ds-accent-strong)] text-[var(--ds-accent-foreground)]'
            : 'border-[var(--ds-border-strong)] bg-[var(--ds-bg-surface)] hover:border-[var(--ds-accent-primary)]'
        }`}
      >
        {checked && <Icon name="check" size="xs" />}
      </span>
      {label && (
        <span
          className={`text-[14px] ${
            checked ? 'line-through text-[var(--ds-text-muted)]' : 'text-[var(--ds-text-primary)]'
          }`}
        >
          {label}
        </span>
      )}
    </button>
  );
}

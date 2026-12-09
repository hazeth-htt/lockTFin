export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center justify-between gap-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {(label || description) && (
        <span className="flex flex-col text-left">
          {label && (
            <span className="text-[14px] font-medium text-[var(--ds-text-primary)]">{label}</span>
          )}
          {description && (
            <span className="text-[12px] text-[var(--ds-text-muted)]">{description}</span>
          )}
        </span>
      )}
      <span
        className={`ds-transition-fast relative inline-flex h-[21px] w-[36px] shrink-0 items-center rounded-full p-[3px] ${
          checked
            ? 'bg-[var(--ds-accent-strong)]'
            : 'bg-[var(--ds-bg-control)]'
        }`}
      >
        <span
          className={`ds-transition-fast inline-block h-[15px] w-[15px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.16)] ${
            checked
              ? 'translate-x-[15px] bg-[var(--ds-accent-foreground)]'
              : 'translate-x-0 bg-[var(--ds-bg-surface-elevated)]'
          }`}
        />
      </span>
    </button>
  );
}

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center justify-between gap-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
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
        className={`ds-transition-fast relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 ${
          checked
            ? 'border-[var(--ds-accent-strong)] bg-[var(--ds-accent-strong)]'
            : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)]'
        }`}
      >
        <span
          className={`ds-transition-fast inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

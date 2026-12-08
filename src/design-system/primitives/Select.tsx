import { useId, type SelectHTMLAttributes } from 'react';
import { Icon } from '../icons';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
}

export function Select({
  label,
  options,
  placeholder,
  error,
  id,
  className = '',
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="text-[13px] font-medium text-[var(--ds-text-secondary)]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <select
          id={selectId}
          className={`ds-transition-fast h-10 w-full appearance-none rounded-[12px] border bg-[var(--ds-bg-surface-secondary)] pl-3.5 pr-9 text-[14px] text-[var(--ds-text-primary)] focus:border-[var(--ds-accent-primary)] focus:bg-[var(--ds-bg-surface)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            error ? 'border-[var(--ds-status-danger)]' : 'border-[var(--ds-border-default)]'
          } ${className}`}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 inline-flex text-[var(--ds-text-muted)]">
          <Icon name="chevron-down" size="sm" />
        </span>
      </div>
      {error && <p className="text-[12px] text-[var(--ds-status-danger)]">{error}</p>}
    </div>
  );
}

import { useId, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, id, className = '', ...rest }: TextareaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-[13px] font-medium text-[var(--ds-text-secondary)]"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`ds-transition-fast w-full rounded-[12px] border bg-[var(--ds-bg-surface-secondary)] px-3.5 py-2.5 text-[14px] text-[var(--ds-text-primary)] placeholder:text-[var(--ds-text-placeholder)] focus:border-[var(--ds-accent-primary)] focus:bg-[var(--ds-bg-surface)] focus:outline-none ${
          error ? 'border-[var(--ds-status-danger)]' : 'border-[var(--ds-border-default)]'
        } ${className}`}
        {...rest}
      />
      {error && <p className="text-[12px] text-[var(--ds-status-danger)]">{error}</p>}
    </div>
  );
}

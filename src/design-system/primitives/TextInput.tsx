import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: IconName;
  rightSlot?: ReactNode;
  inputSize?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 text-[13px] rounded-[8px]',
  md: 'h-10 text-[14px] rounded-[12px]',
  lg: 'h-11 text-[15px] rounded-[12px]',
};

export function TextInput({
  label,
  hint,
  error,
  leftIcon,
  rightSlot,
  inputSize = 'md',
  id,
  className = '',
  ...rest
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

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
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 inline-flex text-[var(--ds-text-muted)]">
            <Icon name={leftIcon} size="sm" />
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={`ds-transition-fast w-full border bg-[var(--ds-bg-surface-secondary)] text-[var(--ds-text-primary)] placeholder:text-[var(--ds-text-placeholder)] focus:bg-[var(--ds-bg-surface)] focus:border-[var(--ds-accent-primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            error ? 'border-[var(--ds-status-danger)]' : 'border-[var(--ds-border-default)]'
          } ${leftIcon ? 'pl-9' : 'pl-3.5'} ${rightSlot ? 'pr-9' : 'pr-3.5'} ${SIZE_CLASSES[inputSize]} ${className}`}
          {...rest}
        />
        {rightSlot && (
          <span className="absolute right-2.5 inline-flex items-center">{rightSlot}</span>
        )}
      </div>
      {error ? (
        <p id={errorId} className="text-[12px] text-[var(--ds-status-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[12px] text-[var(--ds-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

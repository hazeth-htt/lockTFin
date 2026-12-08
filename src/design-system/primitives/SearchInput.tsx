import type { InputHTMLAttributes } from 'react';
import { Icon, IconButton } from '../icons';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
}

export function SearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Tìm kiếm...',
  className = '',
  ...rest
}: SearchInputProps) {
  return (
    <div className="relative flex items-center">
      <span className="pointer-events-none absolute left-3.5 inline-flex text-[var(--ds-text-muted)]">
        <Icon name="search" size="sm" />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`ds-transition-fast h-10 w-full rounded-full border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] pl-9 pr-9 text-[14px] text-[var(--ds-text-primary)] placeholder:text-[var(--ds-text-placeholder)] focus:border-[var(--ds-accent-primary)] focus:bg-[var(--ds-bg-surface)] focus:outline-none ${className}`}
        {...rest}
      />
      {value && (
        <span className="absolute right-1.5 inline-flex">
          <IconButton
            icon="close"
            label="Xóa tìm kiếm"
            size="sm"
            onClick={() => {
              onChange('');
              onClear?.();
            }}
          />
        </span>
      )}
    </div>
  );
}

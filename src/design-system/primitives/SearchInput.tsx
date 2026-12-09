import type { InputHTMLAttributes } from 'react';
import { Icon, IconButton } from '../icons';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'size'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  inputSize?: 'sm' | 'md';
}

export function SearchInput({
  value,
  onChange,
  onClear,
  inputSize = 'md',
  placeholder = 'Tìm kiếm...',
  className = '',
  ...rest
}: SearchInputProps) {
  const heightClass = inputSize === 'sm' ? 'h-8 text-[13px] pl-8 pr-8' : 'h-10 text-[14px] pl-9 pr-9';
  return (
    <div className="relative flex items-center">
      <span
        className={`pointer-events-none absolute inline-flex text-[var(--ds-text-muted)] ${
          inputSize === 'sm' ? 'left-3' : 'left-3.5'
        }`}
      >
        <Icon name="search" size={inputSize === 'sm' ? 'xs' : 'sm'} />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`ds-transition-fast w-full rounded-full border border-transparent bg-[var(--ds-bg-inset)] text-[var(--ds-text-primary)] placeholder:text-[var(--ds-text-placeholder)] focus:border-[var(--ds-focus-ring)] focus:outline-none ${heightClass} ${className}`}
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

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../icons';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectChangeEvent {
  target: {
    value: string;
    name?: string;
  };
}

export interface SelectProps {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  onChange?: (event: SelectChangeEvent) => void;
  onValueChange?: (value: string) => void;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function Select({
  label,
  options,
  placeholder,
  error,
  id,
  name,
  value,
  defaultValue,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  onChange,
  onValueChange,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const labelId = `${selectId}-label`;
  const listboxId = `${selectId}-listbox`;

  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? '');
  const currentValue = isControlled ? value : uncontrolledValue;

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedOption = options.find((opt) => opt.value === currentValue);
  const hasEnabledOptions = options.some((opt) => !opt.disabled);
  const isDisabled = disabled || (!hasEnabledOptions && options.length === 0);

  const selectValue = useCallback(
    (nextValue: string) => {
      if (!isControlled) {
        setUncontrolledValue(nextValue);
      }
      onChange?.({ target: { value: nextValue, name } });
      onValueChange?.(nextValue);
      setOpen(false);
      triggerRef.current?.focus();
    },
    [isControlled, name, onChange, onValueChange]
  );

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const width = Math.max(rect.width, 160);
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const desiredHeight = Math.min(menuRef.current?.scrollHeight || options.length * 36 + 12, 240);

    const openUpward = spaceBelow < Math.min(desiredHeight, 140) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      100,
      Math.min(240, openUpward ? spaceAbove : spaceBelow)
    );
    const measuredHeight = Math.min(
      menuRef.current?.offsetHeight || desiredHeight,
      maxHeight
    );

    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
    const top = openUpward
      ? Math.max(margin, rect.top - gap - measuredHeight)
      : rect.bottom + gap;

    setCoords({ top, left, width, maxHeight });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    const rafId = window.requestAnimationFrame(() => {
      updatePosition();
      const selectedIdx = options.findIndex(
        (opt) => opt.value === currentValue && !opt.disabled
      );
      const firstEnabledIdx = options.findIndex((opt) => !opt.disabled);
      const focusIdx = selectedIdx !== -1 ? selectedIdx : firstEnabledIdx;
      if (focusIdx !== -1) {
        optionRefs.current[focusIdx]?.focus({ preventScroll: true });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open, updatePosition, options, currentValue]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDownCapture = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'Tab') {
        setOpen(false);
      }
    };

    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };

    const onResize = () => {
      setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDownCapture, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDownCapture, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const moveFocus = (fromIndex: number, direction: 1 | -1) => {
    if (options.length === 0) return;
    for (let step = 1; step <= options.length; step++) {
      const nextIdx = (fromIndex + direction * step + options.length) % options.length;
      if (!options[nextIdx].disabled) {
        optionRefs.current[nextIdx]?.focus({ preventScroll: true });
        return;
      }
    }
  };

  const handleOptionKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(index, 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(index, -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      const firstIdx = options.findIndex((opt) => !opt.disabled);
      if (firstIdx !== -1) optionRefs.current[firstIdx]?.focus({ preventScroll: true });
    } else if (e.key === 'End') {
      e.preventDefault();
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i].disabled) {
          optionRefs.current[i]?.focus({ preventScroll: true });
          break;
        }
      }
    }
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (isDisabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          id={labelId}
          htmlFor={selectId}
          className="text-[13px] font-medium text-[var(--ds-text-secondary)]"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={selectId}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy ?? (label ? labelId : undefined)}
          disabled={isDisabled}
          onClick={() => {
            if (!isDisabled) setOpen((v) => !v);
          }}
          onKeyDown={handleTriggerKeyDown}
          className={`ds-transition-fast flex h-9.5 w-full items-center justify-between gap-2 rounded-[10px] border bg-[var(--ds-bg-inset)] pl-3 pr-2.5 text-left text-[13.5px] cursor-pointer focus:border-[var(--ds-focus-ring)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-[var(--ds-status-danger)]'
              : open
                ? 'border-[var(--ds-focus-ring)]'
                : 'border-[var(--ds-border-default)] hover:border-[var(--ds-border-strong)]'
          } ${className}`}
        >
          <span
            className={`min-w-0 flex-1 truncate ${
              selectedOption
                ? 'text-[var(--ds-text-primary)]'
                : 'text-[var(--ds-text-placeholder)]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder ?? ''}
          </span>
          <span
            className={`ds-transition-fast inline-flex shrink-0 text-[var(--ds-text-muted)] ${
              open ? 'rotate-180' : ''
            }`}
          >
            <Icon name="chevron-down" size="sm" />
          </span>
        </button>

        {open &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-labelledby={label ? labelId : undefined}
              aria-label={!label ? ariaLabel : undefined}
              style={{
                position: 'fixed',
                top: coords ? `${coords.top}px` : '-9999px',
                left: coords ? `${coords.left}px` : '-9999px',
                width: coords ? `${coords.width}px` : undefined,
                maxHeight: coords ? `${coords.maxHeight}px` : undefined,
                visibility: coords ? 'visible' : 'hidden',
              }}
              className="z-[60] overflow-y-auto rounded-[14px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] p-1.5 shadow-[var(--ds-shadow-popover)]"
            >
              {options.length === 0 ? (
                <div className="px-2.5 py-2 text-[13px] text-[var(--ds-text-muted)]">
                  {placeholder || 'Không có lựa chọn'}
                </div>
              ) : (
                options.map((opt, idx) => {
                  const isSelected = opt.value === currentValue;
                  return (
                    <button
                      key={opt.value}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onKeyDown={(e) => handleOptionKeyDown(e, idx)}
                      onClick={() => {
                        if (!opt.disabled) selectValue(opt.value);
                      }}
                      className={`ds-transition-fast flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] cursor-pointer focus:bg-[var(--ds-bg-surface-hover)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? 'bg-[var(--ds-bg-selected)] font-medium text-[var(--ds-text-primary)]'
                          : 'font-normal text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-surface-hover)]'
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                      {isSelected && (
                        <Icon
                          name="check"
                          size="xs"
                          tone="accent"
                          className="shrink-0"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>,
            document.body
          )}
      </div>

      {error && <p className="text-[12px] text-[var(--ds-status-danger)]">{error}</p>}
    </div>
  );
}

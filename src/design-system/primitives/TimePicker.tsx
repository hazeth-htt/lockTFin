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

export interface TimePickerProps {
  value: string;
  onChange: (time: string) => void;
  label?: string;
  placeholder?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
const POPOVER_WIDTH = 188;
const POPOVER_ESTIMATED_HEIGHT = 276;

function parseTime(value: string): { hour: string; minute: string } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  return { hour: match[1], minute: match[2] };
}

export function TimePicker({
  value,
  onChange,
  label,
  placeholder = '--:--',
  size = 'md',
  disabled = false,
  id,
  className = '',
  'aria-label': ariaLabel,
}: TimePickerProps) {
  const generatedId = useId();
  const pickerId = id ?? generatedId;
  const labelId = `${pickerId}-label`;

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const selectedHourRef = useRef<HTMLButtonElement | null>(null);
  const selectedMinuteRef = useRef<HTMLButtonElement | null>(null);

  const parsed = parseTime(value);
  const selectedHour = parsed?.hour ?? '';
  const selectedMinute = parsed?.minute ?? '';

  const minuteOptions =
    selectedMinute && !MINUTES.includes(selectedMinute)
      ? [...MINUTES, selectedMinute].sort()
      : MINUTES;

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const width = popoverRef.current?.offsetWidth || POPOVER_WIDTH;
    const height = popoverRef.current?.offsetHeight || POPOVER_ESTIMATED_HEIGHT;

    let left = rect.left;
    if (left + width > window.innerWidth - margin) {
      left = rect.right - width;
    }
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));

    let top = rect.bottom + gap;
    if (top + height > window.innerHeight - margin && rect.top - gap - height >= margin) {
      top = rect.top - gap - height;
    } else if (top + height > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - height - margin);
    }

    setCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    const rafId = window.requestAnimationFrame(() => {
      updatePosition();
      selectedHourRef.current?.scrollIntoView({ block: 'center' });
      selectedMinuteRef.current?.scrollIntoView({ block: 'center' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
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
      if (popoverRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };

    // Reposition instead of closing: iOS fires resize when the keyboard shows or hides
    const onResize = () => updatePosition();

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
  }, [open, updatePosition]);

  const handleSelectHour = (hour: string) => {
    onChange(`${hour}:${selectedMinute || '00'}`);
  };

  const handleSelectMinute = (minute: string) => {
    const defaultHour = selectedHour || String(new Date().getHours()).padStart(2, '0');
    onChange(`${defaultHour}:${minute}`);
  };

  const sizeClass =
    size === 'sm'
      ? 'h-8 rounded-[10px] px-2.5 text-[12px] gap-1.5'
      : 'h-9.5 rounded-[10px] px-3 text-[13.5px] gap-2';

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          id={labelId}
          htmlFor={pickerId}
          className="text-[13px] font-medium text-[var(--ds-text-secondary)]"
        >
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={pickerId}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        aria-labelledby={!ariaLabel && label ? labelId : undefined}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        className={`ds-transition-fast inline-flex items-center justify-between border bg-[var(--ds-bg-inset)] text-left cursor-pointer focus:border-[var(--ds-focus-ring)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 ${sizeClass} ${
          open
            ? 'border-[var(--ds-focus-ring)]'
            : 'border-[var(--ds-border-default)] hover:border-[var(--ds-border-strong)]'
        } ${className}`}
      >
        <span
          className={`tabular-nums whitespace-nowrap ${
            parsed ? 'text-[var(--ds-text-primary)]' : 'text-[var(--ds-text-placeholder)]'
          }`}
        >
          {parsed ? `${parsed.hour}:${parsed.minute}` : placeholder}
        </span>
        <Icon
          name="clock"
          size={size === 'sm' ? 'xs' : 'sm'}
          tone="muted"
          className="shrink-0"
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel || label || 'Chọn giờ'}
            style={{
              position: 'fixed',
              top: coords ? `${coords.top}px` : '-9999px',
              left: coords ? `${coords.left}px` : '-9999px',
              width: `${POPOVER_WIDTH}px`,
              visibility: coords ? 'visible' : 'hidden',
            }}
            className="z-[60] rounded-[14px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] p-2 shadow-[var(--ds-shadow-popover)]"
          >
            <div className="mb-1.5 grid grid-cols-2 gap-1.5 text-center text-[11px] font-medium text-[var(--ds-text-muted)]">
              <span>Giờ</span>
              <span>Phút</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {/* Hours column */}
              <div className="flex max-h-[196px] flex-col gap-0.5 overflow-y-auto pr-0.5">
                {HOURS.map((hour) => {
                  const isSelected = hour === selectedHour;
                  return (
                    <button
                      key={hour}
                      ref={isSelected ? selectedHourRef : undefined}
                      type="button"
                      onClick={() => handleSelectHour(hour)}
                      className={`ds-transition-fast flex h-7 w-full shrink-0 items-center justify-center rounded-[8px] text-[13px] tabular-nums cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--ds-accent-strong)] font-semibold text-[var(--ds-accent-foreground)]'
                          : 'text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-surface-hover)]'
                      }`}
                    >
                      {hour}
                    </button>
                  );
                })}
              </div>

              {/* Minutes column */}
              <div className="flex max-h-[196px] flex-col gap-0.5 overflow-y-auto pr-0.5">
                {minuteOptions.map((minute) => {
                  const isSelected = minute === selectedMinute;
                  return (
                    <button
                      key={minute}
                      ref={isSelected ? selectedMinuteRef : undefined}
                      type="button"
                      onClick={() => handleSelectMinute(minute)}
                      className={`ds-transition-fast flex h-7 w-full shrink-0 items-center justify-center rounded-[8px] text-[13px] tabular-nums cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--ds-accent-strong)] font-semibold text-[var(--ds-accent-foreground)]'
                          : 'text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-surface-hover)]'
                      }`}
                    >
                      {minute}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-[var(--ds-border-subtle)] pt-1.5">
              <button
                type="button"
                disabled={!value}
                onClick={() => {
                  onChange('');
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="ds-transition-fast rounded-[8px] px-2 py-1 text-[12px] font-medium text-[var(--ds-text-muted)] cursor-pointer hover:bg-[var(--ds-bg-surface-hover)] hover:text-[var(--ds-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Xóa
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="ds-transition-fast rounded-[8px] px-2 py-1 text-[12px] font-medium text-[var(--ds-accent-text)] cursor-pointer hover:bg-[var(--ds-bg-surface-hover)]"
              >
                Xong
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon, IconButton } from '../icons';

export interface DatePickerProps {
  value: string;
  onChange: (dateKey: string) => void;
  label?: string;
  placeholder?: string;
  size?: 'sm' | 'md';
  min?: string;
  max?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
}

interface MonthCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const POPOVER_WIDTH = 272;
const POPOVER_ESTIMATED_HEIGHT = 312;

const pad2 = (n: number): string => String(n).padStart(2, '0');

function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function formatDateDisplay(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return '';
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `Tháng ${m}/${y}`;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1, 12, 0, 0, 0);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function buildMonthCells(monthKey: string): MonthCell[] {
  const [y, m] = monthKey.split('-').map(Number);
  const first = new Date(y, m - 1, 1, 12, 0, 0, 0);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);

  return Array.from({ length: 42 }, (_, idx) => {
    const cell = new Date(start);
    cell.setDate(start.getDate() + idx);
    const key = `${cell.getFullYear()}-${pad2(cell.getMonth() + 1)}-${pad2(cell.getDate())}`;
    return {
      dateKey: key,
      dayNumber: cell.getDate(),
      inCurrentMonth: key.startsWith(monthKey),
    };
  });
}

export function DatePicker({
  value,
  onChange,
  label,
  placeholder = 'Chọn ngày',
  size = 'md',
  min,
  max,
  disabled = false,
  id,
  className = '',
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const generatedId = useId();
  const pickerId = id ?? generatedId;
  const labelId = `${pickerId}-label`;

  const todayKey = getTodayDateKey();
  const initialMonthKey = isValidDateKey(value) ? value.slice(0, 7) : todayKey.slice(0, 7);

  const [open, setOpen] = useState(false);
  const [viewMonthKey, setViewMonthKey] = useState(initialMonthKey);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const cells = useMemo(() => buildMonthCells(viewMonthKey), [viewMonthKey]);

  const handleOpenToggle = () => {
    if (disabled) return;
    if (!open) {
      setViewMonthKey(isValidDateKey(value) ? value.slice(0, 7) : todayKey.slice(0, 7));
    }
    setOpen((v) => !v);
  };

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

  const isDateDisabled = (dateKey: string): boolean => {
    if (min && dateKey < min) return true;
    if (max && dateKey > max) return true;
    return false;
  };

  const handleSelectDate = (dateKey: string) => {
    if (isDateDisabled(dateKey)) return;
    onChange(dateKey);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const formattedValue = formatDateDisplay(value);
  const todayDisabled = isDateDisabled(todayKey);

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
        onClick={handleOpenToggle}
        className={`ds-transition-fast inline-flex items-center justify-between border bg-[var(--ds-bg-inset)] text-left cursor-pointer focus:border-[var(--ds-focus-ring)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 ${sizeClass} ${
          open
            ? 'border-[var(--ds-focus-ring)]'
            : 'border-[var(--ds-border-default)] hover:border-[var(--ds-border-strong)]'
        } ${className}`}
      >
        <span
          className={`tabular-nums whitespace-nowrap ${
            formattedValue
              ? 'text-[var(--ds-text-primary)]'
              : 'text-[var(--ds-text-placeholder)]'
          }`}
        >
          {formattedValue || placeholder}
        </span>
        <Icon
          name="calendar"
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
            aria-label={ariaLabel || label || 'Chọn ngày'}
            style={{
              position: 'fixed',
              top: coords ? `${coords.top}px` : '-9999px',
              left: coords ? `${coords.left}px` : '-9999px',
              width: `${POPOVER_WIDTH}px`,
              visibility: coords ? 'visible' : 'hidden',
            }}
            className="z-[60] rounded-[14px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-elevated)] p-3 shadow-[var(--ds-shadow-popover)]"
          >
            {/* Month Header */}
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-display text-[15px] font-semibold text-[var(--ds-text-primary)]">
                {formatMonthLabel(viewMonthKey)}
              </span>
              <div className="flex items-center gap-0.5">
                <IconButton
                  icon="chevron-left"
                  label="Tháng trước"
                  size="sm"
                  onClick={() => setViewMonthKey((m) => shiftMonthKey(m, -1))}
                />
                <IconButton
                  icon="chevron-right"
                  label="Tháng sau"
                  size="sm"
                  onClick={() => setViewMonthKey((m) => shiftMonthKey(m, 1))}
                />
              </div>
            </div>

            {/* Weekdays */}
            <div className="mb-1 grid grid-cols-7 gap-0.5 text-center">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="py-1 text-[11px] font-medium text-[var(--ds-text-muted)]"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((cell) => {
                const isSelected = cell.dateKey === value;
                const isToday = cell.dateKey === todayKey;
                const cellDisabled = isDateDisabled(cell.dateKey);

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    disabled={cellDisabled}
                    onClick={() => handleSelectDate(cell.dateKey)}
                    aria-label={cell.dateKey}
                    aria-current={isToday ? 'date' : undefined}
                    aria-selected={isSelected}
                    className={`ds-transition-fast flex h-8 w-full items-center justify-center rounded-[9px] text-[12.5px] tabular-nums cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${
                      isSelected
                        ? 'bg-[var(--ds-accent-strong)] font-semibold text-[var(--ds-accent-foreground)]'
                        : isToday
                          ? 'bg-[var(--ds-bg-selected)] font-semibold text-[var(--ds-text-primary)] ring-1 ring-[var(--ds-border-strong)]'
                          : cell.inCurrentMonth
                            ? 'font-medium text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-surface-hover)]'
                            : 'font-normal text-[var(--ds-text-muted)] opacity-50 hover:bg-[var(--ds-bg-surface-hover)]'
                    }`}
                  >
                    {cell.dayNumber}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--ds-border-subtle)] pt-2">
              <button
                type="button"
                disabled={todayDisabled}
                onClick={() => handleSelectDate(todayKey)}
                className="ds-transition-fast rounded-[8px] px-2 py-1 text-[12px] font-medium text-[var(--ds-accent-text)] cursor-pointer hover:bg-[var(--ds-bg-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="ds-transition-fast rounded-[8px] px-2 py-1 text-[12px] font-medium text-[var(--ds-text-muted)] cursor-pointer hover:bg-[var(--ds-bg-surface-hover)] hover:text-[var(--ds-text-primary)]"
              >
                Đóng
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

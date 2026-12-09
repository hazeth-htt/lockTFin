import type { ReactNode } from 'react';
import { IconButton } from '../icons';

export interface CalendarDayCellData {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  disabled?: boolean;
  hasScheduled?: boolean;
  dotColors?: string[];
  badgeCount?: number;
}

export interface CalendarGridProps {
  monthLabel: string;
  cells: CalendarDayCellData[];
  selectedDateKey: string;
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday?: () => void;
  weekdayLabels?: string[];
  headerRight?: ReactNode;
}

const DEFAULT_WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function CalendarGrid({
  monthLabel,
  cells,
  selectedDateKey,
  todayKey,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  weekdayLabels = DEFAULT_WEEKDAYS,
  headerRight,
}: CalendarGridProps) {
  return (
    <div className="flex flex-col gap-2 sm:gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 className="font-display text-[17px] sm:text-[19px] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--ds-text-primary)]">
            {monthLabel}
          </h3>
          {onJumpToday && selectedDateKey !== todayKey && (
            <button
              type="button"
              onClick={onJumpToday}
              className="ds-transition-fast ml-1 rounded-full bg-[var(--ds-accent-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--ds-accent-text)] cursor-pointer hover:brightness-95"
            >
              Hôm nay
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {headerRight}
          <IconButton icon="chevron-left" label="Tháng trước" size="sm" onClick={onPrevMonth} />
          <IconButton icon="chevron-right" label="Tháng sau" size="sm" onClick={onNextMonth} />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 sm:gap-1 text-center" role="row">
        {weekdayLabels.map((wd) => (
          <div
            key={wd}
            className="py-0.5 sm:py-1 text-[11px] sm:text-[12px] font-medium text-[var(--ds-text-muted)]"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5 sm:gap-1" role="grid" aria-label={monthLabel}>
        {cells.map((cell) => {
          const isSelected = cell.dateKey === selectedDateKey;
          const isToday = cell.dateKey === todayKey;
          const hasScheduled = Boolean(
            cell.hasScheduled || (cell.dotColors && cell.dotColors.length > 0)
          );

          return (
            <button
              key={cell.dateKey}
              type="button"
              disabled={cell.disabled}
              onClick={() => onSelectDate(cell.dateKey)}
              aria-label={cell.dateKey}
              aria-current={isToday ? 'date' : undefined}
              aria-selected={isSelected}
              className={`ds-transition-fast relative flex h-9 sm:h-11 flex-col items-center justify-center rounded-[10px] sm:rounded-[12px] border text-[13px] tabular-nums cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
                isSelected
                  ? 'border-[var(--ds-accent-strong)] bg-[var(--ds-accent-strong)] font-semibold text-[var(--ds-accent-foreground)]'
                  : isToday
                    ? 'border-[var(--ds-border-strong)] bg-[var(--ds-bg-selected)] font-semibold text-[var(--ds-text-primary)]'
                    : cell.inCurrentMonth
                      ? 'border-transparent bg-transparent font-medium text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-inset)]'
                      : 'border-transparent bg-transparent font-normal text-[var(--ds-text-muted)] opacity-50 hover:bg-[var(--ds-bg-surface-secondary)]'
              }`}
            >
              <span className="leading-none">{cell.dayNumber}</span>

              {/* State indicator below day number — never rely on color alone */}
              <span className="mt-1 flex h-1 sm:h-1.5 items-center gap-0.5">
                {cell.dotColors && cell.dotColors.length > 0 ? (
                  cell.dotColors.slice(0, 3).map((color, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className="h-1 w-1 rounded-full"
                      style={{
                        backgroundColor: isSelected ? 'var(--ds-accent-foreground)' : color,
                      }}
                    />
                  ))
                ) : hasScheduled ? (
                  <span
                    aria-hidden="true"
                    className={`h-1 w-2.5 rounded-full ${
                      isSelected
                        ? 'bg-[var(--ds-accent-foreground)]'
                        : 'bg-[var(--ds-accent-primary)]'
                    }`}
                  />
                ) : isToday ? (
                  <span
                    aria-hidden="true"
                    className={`h-1 w-1 rounded-full ${
                      isSelected
                        ? 'bg-[var(--ds-accent-foreground)]'
                        : 'bg-[var(--ds-accent-primary)]'
                    }`}
                  />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

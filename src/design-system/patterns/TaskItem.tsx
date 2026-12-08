import type { ReactNode } from 'react';
import { Icon } from '../icons';
import { Checkbox } from '../primitives/Checkbox';

export interface TaskItemProps {
  title: string;
  done: boolean;
  onToggleDone: () => void;
  timeLabel?: string | null;
  projectLabel?: string;
  projectDotColor?: string;
  isMit?: boolean;
  overdue?: boolean;
  onToggleMit?: () => void;
  actions?: ReactNode;
  className?: string;
}

export function TaskItem({
  title,
  done,
  onToggleDone,
  timeLabel,
  projectLabel,
  projectDotColor,
  isMit = false,
  overdue = false,
  onToggleMit,
  actions,
  className = '',
}: TaskItemProps) {
  return (
    <div
      className={`ds-transition-fast group flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 ${
        done
          ? 'border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface-secondary)]/60 opacity-75'
          : isMit
            ? 'border-[var(--ds-accent-primary)]/40 bg-[var(--ds-accent-soft)]/50'
            : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] hover:border-[var(--ds-border-strong)]'
      } ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <div className="pt-0.5">
          <Checkbox
            checked={done}
            onChange={onToggleDone}
            ariaLabel={done ? `Đánh dấu chưa xong: ${title}` : `Hoàn thành: ${title}`}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-[14px] leading-snug break-words ${
              done
                ? 'line-through text-[var(--ds-text-muted)]'
                : 'font-medium text-[var(--ds-text-primary)]'
            }`}
          >
            {title}
          </p>

          {(timeLabel || projectLabel || overdue) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[var(--ds-text-secondary)]">
              {projectLabel && (
                <span className="inline-flex items-center gap-1.5">
                  {projectDotColor && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: projectDotColor }}
                    />
                  )}
                  <span className="truncate max-w-[160px]">{projectLabel}</span>
                </span>
              )}

              {timeLabel && (
                <span className="inline-flex items-center gap-1 text-[var(--ds-text-muted)]">
                  <Icon name="clock" size="xs" />
                  <span>{timeLabel}</span>
                </span>
              )}

              {overdue && !done && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ds-status-warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--ds-status-warning)]">
                  <Icon name="alarm" size="xs" />
                  <span>Trễ hạn</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {onToggleMit && (
          <button
            type="button"
            onClick={onToggleMit}
            aria-label={isMit ? 'Bỏ ưu tiên MIT' : 'Đặt làm việc quan trọng nhất (MIT)'}
            aria-pressed={isMit}
            title={isMit ? 'MIT đang bật' : 'Đặt làm MIT'}
            className={`ds-transition-fast inline-flex h-7 w-7 items-center justify-center rounded-[8px] cursor-pointer ${
              isMit
                ? 'bg-[var(--ds-accent-soft)] text-[var(--ds-accent-primary)]'
                : 'text-[var(--ds-text-muted)] opacity-60 hover:opacity-100 hover:bg-[var(--ds-bg-surface-hover)]'
            }`}
          >
            <Icon name={isMit ? 'star-fill' : 'star'} size="sm" />
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}

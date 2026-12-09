import {
  Checkbox,
  DropdownMenu,
  Icon,
  projectAccentPalette,
} from '../design-system';
import { formatShortDate } from '../lib/dates';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import type { Project } from '../types/planner';

interface TodoItemProps {
  item: DailyTaskItem;
  project?: Project;
  selected?: boolean;
  overdue?: boolean;
  showDateChip?: boolean;
  outsidePhasePlan?: boolean;
  onToggleDone: () => void;
  onOpenDetail: () => void;
  onToggleMit?: () => void;
  onDelete: () => void;
}

export function TodoItem({
  item,
  project,
  selected = false,
  overdue = false,
  showDateChip = false,
  outsidePhasePlan = false,
  onToggleDone,
  onOpenDetail,
  onToggleMit,
  onDelete,
}: TodoItemProps) {
  const isDone = item.status === 'done';
  const isProjectTask = item.type === 'project_task';
  const isMit = isProjectTask && item.task.isMit;
  const palette = project ? projectAccentPalette[project.color] : null;

  return (
    <div
      aria-current={selected ? 'true' : undefined}
      className={`ds-transition-fast group flex min-h-[42px] items-center justify-between gap-3 border-b border-[var(--ds-border-subtle)] px-3.5 py-2 text-left last:border-b-0 ${
        selected
          ? 'bg-[var(--ds-bg-selected)]/60'
          : 'hover:bg-[var(--ds-bg-inset)]/70'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="pt-0.5">
          <Checkbox
            checked={isDone}
            onChange={onToggleDone}
            ariaLabel={isDone ? `Mở lại ${item.title}` : `Hoàn thành ${item.title}`}
          />
        </div>

        <button
          type="button"
          onClick={onOpenDetail}
          className="min-w-0 flex-1 rounded-[6px] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ds-focus-ring)]"
        >
          <p
            className={`text-[14px] leading-snug break-words ${
              isDone
                ? 'line-through text-[var(--ds-text-muted)]'
                : 'font-medium text-[var(--ds-text-primary)]'
            }`}
          >
            {item.title}
          </p>

          {(project || overdue || showDateChip || outsidePhasePlan) && (
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[12px]">
              {project && palette && (
                <span className="inline-flex items-center gap-1.5 text-[var(--ds-text-secondary)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: palette.dot }}
                  />
                  <span className="truncate max-w-[200px]">{project.title}</span>
                </span>
              )}

              {overdue && !isDone ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ds-status-warning)]">
                  <Icon name="alarm" size="xs" />
                  <span className="tabular-nums">{formatShortDate(item.dateKey)}</span>
                </span>
              ) : showDateChip ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ds-text-muted)]">
                  <Icon name="calendar" size="xs" />
                  <span className="tabular-nums">{formatShortDate(item.dateKey)}</span>
                </span>
              ) : null}

              {outsidePhasePlan && !isDone && (
                <span className="text-[11px] text-[var(--ds-text-muted)]">
                  Ngoài mốc dự kiến
                </span>
              )}
            </div>
          )}
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {item.scheduledTime && (
          <span className="text-[12px] font-medium tabular-nums text-[var(--ds-text-muted)]">
            {item.scheduledTime}
          </span>
        )}

        {isMit && !isDone && (
          <span
            title="Quan trọng nhất (MIT)"
            className="inline-flex items-center text-[var(--ds-accent-primary)]"
          >
            <Icon name="star-fill" size="xs" />
          </span>
        )}

        <div className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <DropdownMenu
            triggerLabel={`Thao tác cho ${item.title}`}
            items={[
              {
                id: 'detail',
                label: 'Chi tiết',
                icon: 'info',
                onSelect: onOpenDetail,
              },
              ...(isProjectTask && onToggleMit
                ? [
                    {
                      id: 'mit',
                      label: isMit ? 'Bỏ ưu tiên MIT' : 'Đánh dấu MIT',
                      icon: (isMit ? 'star' : 'star-fill') as 'star' | 'star-fill',
                      onSelect: onToggleMit,
                    },
                  ]
                : []),
              {
                id: 'delete',
                label: 'Xóa công việc',
                icon: 'trash',
                tone: 'danger',
                onSelect: onDelete,
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

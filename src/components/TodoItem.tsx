import { useEffect, useState } from 'react';
import {
  Checkbox,
  DropdownMenu,
  Icon,
  IconButton,
  projectAccentPalette,
} from '../design-system';
import { formatShortDate } from '../lib/dates';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import { triggerHaptic } from '../lib/haptics';
import {
  getTaskExtras,
  saveTaskExtras,
  TASK_EXTRAS_UPDATED_EVENT,
  type SubtaskItem,
} from '../lib/taskExtras';
import type { Project } from '../types/planner';

interface TodoItemProps {
  item: DailyTaskItem;
  userId?: string | null;
  project?: Project;
  selected?: boolean;
  overdue?: boolean;
  showDateChip?: boolean;
  outsidePhasePlan?: boolean;
  onToggleDone: () => void;
  onOpenDetail: () => void;
  onStartFocus?: () => void;
  onToggleMit?: () => void;
  onDelete: () => void;
}

export function TodoItem({
  item,
  userId = null,
  project,
  selected = false,
  overdue = false,
  showDateChip = false,
  outsidePhasePlan = false,
  onToggleDone,
  onOpenDetail,
  onStartFocus,
  onToggleMit,
  onDelete,
}: TodoItemProps) {
  const isDone = item.status === 'done';
  const isProjectTask = item.type === 'project_task';
  const isMit = isProjectTask && item.task.isMit;
  const palette = project ? projectAccentPalette[project.color] : null;

  const [subtasks, setSubtasks] = useState<SubtaskItem[]>(() =>
    getTaskExtras(userId, item.key).subtasks
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSubtasks(getTaskExtras(userId, item.key).subtasks);
    };
    sync();
    window.addEventListener(TASK_EXTRAS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(TASK_EXTRAS_UPDATED_EVENT, sync);
  }, [userId, item.key]);

  const hasSubtasks = subtasks.length > 0;
  const completedSubtaskCount = subtasks.filter((s) => s.done).length;

  const handleToggleSubtask = (subId: string) => {
    triggerHaptic('light');
    const extras = getTaskExtras(userId, item.key);
    const next = extras.subtasks.map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s
    );
    setSubtasks(next);
    saveTaskExtras(userId, item.key, { notes: extras.notes, subtasks: next });
  };

  return (
    <div
      className={`ds-transition-fast group border-b border-[var(--ds-border-subtle)] last:border-b-0 ${
        selected
          ? 'bg-[var(--ds-bg-selected)]/60'
          : 'hover:bg-[var(--ds-bg-inset)]/70'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="pt-0.5">
            <Checkbox
              checked={isDone}
              onChange={() => {
                triggerHaptic(isDone ? 'light' : 'success');
                onToggleDone();
              }}
              ariaLabel={isDone ? `Mở lại ${item.title}` : `Hoàn thành ${item.title}`}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (hasSubtasks) {
                setExpanded((v) => !v);
              } else {
                onOpenDetail();
              }
            }}
            aria-expanded={hasSubtasks ? expanded : undefined}
            className="min-w-0 flex-1 rounded-[6px] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ds-focus-ring)]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <p
                className={`text-[16px] leading-snug break-words ${
                  isDone
                    ? 'line-through font-medium text-[var(--ds-text-muted)]'
                    : 'font-semibold text-[var(--ds-text-primary)]'
                }`}
              >
                {item.title}
              </p>

              {hasSubtasks && (
                <span
                  title={`${completedSubtaskCount}/${subtasks.length} bước`}
                  aria-label={`${completedSubtaskCount}/${subtasks.length} bước`}
                  className="inline-flex shrink-0 flex-wrap items-center gap-[3px]"
                >
                  {subtasks.map((sub, idx) => (
                    <span
                      key={sub.id}
                      aria-hidden="true"
                      className={`h-[6px] w-[10px] rounded-[2px] transition-colors ${
                        idx < completedSubtaskCount
                          ? 'bg-[var(--ds-text-primary)]'
                          : 'bg-[var(--ds-border-strong)]/70'
                      }`}
                    />
                  ))}
                </span>
              )}
            </div>

            {(project || overdue || showDateChip || outsidePhasePlan) && (
              <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[12px]">
                {project && palette && (
                  <span className="inline-flex items-center gap-1.5 text-[var(--ds-text-secondary)]">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: palette.dot }}
                    />
                    <span className="truncate max-w-[160px]">{project.title}</span>
                  </span>
                )}

                {overdue && !isDone && (
                  <span className="text-[var(--ds-status-warning)] font-medium">
                    Quá hạn · {formatShortDate(item.dateKey)}
                  </span>
                )}

                {!overdue && showDateChip && (
                  <span className="tabular-nums text-[var(--ds-text-muted)]">
                    {formatShortDate(item.dateKey)}
                  </span>
                )}

                {outsidePhasePlan && !isDone && (
                  <span className="text-[var(--ds-text-muted)]">· Ngoài mốc dự kiến</span>
                )}
              </div>
            )}
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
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

          {!isDone && onStartFocus && (
            <IconButton
              icon="lightning"
              label={`Lock In: ${item.title}`}
              size="sm"
              variant="ghost"
              className="!text-[var(--ds-text-primary)]"
              onClick={onStartFocus}
            />
          )}

          <div className="[&_button]:!text-[var(--ds-text-primary)]">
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

      {/* Expandable subtasks dropdown inside the task row */}
      {hasSubtasks && expanded && (
        <div className="flex flex-col gap-1 border-t border-[var(--ds-border-subtle)]/70 bg-[var(--ds-bg-surface-secondary)]/35 py-2.5 pl-11 pr-4">
          {subtasks.map((sub) => (
            <div key={sub.id} className="flex items-center gap-2.5 py-0.5">
              <Checkbox
                checked={sub.done}
                onChange={() => handleToggleSubtask(sub.id)}
                ariaLabel={sub.title}
              />
              <span
                className={`min-w-0 flex-1 text-[13px] leading-snug break-words ${
                  sub.done
                    ? 'line-through text-[var(--ds-text-muted)]'
                    : 'text-[var(--ds-text-secondary)]'
                }`}
              >
                {sub.title}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

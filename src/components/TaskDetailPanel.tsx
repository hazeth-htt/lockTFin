import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  Divider,
  Icon,
  Stack,
  Toggle,
  projectAccentPalette,
} from '../design-system';
import { clampDateKey, formatShortDate } from '../lib/dates';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import type { Phase, Project } from '../types/planner';

interface TaskDetailPanelProps {
  open: boolean;
  item: DailyTaskItem | null;
  project?: Project;
  phase?: Phase;
  todayKey: string;
  onClose: () => void;
  onOpenProjectRoadmap?: (projectId: string, phaseId: string) => void;
  onOpenRebalance?: (projectId: string, phaseId: string) => void;
  // ProjectTask mutations
  onToggleProjectTask: (taskId: string) => void;
  onRenameProjectTask: (taskId: string, title: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onUpdateProjectTaskTime: (taskId: string, scheduledTime: string | null) => void;
  onRescheduleProjectTask: (
    taskId: string,
    newDate: string
  ) => Promise<{ ok: boolean; reason?: 'outside_phase' }>;
  onDeleteProjectTask: (taskId: string) => void;
  // DailyTodo mutations
  onToggleDailyTodo: (todoId: string) => void;
  onRenameDailyTodo: (todoId: string, title: string) => void;
  onUpdateDailyTodoTime: (todoId: string, scheduledTime: string | null) => void;
  onRescheduleDailyTodo: (todoId: string, newDateKey: string) => void;
  onDeleteDailyTodo: (todoId: string) => void;
}

export function TaskDetailPanel({
  open,
  item,
  project,
  phase,
  todayKey,
  onClose,
  onOpenProjectRoadmap,
  onOpenRebalance,
  onToggleProjectTask,
  onRenameProjectTask,
  onToggleProjectTaskMit,
  onUpdateProjectTaskTime,
  onRescheduleProjectTask,
  onDeleteProjectTask,
  onToggleDailyTodo,
  onRenameDailyTodo,
  onUpdateDailyTodoTime,
  onRescheduleDailyTodo,
  onDeleteDailyTodo,
}: TaskDetailPanelProps) {
  const [titleDraft, setTitleDraft] = useState(item?.title ?? '');
  const [dateDraft, setDateDraft] = useState(item?.dateKey ?? todayKey);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!item) return;
    setTitleDraft(item.title);
    setDateDraft(item.dateKey);
    setRescheduleError(null);
    setConfirmDeleteOpen(false);
  }, [item?.key, item?.title, item?.dateKey]);

  if (!open || !item) return null;

  const isDone = item.status === 'done';
  const isOverdue = !isDone && item.dateKey < todayKey;
  const palette = project ? projectAccentPalette[project.color] : null;

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(item.title);
      return;
    }
    if (trimmed === item.title) return;
    if (item.type === 'project_task') {
      onRenameProjectTask(item.task.id, trimmed);
    } else {
      onRenameDailyTodo(item.task.id, trimmed);
    }
  };

  const handleDateChange = async (nextDate: string) => {
    setDateDraft(nextDate);
    setRescheduleError(null);
    if (!nextDate || nextDate === item.dateKey) return;

    if (item.type === 'project_task') {
      const res = await onRescheduleProjectTask(item.task.id, nextDate);
      if (!res.ok) {
        setRescheduleError(
          res.reason === 'outside_phase' && phase
            ? `Ngày phải nằm trong giai đoạn "${phase.title}" (${formatShortDate(
                phase.startDate
              )}–${formatShortDate(phase.endDate)}).`
            : 'Không thể dời sang ngày này.'
        );
      }
    } else {
      onRescheduleDailyTodo(item.task.id, nextDate);
    }
  };

  const validClampedDate =
    item.type === 'project_task' && phase
      ? clampDateKey(dateDraft, phase.startDate, phase.endDate)
      : dateDraft;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title="Chi tiết công việc"
        titleBadge={
          <div className="flex items-center gap-1.5">
            <Badge tone={item.type === 'project_task' ? 'accent' : 'neutral'}>
              {item.type === 'project_task' ? 'Task dự án' : 'Cá nhân'}
            </Badge>
            {isOverdue && (
              <Badge tone="warning" icon="alarm">
                Quá hạn
              </Badge>
            )}
          </div>
        }
        maxWidth="sm"
        footer={
          <div className="flex w-full items-center justify-between">
            <Button
              variant="danger"
              size="sm"
              leftIcon="trash"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Xóa
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Xong
            </Button>
          </div>
        }
      >
        <Stack gap={4}>
          {/* Completion & Editable Title */}
          <div className="flex items-start gap-3">
            <div className="pt-1.5">
              <Checkbox
                checked={isDone}
                onChange={() =>
                  item.type === 'project_task'
                    ? onToggleProjectTask(item.task.id)
                    : onToggleDailyTodo(item.task.id)
                }
                ariaLabel={isDone ? 'Mở lại công việc' : 'Hoàn thành công việc'}
              />
            </div>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitTitle();
                    (e.target as HTMLInputElement).blur();
                  } else if (e.key === 'Escape') {
                    setTitleDraft(item.title);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                aria-label="Tên công việc"
                className={`w-full rounded-[10px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 py-1.5 text-[15px] font-semibold focus:border-[var(--ds-accent-primary)] focus:bg-[var(--ds-bg-surface)] focus:outline-none ${
                  isDone
                    ? 'line-through text-[var(--ds-text-muted)]'
                    : 'text-[var(--ds-text-primary)]'
                }`}
              />
            </div>
          </div>

          {/* Project & Phase Navigation (ProjectTask only) */}
          {item.type === 'project_task' && project && (
            <div className="flex flex-col gap-2 rounded-[16px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  {palette && (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: palette.dot }}
                    />
                  )}
                  <span className="truncate text-[14px] font-semibold text-[var(--ds-text-primary)]">
                    {project.title}
                  </span>
                </div>

                {onOpenProjectRoadmap && (
                  <Button
                    variant="ghost"
                    size="sm"
                    rightIcon="arrow-right"
                    onClick={() => onOpenProjectRoadmap(project.id, item.task.phaseId)}
                  >
                    Lộ trình
                  </Button>
                )}
              </div>

              {phase && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ds-text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="layers" size="xs" tone="muted" />
                    <span>{phase.title}</span>
                  </span>
                  <span className="tabular-nums text-[var(--ds-text-muted)]">
                    {formatShortDate(phase.startDate)} – {formatShortDate(phase.endDate)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Scheduled Date */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Ngày thực hiện
              </label>
              {item.type === 'project_task' && phase && (
                <span className="text-[11px] tabular-nums text-[var(--ds-text-muted)]">
                  Phạm vi GĐ: {formatShortDate(phase.startDate)} – {formatShortDate(phase.endDate)}
                </span>
              )}
            </div>
            <input
              type="date"
              value={dateDraft}
              onChange={(e) => void handleDateChange(e.target.value)}
              className="h-10 w-full rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[14px] text-[var(--ds-text-primary)] focus:border-[var(--ds-accent-primary)] focus:outline-none"
            />

            {rescheduleError && (
              <div className="flex flex-col gap-2 rounded-[12px] bg-[var(--ds-status-warning-soft)] p-3 text-[12px] text-[var(--ds-status-warning)]">
                <p className="font-medium">{rescheduleError}</p>
                {item.type === 'project_task' && phase && (
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleDateChange(validClampedDate)}
                    >
                      Dùng {formatShortDate(validClampedDate)}
                    </Button>
                    {onOpenProjectRoadmap && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenProjectRoadmap(item.task.projectId, phase.id)}
                      >
                        Mở giai đoạn
                      </Button>
                    )}
                    {onOpenRebalance && (
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => onOpenRebalance(item.task.projectId, phase.id)}
                      >
                        Cân chỉnh GĐ
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Scheduled Time */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
              Giờ nhắc (tùy chọn)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={item.scheduledTime || ''}
                onChange={(e) => {
                  const next = e.target.value || null;
                  if (item.type === 'project_task') {
                    onUpdateProjectTaskTime(item.task.id, next);
                  } else {
                    onUpdateDailyTodoTime(item.task.id, next);
                  }
                }}
                className="h-10 flex-1 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[14px] text-[var(--ds-text-primary)] focus:border-[var(--ds-accent-primary)] focus:outline-none"
              />
              {item.scheduledTime && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    item.type === 'project_task'
                      ? onUpdateProjectTaskTime(item.task.id, null)
                      : onUpdateDailyTodoTime(item.task.id, null)
                  }
                >
                  Xóa giờ
                </Button>
              )}
            </div>
          </div>

          {/* ProjectTask-only attributes */}
          {item.type === 'project_task' && (
            <>
              <Divider />
              <div className="rounded-[12px] border border-[var(--ds-border-default)] px-3.5 py-2.5">
                <Toggle
                  checked={item.task.isMit}
                  onChange={() => onToggleProjectTaskMit(item.task.id)}
                  label="Việc quan trọng nhất (MIT)"
                  description="Hiển thị ưu tiên ở đầu danh sách trong ngày"
                />
              </div>

              {item.task.slipCount > 0 && (
                <div className="flex items-center justify-between rounded-[12px] bg-[var(--ds-bg-surface-secondary)] px-3.5 py-2 text-[12px] text-[var(--ds-text-secondary)]">
                  <span>Số lần dời sang ngày muộn hơn</span>
                  <Badge tone="warning">{item.task.slipCount} lần</Badge>
                </div>
              )}
            </>
          )}
        </Stack>
      </Dialog>

      {/* Stacked Pop-up: Confirm Delete Task */}
      <Dialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Xóa công việc?"
        maxWidth="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDeleteOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (item.type === 'project_task') {
                  onDeleteProjectTask(item.task.id);
                } else {
                  onDeleteDailyTodo(item.task.id);
                }
                setConfirmDeleteOpen(false);
                onClose();
              }}
            >
              Xóa công việc
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--ds-text-secondary)]">
          Bạn có chắc muốn xóa <strong className="text-[var(--ds-text-primary)]">{item.title}</strong>?
        </p>
      </Dialog>
    </>
  );
}

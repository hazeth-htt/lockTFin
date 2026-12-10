import { useEffect, useId, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  DatePicker,
  Dialog,
  Divider,
  Icon,
  IconButton,
  Stack,
  Textarea,
  TimePicker,
  Toggle,
  projectAccentPalette,
} from '../design-system';
import { formatShortDate } from '../lib/dates';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import { triggerHaptic } from '../lib/haptics';
import {
  deleteTaskExtras,
  getTaskExtras,
  saveTaskExtras,
  type SubtaskItem,
} from '../lib/taskExtras';
import type { Phase, Project } from '../types/planner';

interface TaskDetailPanelProps {
  open: boolean;
  userId: string | null;
  item: DailyTaskItem | null;
  project?: Project;
  phase?: Phase;
  todayKey: string;
  onClose: () => void;
  onOpenProject?: (projectId: string, phaseId: string) => void;
  // ProjectTask mutations
  onToggleProjectTask: (taskId: string) => void;
  onRenameProjectTask: (taskId: string, title: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onUpdateProjectTaskTime: (taskId: string, scheduledTime: string | null) => void;
  onRescheduleProjectTask: (
    taskId: string,
    newDate: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProjectTask: (taskId: string) => void;
  // DailyTodo mutations
  onToggleDailyTodo: (todoId: string) => void;
  onRenameDailyTodo: (todoId: string, title: string) => void;
  onUpdateDailyTodoTime: (todoId: string, scheduledTime: string | null) => void;
  onRescheduleDailyTodo: (
    todoId: string,
    newDateKey: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteDailyTodo: (todoId: string) => void;
}

export function TaskDetailPanel({
  open,
  userId,
  item,
  project,
  phase,
  todayKey,
  onClose,
  onOpenProject,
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
  const titleInputId = useId();
  const dateInputId = useId();
  const timeInputId = useId();
  const [titleDraft, setTitleDraft] = useState(item?.title ?? '');
  const [dateDraft, setDateDraft] = useState(item?.dateKey ?? todayKey);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    if (!item) return;
    setTitleDraft(item.title);
    setRescheduleError(null);
    setConfirmDeleteOpen(false);
    const extras = getTaskExtras(userId, item.key);
    setNotesDraft(extras.notes);
    setSubtasks(extras.subtasks);
    setNewSubtask('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.key, userId]);

  useEffect(() => {
    if (!item) return;
    setDateDraft(item.dateKey);
  }, [item?.key, item?.dateKey]);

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
        setDateDraft(item.dateKey);
        setRescheduleError(res.error || 'Không thể dời sang ngày này.');
      }
    } else {
      const res = await onRescheduleDailyTodo(item.task.id, nextDate);
      if (!res.ok) {
        setDateDraft(item.dateKey);
        setRescheduleError(res.error || 'Không thể dời sang ngày này.');
      }
    }
  };

  const isDateOutsidePhase = Boolean(
    item.type === 'project_task' &&
      phase &&
      (dateDraft < phase.startDate || dateDraft > phase.endDate)
  );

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
        mobileSheet
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              leftIcon="trash"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Xóa
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant={isDone ? 'soft' : 'secondary'}
                size="sm"
                leftIcon={isDone ? 'refresh' : 'check'}
                onClick={() => {
                  triggerHaptic(isDone ? 'light' : 'success');
                  if (item.type === 'project_task') {
                    onToggleProjectTask(item.task.id);
                  } else {
                    onToggleDailyTodo(item.task.id);
                  }
                }}
              >
                {isDone ? 'Mở lại' : 'Hoàn thành'}
              </Button>
              <Button variant="primary" size="sm" onClick={onClose}>
                Xong
              </Button>
            </div>
          </div>
        }
      >
        <Stack gap={4}>
          {/* Editable Title */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={titleInputId}
              className="text-[12px] font-medium text-[var(--ds-text-secondary)]"
            >
              Nhiệm vụ
            </label>
            <input
              id={titleInputId}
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
              aria-label="Nhiệm vụ"
              className={`w-full rounded-[10px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 py-1.5 text-[15px] font-semibold focus:border-[var(--ds-accent-primary)] focus:bg-[var(--ds-bg-surface)] focus:outline-none ${
                isDone
                  ? 'line-through text-[var(--ds-text-muted)]'
                  : 'text-[var(--ds-text-primary)]'
              }`}
            />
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

                {onOpenProject && (
                  <Button
                    variant="ghost"
                    size="sm"
                    rightIcon="arrow-right"
                    onClick={() => onOpenProject(project.id, item.task.phaseId)}
                  >
                    Mở dự án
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
              <label
                htmlFor={dateInputId}
                className="text-[12px] font-medium text-[var(--ds-text-secondary)]"
              >
                Ngày thực hiện
              </label>
              {item.type === 'project_task' && phase && (
                <span className="text-[11px] tabular-nums text-[var(--ds-text-muted)]">
                  Dự kiến: {formatShortDate(phase.startDate)} – {formatShortDate(phase.endDate)}
                </span>
              )}
            </div>
            <DatePicker
              id={dateInputId}
              aria-label="Ngày thực hiện"
              disabled={isDone}
              value={dateDraft}
              onChange={(nextDate) => void handleDateChange(nextDate)}
              className="w-full"
            />
            {isDone && (
              <p className="text-[11px] text-[var(--ds-text-muted)]">
                Mở lại công việc nếu bạn muốn thay đổi ngày thực hiện.
              </p>
            )}

            {isDateOutsidePhase && phase && !rescheduleError && (
              <p className="rounded-[10px] bg-[var(--ds-bg-surface-secondary)] px-3 py-2 text-[12px] text-[var(--ds-text-secondary)]">
                Công việc được thực hiện ngoài mốc dự kiến ({formatShortDate(phase.startDate)}–{formatShortDate(phase.endDate)}) nhưng vẫn thuộc giai đoạn "{phase.title}".
              </p>
            )}

            {rescheduleError && (
              <div
                role="alert"
                className="rounded-[12px] bg-[var(--ds-status-danger-soft)] p-3 text-[12px] font-medium text-[var(--ds-status-danger)]"
              >
                {rescheduleError}
              </div>
            )}
          </div>

          {/* Scheduled Time */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={timeInputId}
              className="text-[12px] font-medium text-[var(--ds-text-secondary)]"
            >
              Giờ
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <TimePicker
                  id={timeInputId}
                  aria-label="Giờ"
                  value={item.scheduledTime || ''}
                  onChange={(nextVal) => {
                    const next = nextVal || null;
                    if (item.type === 'project_task') {
                      onUpdateProjectTaskTime(item.task.id, next);
                    } else {
                      onUpdateDailyTodoTime(item.task.id, next);
                    }
                  }}
                  className="w-full"
                />
              </div>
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
                  className="w-full"
                  checked={item.task.isMit}
                  onChange={() => onToggleProjectTaskMit(item.task.id)}
                  label="Việc quan trọng nhất (MIT)"
                  description="Hiển thị ưu tiên ở đầu danh sách trong ngày"
                />
              </div>
            </>
          )}

          {/* Subtasks (Checklist) */}
          <Divider />
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Checklist
              </span>
              {subtasks.length > 0 && (
                <span className="text-[11px] font-medium tabular-nums text-[var(--ds-text-muted)]">
                  {subtasks.filter((s) => s.done).length}/{subtasks.length}
                </span>
              )}
            </div>

            {subtasks.length > 0 && (
              <div className="flex flex-col gap-1">
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-2 rounded-[10px] bg-[var(--ds-bg-inset)]/60 px-2.5 py-1.5"
                  >
                    <Checkbox
                      checked={sub.done}
                      onChange={() => {
                        triggerHaptic('light');
                        const next = subtasks.map((s) =>
                          s.id === sub.id ? { ...s, done: !s.done } : s
                        );
                        setSubtasks(next);
                        saveTaskExtras(userId, item.key, { notes: notesDraft, subtasks: next });
                      }}
                    />
                    <span
                      className={`min-w-0 flex-1 truncate text-[13px] ${
                        sub.done
                          ? 'line-through text-[var(--ds-text-muted)]'
                          : 'text-[var(--ds-text-primary)]'
                      }`}
                    >
                      {sub.title}
                    </span>
                    <IconButton
                      icon="close"
                      label={`Xóa mục ${sub.title}`}
                      size="sm"
                      onClick={() => {
                        const next = subtasks.filter((s) => s.id !== sub.id);
                        setSubtasks(next);
                        saveTaskExtras(userId, item.key, { notes: notesDraft, subtasks: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const trimmed = newSubtask.trim();
                    if (!trimmed) return;
                    const next: SubtaskItem[] = [
                      ...subtasks,
                      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed, done: false },
                    ];
                    setSubtasks(next);
                    setNewSubtask('');
                    saveTaskExtras(userId, item.key, { notes: notesDraft, subtasks: next });
                  }
                }}
                placeholder="Thêm bước nhỏ..."
                aria-label="Thêm bước nhỏ"
                className="ds-transition-fast h-9 min-w-0 flex-1 rounded-[10px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-inset)] px-3 text-[13px] text-[var(--ds-text-primary)] placeholder:text-[var(--ds-text-placeholder)] focus:border-[var(--ds-focus-ring)] focus:outline-none"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={!newSubtask.trim()}
                onClick={() => {
                  const trimmed = newSubtask.trim();
                  if (!trimmed) return;
                  const next: SubtaskItem[] = [
                    ...subtasks,
                    { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed, done: false },
                  ];
                  setSubtasks(next);
                  setNewSubtask('');
                  saveTaskExtras(userId, item.key, { notes: notesDraft, subtasks: next });
                }}
              >
                Thêm
              </Button>
            </div>
          </div>

          {/* Notes */}
          <Textarea
            label="Ghi chú"
            rows={3}
            value={notesDraft}
            onChange={(e) => {
              const nextNotes = e.target.value;
              setNotesDraft(nextNotes);
              saveTaskExtras(userId, item.key, { notes: nextNotes, subtasks });
            }}
            placeholder="Link tài liệu, ý chính cần nhớ..."
          />
        </Stack>
      </Dialog>

      {/* Stacked Pop-up: Confirm Delete Task */}
      <Dialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Xóa công việc?"
        maxWidth="sm"
        mobileSheet
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDeleteOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteTaskExtras(userId, item.key);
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

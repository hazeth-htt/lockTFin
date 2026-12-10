import { useEffect, useRef, useState } from 'react';
import {
  Button,
  DatePicker,
  Dialog,
  Icon,
  Select,
  Stack,
  TextInput,
  TimePicker,
} from '../design-system';
import {
  formatShortDate,
  generateRecurringDates,
  type RecurrenceRule,
} from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import type { Phase, Project } from '../types/planner';

interface QuickAddModalProps {
  open: boolean;
  defaultDateKey: string;
  initialProjectId?: string;
  initialPhaseId?: string;
  projects: Project[];
  phases: Phase[];
  onClose: () => void;
  onAddDailyTodo: (
    dateKey: string,
    title: string,
    scheduledTime: string | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onAddProjectTask: (
    projectId: string,
    phaseId: string,
    title: string,
    scheduledDate: string,
    options?: { scheduledTime?: string | null; isMit?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function QuickAddModal({
  open,
  defaultDateKey,
  initialProjectId = '',
  initialPhaseId = '',
  projects,
  phases,
  onClose,
  onAddDailyTodo,
  onAddProjectTask,
}: QuickAddModalProps) {
  const activeProjects = projects.filter((p) => p.status === 'active');
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(initialProjectId);
  const [phaseId, setPhaseId] = useState(initialPhaseId);
  const [scheduledDate, setScheduledDate] = useState(defaultDateKey);
  const [scheduledTime, setScheduledTime] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceRule>('none');
  const [isMit, setIsMit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setProjectId(initialProjectId);
    setPhaseId(initialPhaseId);
    setErrorMsg(null);
    setScheduledDate(defaultDateKey);
    setRecurrence('none');

    window.setTimeout(() => {
      const input = formRef.current?.querySelector('input[type="text"]') as HTMLInputElement | null;
      input?.focus();
    }, 20);
  }, [open, defaultDateKey, initialProjectId, initialPhaseId]);

  const projectPhases = projectId
    ? phases
        .filter((ph) => ph.projectId === projectId)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate))
    : [];

  // Auto-select Phase only when there is exactly one candidate
  const effectivePhaseId =
    phaseId || (projectPhases.length === 1 ? projectPhases[0].id : '');
  const selectedPhase = projectPhases.find((ph) => ph.id === effectivePhaseId) ?? null;

  const isAssignedToProject = Boolean(projectId);
  const dateOutsidePhase = Boolean(
    selectedPhase &&
      (scheduledDate < selectedPhase.startDate || scheduledDate > selectedPhase.endDate)
  );

  const canSubmit =
    Boolean(title.trim()) &&
    !busy &&
    (!isAssignedToProject || Boolean(selectedPhase));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const targetDates = generateRecurringDates(
        scheduledDate || defaultDateKey,
        recurrence
      );

      for (const dateKey of targetDates) {
        const res = !isAssignedToProject
          ? await onAddDailyTodo(dateKey, title, scheduledTime || null)
          : selectedPhase
            ? await onAddProjectTask(projectId, selectedPhase.id, title, dateKey, {
                scheduledTime: scheduledTime || null,
                isMit,
              })
            : { ok: false, error: 'Chưa chọn giai đoạn hợp lệ.' };

        if (!res.ok) {
          setErrorMsg(res.error || 'Không thể lưu công việc.');
          return;
        }
      }

      triggerHaptic('success');
      setTitle('');
      setProjectId('');
      setPhaseId('');
      setScheduledTime('');
      setRecurrence('none');
      setIsMit(false);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Thêm công việc"
      maxWidth="sm"
      mobileSheet
    >
      <form ref={formRef} onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="Nội dung công việc"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Nhập việc cần làm..."
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Dự án"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setPhaseId('');
              }}
              options={[
                { value: '', label: '(Không)' },
                ...activeProjects.map((p) => ({
                  value: p.id,
                  label: p.title,
                })),
              ]}
            />

            {isAssignedToProject && (
              <Select
                label="Giai đoạn"
                value={effectivePhaseId}
                placeholder={
                  projectPhases.length === 0 ? 'Chưa có giai đoạn' : 'Chọn giai đoạn...'
                }
                onChange={(e) => setPhaseId(e.target.value)}
                options={projectPhases.map((ph) => ({
                  value: ph.id,
                  label: ph.title,
                }))}
              />
            )}
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                  Ngày
                </label>
                {selectedPhase && (
                  <span className="text-[11px] tabular-nums text-[var(--ds-text-muted)]">
                    ({formatShortDate(selectedPhase.startDate)}–{formatShortDate(selectedPhase.endDate)})
                  </span>
                )}
              </div>
              <DatePicker
                aria-label="Ngày"
                value={scheduledDate}
                onChange={setScheduledDate}
                className="min-w-[144px]"
              />
            </div>

            <TimePicker
              label="Giờ"
              value={scheduledTime}
              onChange={setScheduledTime}
              className="min-w-[116px]"
            />

            <div className="min-w-[148px] flex-1">
              <Select
                label="Lặp lại"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
                options={[
                  { value: 'none', label: 'Không lặp' },
                  { value: 'daily', label: 'Hằng ngày (7 ngày)' },
                  { value: 'weekdays', label: 'Thứ 2 – Thứ 6' },
                  { value: 'weekly', label: 'Hằng tuần (4 tuần)' },
                ]}
              />
            </div>

            {isAssignedToProject && (
              <button
                type="button"
                aria-pressed={isMit}
                onClick={() => setIsMit((v) => !v)}
                className={`ds-transition-fast inline-flex h-9 items-center gap-1.5 rounded-[12px] border px-3 text-[13px] font-medium cursor-pointer ${
                  isMit
                    ? 'border-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)]'
                    : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
                }`}
              >
                <Icon name={isMit ? 'star-fill' : 'star'} size="sm" />
                <span>MIT</span>
              </button>
            )}
          </div>

          {dateOutsidePhase && selectedPhase && (
            <p className="rounded-[10px] bg-[var(--ds-bg-surface-secondary)] px-3 py-2 text-[12px] text-[var(--ds-text-secondary)]">
              Ngày {formatShortDate(scheduledDate)} nằm ngoài mốc dự kiến ({formatShortDate(selectedPhase.startDate)}–{formatShortDate(selectedPhase.endDate)}), công việc vẫn thuộc giai đoạn "{selectedPhase.title}".
            </p>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[10px] bg-[var(--ds-status-danger-soft)] px-3 py-2 text-[12px] font-medium text-[var(--ds-status-danger)]"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!canSubmit} loading={busy}>
              Thêm
            </Button>
          </div>
        </Stack>
      </form>
    </Dialog>
  );
}

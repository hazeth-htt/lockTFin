import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  Icon,
  Select,
  Stack,
  TextInput,
} from '../design-system';
import { clampDateKey, formatShortDate } from '../lib/dates';
import type { Phase, Project } from '../types/planner';

interface QuickAddModalProps {
  open: boolean;
  defaultDateKey: string;
  initialProjectId?: string;
  initialPhaseId?: string;
  projects: Project[];
  phases: Phase[];
  onClose: () => void;
  onAddDailyTodo: (dateKey: string, title: string, scheduledTime: string | null) => Promise<void>;
  onAddProjectTask: (
    projectId: string,
    phaseId: string,
    title: string,
    scheduledDate: string,
    options?: { scheduledTime?: string | null; isMit?: boolean }
  ) => Promise<void>;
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
  const [isMit, setIsMit] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setProjectId(initialProjectId);
    setPhaseId(initialPhaseId);

    if (initialProjectId && initialPhaseId) {
      const targetPhase = phases.find((ph) => ph.id === initialPhaseId);
      setScheduledDate(
        targetPhase
          ? clampDateKey(defaultDateKey, targetPhase.startDate, targetPhase.endDate)
          : defaultDateKey
      );
    } else {
      setScheduledDate(defaultDateKey);
    }

    window.setTimeout(() => {
      const input = formRef.current?.querySelector('input[type="text"]') as HTMLInputElement | null;
      input?.focus();
    }, 20);
  }, [open, defaultDateKey, initialProjectId, initialPhaseId, phases]);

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
  const suggestedValidDate = selectedPhase
    ? clampDateKey(scheduledDate, selectedPhase.startDate, selectedPhase.endDate)
    : scheduledDate;

  const canSubmit =
    Boolean(title.trim()) &&
    (!isAssignedToProject || (Boolean(selectedPhase) && !dateOutsidePhase));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    if (!isAssignedToProject) {
      await onAddDailyTodo(scheduledDate || defaultDateKey, title, scheduledTime || null);
    } else if (selectedPhase) {
      await onAddProjectTask(projectId, selectedPhase.id, title, scheduledDate, {
        scheduledTime: scheduledTime || null,
        isMit,
      });
    }

    setTitle('');
    setProjectId('');
    setPhaseId('');
    setScheduledTime('');
    setIsMit(false);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Thêm công việc"
      titleBadge={
        <kbd className="rounded-[6px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ds-text-muted)]">
          ⌘K
        </kbd>
      }
      maxWidth="sm"
    >
      <form ref={formRef} onSubmit={handleSubmit}>
        <Stack gap={4}>
          <TextInput
            label="Nội dung công việc"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập việc cần làm..."
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Gán vào dự án (tùy chọn)"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setPhaseId('');
              }}
              options={[
                { value: '', label: 'Không thuộc dự án' },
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
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="h-9 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[13px] text-[var(--ds-text-primary)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Giờ nhắc
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="h-9 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[13px] text-[var(--ds-text-primary)]"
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
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--ds-status-warning-soft)] px-3 py-2 text-[12px] text-[var(--ds-status-warning)]">
              <span>
                Ngày {formatShortDate(scheduledDate)} ngoài phạm vi giai đoạn.
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setScheduledDate(suggestedValidDate)}
              >
                Dùng {formatShortDate(suggestedValidDate)}
              </Button>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!canSubmit}>
              Thêm
            </Button>
          </div>
        </Stack>
      </form>
    </Dialog>
  );
}

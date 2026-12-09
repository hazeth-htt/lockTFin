import { useEffect, useRef, useState } from 'react';
import { Button, DatePicker, Icon, IconButton, Select, TimePicker } from '../design-system';
import { formatShortDate } from '../lib/dates';
import type { TaskSourceFilter } from '../lib/dailyViewModel';
import type { Phase, Project } from '../types/planner';

interface QuickAddComposerProps {
  defaultDateKey: string;
  projects: Project[];
  phases: Phase[];
  activeFilter: TaskSourceFilter;
  lockedProjectPhase?: {
    projectId: string;
    phaseId: string;
  };
  placeholder?: string;
  onSwitchFilter?: (next: TaskSourceFilter) => void;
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
  onTaskCreated?: () => void;
}

export function QuickAddComposer({
  defaultDateKey,
  projects,
  phases,
  activeFilter,
  lockedProjectPhase,
  placeholder = 'Thêm công việc...',
  onSwitchFilter,
  onAddDailyTodo,
  onAddProjectTask,
  onTaskCreated,
}: QuickAddComposerProps) {
  const [title, setTitle] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [taskDate, setTaskDate] = useState(defaultDateKey);
  const [scheduledTime, setScheduledTime] = useState('');
  const [projectId, setProjectId] = useState(lockedProjectPhase?.projectId ?? '');
  const [phaseId, setPhaseId] = useState(lockedProjectPhase?.phaseId ?? '');
  const [isMit, setIsMit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeProjects = projects.filter((p) => p.status === 'active');

  useEffect(() => {
    setTaskDate(defaultDateKey);
  }, [defaultDateKey]);

  useEffect(() => {
    if (lockedProjectPhase) {
      setProjectId(lockedProjectPhase.projectId);
      setPhaseId(lockedProjectPhase.phaseId);
    }
  }, [lockedProjectPhase?.projectId, lockedProjectPhase?.phaseId]);

  const effectiveProjectId = lockedProjectPhase ? lockedProjectPhase.projectId : projectId;

  const projectPhases = effectiveProjectId
    ? phases
        .filter((ph) => ph.projectId === effectiveProjectId)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate))
    : [];

  // Auto-select Phase only when there is exactly one candidate
  const effectivePhaseId = lockedProjectPhase
    ? lockedProjectPhase.phaseId
    : phaseId || (projectPhases.length === 1 ? projectPhases[0].id : '');
  const selectedPhase = projectPhases.find((ph) => ph.id === effectivePhaseId) ?? null;

  const isProjectMode = Boolean(effectiveProjectId);
  const dateOutsidePhase = Boolean(
    selectedPhase && (taskDate < selectedPhase.startDate || taskDate > selectedPhase.endDate)
  );

  const canSubmit =
    Boolean(title.trim()) &&
    !busy &&
    (!isProjectMode || Boolean(selectedPhase));

  const handleCancel = () => {
    setTitle('');
    setScheduledTime('');
    if (!lockedProjectPhase) {
      setProjectId('');
      setPhaseId('');
    }
    setIsMit(false);
    setTaskDate(defaultDateKey);
    setErrorMsg(null);
    setShowOptions(false);
    inputRef.current?.blur();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = !isProjectMode
        ? await onAddDailyTodo(taskDate, title, scheduledTime || null)
        : selectedPhase
          ? await onAddProjectTask(effectiveProjectId, selectedPhase.id, title, taskDate, {
              scheduledTime: scheduledTime || null,
              isMit,
            })
          : { ok: false, error: 'Chưa chọn giai đoạn hợp lệ.' };

      if (!res.ok) {
        // Preserve draft content when saving fails
        setErrorMsg(res.error || 'Không thể lưu công việc.');
        return;
      }

      if (activeFilter === 'project' && !isProjectMode && onSwitchFilter) {
        onSwitchFilter('all');
      } else if (activeFilter === 'daily' && isProjectMode && onSwitchFilter) {
        onSwitchFilter('all');
      }

      setTitle('');
      setScheduledTime('');
      setIsMit(false);
      onTaskCreated?.();
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          handleCancel();
        }
      }}
      className="shrink-0 border-t border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] focus-within:ring-2 focus-within:ring-inset focus-within:ring-[var(--ds-focus-ring)]/25"
    >
      {/* Compact Persistent Composer Bar (48px) */}
      <div className="flex min-h-[48px] items-center gap-2 px-3 py-1.5">
        <span className="inline-flex shrink-0 text-[var(--ds-text-muted)]">
          <Icon name="add" size="sm" />
        </span>

        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-8 min-w-0 flex-1 bg-transparent text-[14px] text-[var(--ds-text-primary)] placeholder:text-[var(--ds-text-placeholder)] focus:outline-none"
        />

        <div className="flex shrink-0 items-center gap-1.5">
          {!lockedProjectPhase && projectId && (
            <span className="hidden sm:inline-flex items-center rounded-full bg-[var(--ds-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--ds-accent-text)]">
              {activeProjects.find((p) => p.id === projectId)?.title ?? 'Dự án'}
            </span>
          )}

          <IconButton
            icon="sliders"
            label={showOptions ? 'Ẩn tuỳ chọn' : 'Mở tuỳ chọn (Ngày, Giờ, MIT)'}
            size="sm"
            active={
              showOptions ||
              (!lockedProjectPhase && isProjectMode) ||
              Boolean(scheduledTime) ||
              isMit ||
              taskDate !== defaultDateKey
            }
            onClick={() => setShowOptions((v) => !v)}
          />

          {title.trim() ? (
            <Button type="submit" variant="primary" size="sm" disabled={!canSubmit} loading={busy}>
              Thêm
            </Button>
          ) : null}
        </div>
      </div>

      {/* Expandable Optional Fields (only when requested) */}
      {showOptions && (
        <div className="flex flex-col gap-2 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface-secondary)]/65 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <DatePicker
              aria-label="Ngày thực hiện"
              size="sm"
              value={taskDate}
              onChange={setTaskDate}
            />

            <TimePicker
              aria-label="Giờ"
              size="sm"
              value={scheduledTime}
              onChange={setScheduledTime}
            />

            {!lockedProjectPhase && (
              <div className="min-w-[160px] flex-1">
                <Select
                  aria-label="Dự án"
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
              </div>
            )}

            {lockedProjectPhase && (
              <button
                type="button"
                aria-pressed={isMit}
                onClick={() => setIsMit((v) => !v)}
                className={`ds-transition-fast inline-flex h-8 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium cursor-pointer ${
                  isMit
                    ? 'border-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)]'
                    : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
                }`}
              >
                <Icon name={isMit ? 'star-fill' : 'star'} size="sm" />
                <span>MIT</span>
              </button>
            )}
          </div>

          {!lockedProjectPhase && isProjectMode && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[180px] flex-1">
                <Select
                  aria-label="Chọn giai đoạn"
                  value={effectivePhaseId}
                  placeholder={
                    projectPhases.length === 0 ? 'Dự án chưa có giai đoạn' : 'Chọn giai đoạn...'
                  }
                  onChange={(e) => setPhaseId(e.target.value)}
                  options={projectPhases.map((ph) => ({
                    value: ph.id,
                    label: `${ph.title} (${formatShortDate(ph.startDate)}–${formatShortDate(ph.endDate)})`,
                  }))}
                />
              </div>

              <button
                type="button"
                aria-pressed={isMit}
                onClick={() => setIsMit((v) => !v)}
                className={`ds-transition-fast inline-flex h-10 items-center gap-1.5 rounded-[12px] border px-3 text-[12px] font-medium cursor-pointer ${
                  isMit
                    ? 'border-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)] text-[var(--ds-accent-text)]'
                    : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
                }`}
              >
                <Icon name={isMit ? 'star-fill' : 'star'} size="sm" />
                <span>MIT</span>
              </button>
            </div>
          )}

          {!lockedProjectPhase && isProjectMode && projectPhases.length === 0 && (
            <p className="rounded-[10px] bg-[var(--ds-status-warning-soft)] px-2.5 py-1.5 text-[12px] text-[var(--ds-status-warning)]">
              Dự án này chưa có giai đoạn nào. Hãy mở dự án để thêm giai đoạn trước khi gán việc.
            </p>
          )}

          {dateOutsidePhase && selectedPhase && (
            <p className="rounded-[10px] bg-[var(--ds-bg-surface)] px-2.5 py-1.5 text-[12px] text-[var(--ds-text-secondary)]">
              Ngày {formatShortDate(taskDate)} nằm ngoài mốc dự kiến của giai đoạn "{selectedPhase.title}" (
              {formatShortDate(selectedPhase.startDate)}–{formatShortDate(selectedPhase.endDate)}), nhưng công việc vẫn thuộc giai đoạn này.
            </p>
          )}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="border-t border-[var(--ds-status-danger)]/20 bg-[var(--ds-status-danger-soft)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ds-status-danger)]"
        >
          {errorMsg}
        </div>
      )}
    </form>
  );
}

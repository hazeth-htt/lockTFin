import { useState } from 'react';
import { Badge, Button, Dialog, Icon, Stack } from '../design-system';
import { formatShortDate, getPhaseWorkloadDensity, rebalancePhases } from '../lib/dates';
import type { Phase, Project, ProjectTask, RebalanceMode } from '../types/planner';

interface PhaseRebalanceModalProps {
  open: boolean;
  project: Project | null;
  targetPhase: Phase | null;
  allPhases: Phase[];
  allTasks: ProjectTask[];
  todayKey: string;
  onClose: () => void;
  onConfirm: (targetPhaseId: string, extendDays: number, mode: RebalanceMode) => Promise<void>;
}

const PRESET_DAYS = [2, 3, 5, 7];

export function PhaseRebalanceModal({
  open,
  project,
  targetPhase,
  allPhases,
  allTasks,
  todayKey,
  onClose,
  onConfirm,
}: PhaseRebalanceModalProps) {
  const [extendDays, setExtendDays] = useState(3);
  const [mode, setMode] = useState<RebalanceMode>('ripple');
  const [busy, setBusy] = useState(false);

  if (!open || !project || !targetPhase) return null;

  const preview = rebalancePhases(allPhases, allTasks, targetPhase.id, extendDays, mode);
  const previewProjectPhases = preview.phases
    .filter((p) => p.projectId === project.id)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));
  const oldPhaseMap = new Map(allPhases.map((p) => [p.id, p]));

  const handleApply = async () => {
    if (!preview.ok) return;
    setBusy(true);
    try {
      await onConfirm(targetPhase.id, extendDays, mode);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Cân chỉnh Giai đoạn"
      titleBadge={<Badge tone="neutral">{project.title}</Badge>}
      maxWidth="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            disabled={!preview.ok}
            loading={busy}
            onClick={handleApply}
          >
            Áp dụng cân chỉnh
          </Button>
        </>
      }
    >
      <Stack gap={4}>
        <div>
          <label className="mb-2 block text-[13px] font-medium text-[var(--ds-text-primary)]">
            Nới thêm thời gian cho "{targetPhase.title}"
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setExtendDays(d)}
                className={`ds-transition-fast rounded-full px-3.5 py-1.5 text-[13px] font-medium cursor-pointer ${
                  extendDays === d
                    ? 'bg-[var(--ds-accent-strong)] text-[var(--ds-accent-foreground)]'
                    : 'bg-[var(--ds-bg-surface-secondary)] text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
                }`}
              >
                +{d} ngày
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-[13px] text-[var(--ds-text-secondary)]">
              <span>Tùy chỉnh</span>
              <input
                type="number"
                min={1}
                max={60}
                value={extendDays}
                onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value) || 1))}
                className="h-9 w-16 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-2 text-center text-[13px] font-medium text-[var(--ds-text-primary)]"
              />
              <span>ngày</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode('ripple')}
            className={`ds-transition-fast flex flex-col gap-2.5 rounded-[16px] border p-4 text-left cursor-pointer ${
              mode === 'ripple'
                ? 'border-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)]'
                : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] hover:border-[var(--ds-border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-[var(--ds-text-primary)]">
                Tịnh tiến dây chuyền
              </p>
              <Badge tone={mode === 'ripple' ? 'accent' : 'neutral'}>Giữ độ dài</Badge>
            </div>
            {/* Mini Timeline Visual: Ripple shifts GĐ1 and GĐ2 right */}
            <div className="flex items-center gap-1.5 py-1" aria-hidden="true">
              <span className="h-2.5 w-16 rounded-full bg-[var(--ds-accent-primary)]" />
              <Icon name="arrow-right" size="xs" tone="accent" />
              <span className="h-2.5 w-14 rounded-full bg-[var(--ds-text-muted)]/45" />
              <Icon name="arrow-right" size="xs" tone="muted" />
            </div>
            <p className="text-[12px] text-[var(--ds-text-secondary)]">
              Đẩy toàn bộ giai đoạn sau lùi tương ứng
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode('absorb')}
            className={`ds-transition-fast flex flex-col gap-2.5 rounded-[16px] border p-4 text-left cursor-pointer ${
              mode === 'absorb'
                ? 'border-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)]'
                : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] hover:border-[var(--ds-border-strong)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-[var(--ds-text-primary)]">
                Hấp thụ vào GĐ kế
              </p>
              <Badge tone={mode === 'absorb' ? 'accent' : 'neutral'}>Giữ hạn cuối</Badge>
            </div>
            {/* Mini Timeline Visual: Absorb extends GĐ1 and trims start of GĐ2 up to fixed deadline */}
            <div className="flex items-center gap-1.5 py-1" aria-hidden="true">
              <span className="h-2.5 w-20 rounded-full bg-[var(--ds-accent-primary)]" />
              <span className="h-2.5 w-10 rounded-full bg-[var(--ds-text-muted)]/45" />
              <span className="h-4 w-0.5 rounded-full bg-[var(--ds-text-primary)]/50" />
            </div>
            <p className="text-[12px] text-[var(--ds-text-secondary)]">
              Thu hẹp phần đầu GĐ sau, giữ nguyên ngày kết thúc
            </p>
          </button>
        </div>

        {!preview.ok && preview.error && (
          <div className="flex items-start gap-2.5 rounded-[12px] bg-[var(--ds-status-danger-soft)] p-3.5 text-[13px] text-[var(--ds-status-danger)]">
            <Icon name="info" size="sm" className="mt-0.5 shrink-0" />
            <p className="font-medium">{preview.error}</p>
          </div>
        )}

        <div className="rounded-[16px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] p-4">
          <p className="mb-3 text-[12px] font-medium text-[var(--ds-text-muted)]">
            Xem trước lịch các giai đoạn
          </p>
          <div className="flex flex-col gap-2">
            {previewProjectPhases.map((nextPh) => {
              const oldPh = oldPhaseMap.get(nextPh.id);
              const changed =
                oldPh && (oldPh.startDate !== nextPh.startDate || oldPh.endDate !== nextPh.endDate);
              const density = getPhaseWorkloadDensity(nextPh, preview.tasks, todayKey);

              return (
                <div
                  key={nextPh.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 ${
                    changed
                      ? 'border-[var(--ds-accent-primary)]/40 bg-[var(--ds-accent-soft)]'
                      : 'border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface)]'
                  }`}
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--ds-text-primary)]">
                      {nextPh.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[var(--ds-text-secondary)]">
                      {changed && oldPh && (
                        <>
                          <span className="line-through opacity-65">
                            {formatShortDate(oldPh.startDate)}–{formatShortDate(oldPh.endDate)}
                          </span>
                          <Icon name="arrow-right" size="xs" tone="accent" />
                        </>
                      )}
                      <span className={changed ? 'font-medium text-[var(--ds-accent-text)]' : ''}>
                        {formatShortDate(nextPh.startDate)} – {formatShortDate(nextPh.endDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge tone="neutral">{density.remainingTasks} task</Badge>
                    <Badge tone={density.isCompressed ? 'warning' : 'neutral'}>
                      {density.tasksPerDay}/ngày
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Stack>
    </Dialog>
  );
}

import { useState } from 'react';
import { AlertTriangle, ArrowRight, SlidersHorizontal, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                Cân chỉnh thời gian Giai đoạn
              </h2>
              <p className="text-[11px] text-zinc-500">
                {project.title} · {targetPhase.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Extend duration */}
          <div>
            <label className="mb-1.5 block font-semibold text-zinc-300">
              Nới thêm thời gian cho "{targetPhase.title}":
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setExtendDays(d)}
                  className={`rounded-lg border px-3 py-1.5 font-semibold transition ${
                    extendDays === d
                      ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  +{d} ngày
                </button>
              ))}
              <label className="ml-auto flex items-center gap-1.5 text-zinc-400">
                Tùy chỉnh:
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={extendDays}
                  onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-center text-zinc-100"
                />
                ngày
              </label>
            </div>
          </div>

          {/* Rebalance Rule selection */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('ripple')}
              className={`rounded-xl border p-3 text-left transition ${
                mode === 'ripple'
                  ? 'border-amber-500/60 bg-amber-500/10'
                  : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
              }`}
            >
              <p className="font-bold text-zinc-100">Kiểu 1 · Tịnh tiến dây chuyền</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                Tự động đẩy các giai đoạn phía sau (và task chưa xong) lùi tương ứng để giữ nguyên độ dài từng giai đoạn.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('absorb')}
              className={`rounded-xl border p-3 text-left transition ${
                mode === 'absorb'
                  ? 'border-sky-500/60 bg-sky-500/10'
                  : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
              }`}
            >
              <p className="font-bold text-zinc-100">Kiểu 2 · Hấp thụ vào GĐ kế</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                Giữ nguyên ngày kết thúc của giai đoạn sau, chỉ thu hẹp phần đầu lại (nếu vẫn còn đủ ngày).
              </p>
            </button>
          </div>

          {!preview.ok && preview.error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>{preview.error}</p>
            </div>
          )}

          {/* Live Preview */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Xem trước lịch các giai đoạn sau khi cân chỉnh
            </p>
            <div className="space-y-2">
              {previewProjectPhases.map((nextPh) => {
                const oldPh = oldPhaseMap.get(nextPh.id);
                const changed =
                  oldPh && (oldPh.startDate !== nextPh.startDate || oldPh.endDate !== nextPh.endDate);
                const density = getPhaseWorkloadDensity(nextPh, preview.tasks, todayKey);

                return (
                  <div
                    key={nextPh.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-2 ${
                      changed
                        ? 'border-amber-500/35 bg-amber-500/5'
                        : 'border-zinc-800/80 bg-zinc-950/60'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-zinc-200">{nextPh.title}</p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                        {changed && oldPh && (
                          <>
                            <span className="line-through opacity-60">
                              {formatShortDate(oldPh.startDate)}–{formatShortDate(oldPh.endDate)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-amber-400" />
                          </>
                        )}
                        <span className={changed ? 'font-semibold text-amber-300' : ''}>
                          {formatShortDate(nextPh.startDate)} – {formatShortDate(nextPh.endDate)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                        density.isCompressed
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {density.remainingTasks} task · {density.tasksPerDay}/ngày
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-800 px-3 py-1.5 font-medium text-zinc-300 hover:bg-zinc-900"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!preview.ok || busy}
              onClick={handleApply}
              className="rounded-lg bg-amber-500 px-4 py-1.5 font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
            >
              Áp dụng cân chỉnh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

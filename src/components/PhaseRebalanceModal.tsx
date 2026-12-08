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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[28px] bg-white p-5 text-zinc-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-orange-600">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-editorial text-2xl leading-none text-zinc-950">
                Cân chỉnh Giai đoạn
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                {project.title} · {targetPhase.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="mb-1.5 block font-bold text-zinc-700">
              Nới thêm thời gian cho "{targetPhase.title}":
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setExtendDays(d)}
                  className={`rounded-full px-3.5 py-1.5 font-bold transition ${
                    extendDays === d
                      ? 'bg-zinc-950 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  +{d} ngày
                </button>
              ))}
              <label className="ml-auto flex items-center gap-1.5 text-zinc-500">
                Tùy chỉnh:
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={extendDays}
                  onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1 text-center font-semibold text-zinc-900"
                />
                ngày
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('ripple')}
              className={`rounded-2xl border p-3.5 text-left transition ${
                mode === 'ripple'
                  ? 'border-zinc-950 bg-orange-50'
                  : 'border-zinc-200 bg-zinc-50 hover:border-zinc-300'
              }`}
            >
              <p className="font-bold text-zinc-950">Kiểu 1 · Tịnh tiến dây chuyền</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Đẩy các giai đoạn phía sau (và task chưa xong) lùi tương ứng để giữ nguyên độ dài từng giai đoạn.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('absorb')}
              className={`rounded-2xl border p-3.5 text-left transition ${
                mode === 'absorb'
                  ? 'border-zinc-950 bg-sky-50'
                  : 'border-zinc-200 bg-zinc-50 hover:border-zinc-300'
              }`}
            >
              <p className="font-bold text-zinc-950">Kiểu 2 · Hấp thụ vào GĐ kế</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                Giữ nguyên ngày kết thúc của giai đoạn sau, chỉ thu hẹp phần đầu lại (nếu đủ ngày).
              </p>
            </button>
          </div>

          {!preview.ok && preview.error && (
            <div className="flex items-start gap-2 rounded-2xl bg-rose-50 p-3 text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <p className="font-medium">{preview.error}</p>
            </div>
          )}

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Xem trước lịch các giai đoạn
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
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      changed ? 'border-orange-300 bg-orange-50' : 'border-zinc-200 bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-zinc-900">{nextPh.title}</p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
                        {changed && oldPh && (
                          <>
                            <span className="line-through opacity-60">
                              {formatShortDate(oldPh.startDate)}–{formatShortDate(oldPh.endDate)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-orange-600" />
                          </>
                        )}
                        <span className={changed ? 'font-bold text-orange-700' : ''}>
                          {formatShortDate(nextPh.startDate)} – {formatShortDate(nextPh.endDate)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        density.isCompressed
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-zinc-100 text-zinc-600'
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
              className="rounded-full px-4 py-1.5 font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!preview.ok || busy}
              onClick={handleApply}
              className="rounded-full bg-zinc-950 px-5 py-1.5 font-bold text-white hover:bg-zinc-800 disabled:opacity-40"
            >
              Áp dụng cân chỉnh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

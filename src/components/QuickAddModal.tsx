import { useEffect, useRef, useState } from 'react';
import { FolderKanban, Sparkles, Star, X } from 'lucide-react';
import { clampDateKey, formatShortDate } from '../lib/dates';
import type { Phase, Project } from '../types/planner';

interface QuickAddModalProps {
  open: boolean;
  defaultDateKey: string;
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
  projects,
  phases,
  onClose,
  onAddDailyTodo,
  onAddProjectTask,
}: QuickAddModalProps) {
  const activeProjects = projects.filter((p) => p.status === 'active');
  const [kind, setKind] = useState<'daily' | 'project'>('daily');
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [phaseId, setPhaseId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(defaultDateKey);
  const [scheduledTime, setScheduledTime] = useState('');
  const [isMit, setIsMit] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setScheduledDate(defaultDateKey);
    const firstProj = activeProjects[0];
    if (firstProj && !projectId) {
      setProjectId(firstProj.id);
    }
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open, defaultDateKey]);

  const effectiveProjectId = projectId || activeProjects[0]?.id || '';
  const projectPhases = phases
    .filter((ph) => ph.projectId === effectiveProjectId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));
  const selectedPhase =
    projectPhases.find((ph) => ph.id === phaseId) ?? projectPhases[0] ?? null;

  const clampedDate = selectedPhase
    ? clampDateKey(scheduledDate || defaultDateKey, selectedPhase.startDate, selectedPhase.endDate)
    : defaultDateKey;

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (kind === 'daily' || !selectedPhase) {
      await onAddDailyTodo(defaultDateKey, title, scheduledTime || null);
    } else {
      await onAddProjectTask(effectiveProjectId, selectedPhase.id, title, clampedDate, {
        scheduledTime: scheduledTime || null,
        isMit,
      });
    }

    setTitle('');
    setScheduledTime('');
    setIsMit(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[26px] bg-white p-5 text-zinc-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1 rounded-full bg-zinc-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => setKind('daily')}
              className={`flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
                kind === 'daily'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Việc ngày {formatShortDate(defaultDateKey)}
            </button>
            <button
              type="button"
              disabled={activeProjects.length === 0}
              onClick={() => setKind('project')}
              className={`flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition disabled:opacity-40 ${
                kind === 'project'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Task Dự án
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === 'daily'
                ? `Việc riêng chỉ cho ngày ${formatShortDate(defaultDateKey)}...`
                : 'Tên task nhỏ thuộc giai đoạn...'
            }
            className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
          />

          {kind === 'project' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={effectiveProjectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setPhaseId('');
                }}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-zinc-900 focus:outline-none"
              >
                {activeProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>

              <select
                value={selectedPhase?.id ?? ''}
                onChange={(e) => setPhaseId(e.target.value)}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-zinc-900 focus:outline-none"
              >
                {projectPhases.length === 0 ? (
                  <option value="">Dự án chưa có giai đoạn</option>
                ) : (
                  projectPhases.map((ph) => (
                    <option key={ph.id} value={ph.id}>
                      {ph.title} ({formatShortDate(ph.startDate)}–{formatShortDate(ph.endDate)})
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {kind === 'project' && selectedPhase && (
              <input
                type="date"
                min={selectedPhase.startDate}
                max={selectedPhase.endDate}
                value={clampedDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-zinc-900"
              />
            )}

            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-zinc-900"
            />

            {kind === 'project' && (
              <button
                type="button"
                onClick={() => setIsMit((v) => !v)}
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-semibold transition ${
                  isMit
                    ? 'border-amber-400 bg-amber-100 text-amber-800'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-500'
                }`}
              >
                <Star className="h-3.5 w-3.5" />
                MIT
              </button>
            )}

            <button
              type="submit"
              disabled={!title.trim() || (kind === 'project' && !selectedPhase)}
              className="ml-auto rounded-full bg-zinc-950 px-4 py-1.5 font-bold text-white hover:bg-zinc-800 disabled:opacity-40"
            >
              Thêm (Enter)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

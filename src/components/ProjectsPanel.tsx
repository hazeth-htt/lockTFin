import { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  calculateProgress,
  clampDateKey,
  formatShortDate,
  getPhaseWorkloadDensity,
  shiftDay,
} from '../lib/dates';
import { GOAL_COLOR_CLASSES } from '../hooks/usePlannerStore';
import type { GoalColor, Phase, Project, ProjectStatus, ProjectTask } from '../types/planner';

interface ProjectsPanelProps {
  todayKey: string;
  projects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  onAddProject: (title: string, description: string, color: GoalColor) => Promise<Project | null>;
  onUpdateProject: (
    projectId: string,
    patch: Partial<Pick<Project, 'title' | 'description' | 'color' | 'status'>>
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onAddPhase: (projectId: string, title: string, startDate: string, endDate: string) => Promise<Phase | null>;
  onUpdatePhaseTitle: (phaseId: string, title: string) => void;
  onUpdatePhaseDates: (phaseId: string, startDate: string, endDate: string) => void;
  onDeletePhase: (phaseId: string) => void;
  onAddProjectTask: (
    projectId: string,
    phaseId: string,
    title: string,
    scheduledDate: string,
    options?: { isMit?: boolean }
  ) => void;
  onToggleProjectTask: (taskId: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onSelectDateOnCalendar: (dateKey: string) => void;
  onOpenRebalance: (projectId: string, phaseId: string) => void;
}

const COLORS: GoalColor[] = ['amber', 'emerald', 'sky', 'rose', 'violet'];

export function ProjectsPanel({
  todayKey,
  projects,
  phases,
  projectTasks,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onAddPhase,
  onUpdatePhaseTitle,
  onUpdatePhaseDates,
  onDeletePhase,
  onAddProjectTask,
  onToggleProjectTask,
  onDeleteProjectTask,
  onSelectDateOnCalendar,
  onOpenRebalance,
}: ProjectsPanelProps) {
  const [creatingProject, setCreatingProject] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>('active');
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjColor, setNewProjColor] = useState<GoalColor>('amber');

  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProjectTitle, setEditingProjectTitle] = useState('');
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editingPhaseTitle, setEditingPhaseTitle] = useState('');

  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    projects[0]?.id ?? null
  );

  // Per-project phase creation form state
  const [phaseTitle, setPhaseTitle] = useState('');
  const [phaseStart, setPhaseStart] = useState(todayKey);
  const [phaseEnd, setPhaseEnd] = useState(() => shiftDay(todayKey, 7));

  // Per-phase task creation form state keyed by phaseId
  const [taskInputs, setTaskInputs] = useState<Record<string, { title: string; date: string; isMit: boolean }>>({});

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim()) return;
    const created = await onAddProject(newProjTitle, newProjDesc, newProjColor);
    setNewProjTitle('');
    setNewProjDesc('');
    setCreatingProject(false);
    if (created) {
      setExpandedProjectId(created.id);
    }
  };

  const handleOpenProject = (projectId: string) => {
    if (expandedProjectId === projectId) {
      setExpandedProjectId(null);
      return;
    }
    setExpandedProjectId(projectId);
    const projPhases = phases
      .filter((p) => p.projectId === projectId)
      .sort((a, b) => a.endDate.localeCompare(b.endDate));
    const lastPhase = projPhases[projPhases.length - 1];
    const suggestedStart = lastPhase ? shiftDay(lastPhase.endDate, 1) : todayKey;
    setPhaseStart(suggestedStart);
    setPhaseEnd(shiftDay(suggestedStart, 7));
  };

  const handleCreatePhase = async (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    if (!phaseTitle.trim() || phaseEnd < phaseStart) return;
    const created = await onAddPhase(projectId, phaseTitle, phaseStart, phaseEnd);
    setPhaseTitle('');
    if (created) {
      const nextStart = shiftDay(created.endDate, 1);
      setPhaseStart(nextStart);
      setPhaseEnd(shiftDay(nextStart, 7));
    }
  };

  const getTaskDraft = (phase: Phase) => {
    const existing = taskInputs[phase.id];
    const defaultDate = clampDateKey(todayKey, phase.startDate, phase.endDate);
    if (!existing) {
      return { title: '', date: defaultDate, isMit: false };
    }
    return {
      ...existing,
      date: clampDateKey(existing.date || defaultDate, phase.startDate, phase.endDate),
    };
  };

  const updateTaskDraft = (
    phase: Phase,
    patch: Partial<{ title: string; date: string; isMit: boolean }>
  ) => {
    const current = getTaskDraft(phase);
    setTaskInputs((prev) => ({
      ...prev,
      [phase.id]: { ...current, ...patch },
    }));
  };

  const handleCreateTask = (e: React.FormEvent, projectId: string, phase: Phase) => {
    e.preventDefault();
    const draft = getTaskDraft(phase);
    if (!draft.title.trim()) return;
    onAddProjectTask(projectId, phase.id, draft.title, draft.date, { isMit: draft.isMit });
    updateTaskDraft(phase, { title: '', isMit: false });
  };

  const filteredProjects = projects.filter((p) => p.status === statusFilter);
  const completedCount = projects.filter((p) => p.status === 'completed').length;

  return (
    <section className="flex h-full min-h-0 flex-col rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderKanban className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Tiến độ các Dự án
            </h2>
            <p className="text-[11px] text-zinc-500">
              Dự án xuyên tháng → Giai đoạn có hạn → Task ngày
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`rounded-md px-2 py-1 font-medium transition ${
                statusFilter === 'active'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Đang chạy
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`rounded-md px-2 py-1 font-medium transition ${
                statusFilter === 'completed'
                  ? 'bg-zinc-800 text-emerald-300'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Đã xong{completedCount > 0 ? ` (${completedCount})` : ''}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreatingProject((v) => !v)}
            className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Dự án mới
          </button>
        </div>
      </div>

      {creatingProject && (
        <form
          onSubmit={handleCreateProject}
          className="mb-4 space-y-2.5 rounded-xl border border-amber-500/30 bg-zinc-950/90 p-3"
        >
          <input
            type="text"
            value={newProjTitle}
            onChange={(e) => setNewProjTitle(e.target.value)}
            placeholder="Tên dự án (không giới hạn tháng)..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
          />
          <input
            type="text"
            value={newProjDesc}
            onChange={(e) => setNewProjDesc(e.target.value)}
            placeholder="Mô tả ngắn (tùy chọn)..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-zinc-500">Màu:</span>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewProjColor(c)}
                  className={`h-4 w-4 rounded-full ${GOAL_COLOR_CLASSES[c].dot} ${
                    newProjColor === c
                      ? 'ring-2 ring-zinc-100 ring-offset-2 ring-offset-zinc-950'
                      : 'opacity-50 hover:opacity-90'
                  }`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreatingProject(false)}
                className="rounded-lg px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-200"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
              >
                Tạo dự án
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {filteredProjects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
            {statusFilter === 'completed'
              ? 'Chưa có dự án nào được đánh dấu hoàn thành.'
              : 'Chưa có dự án nào đang chạy. Bấm + Dự án mới để bắt đầu.'}
          </div>
        ) : (
          filteredProjects.map((project) => {
            const palette = GOAL_COLOR_CLASSES[project.color] ?? GOAL_COLOR_CLASSES.amber;
            const projPhases = phases
              .filter((ph) => ph.projectId === project.id)
              .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));
            const projTasks = projectTasks.filter((t) => t.projectId === project.id);
            const projProgress = calculateProgress(projTasks);
            const isExpanded = expandedProjectId === project.id;

            const overduePhase = projPhases.find(
              (ph) => getPhaseWorkloadDensity(ph, projTasks, todayKey).isOverdue
            );
            const activePhase =
              projPhases.find((ph) => todayKey >= ph.startDate && todayKey <= ph.endDate) ??
              overduePhase ??
              projPhases[0];

            return (
              <div
                key={project.id}
                className={`rounded-2xl border transition ${
                  isExpanded
                    ? `${palette.border} bg-zinc-950/90`
                    : 'border-zinc-800/80 bg-zinc-950/60 hover:border-zinc-700'
                }`}
              >
                {/* Project Summary Header */}
                <div
                  onClick={() => handleOpenProject(project.id)}
                  className="cursor-pointer p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${palette.dot}`} />
                      <div className="min-w-0">
                        {editingProjectId === project.id ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingProjectTitle}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditingProjectTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                onUpdateProject(project.id, { title: editingProjectTitle });
                                setEditingProjectId(null);
                              } else if (e.key === 'Escape') {
                                setEditingProjectId(null);
                              }
                            }}
                            onBlur={() => {
                              onUpdateProject(project.id, { title: editingProjectTitle });
                              setEditingProjectId(null);
                            }}
                            className="w-full rounded border border-amber-500/50 bg-zinc-900 px-2 py-0.5 text-sm font-bold text-zinc-100 focus:outline-none"
                          />
                        ) : (
                          <h3 className="text-sm font-bold text-zinc-100">{project.title}</h3>
                        )}
                        {project.description && (
                          <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                            {project.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-xs font-bold tabular-nums text-zinc-200">
                        {projProgress.percent}%
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-zinc-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-zinc-400" />
                      )}
                    </div>
                  </div>

                  {/* Overall Progress Bar */}
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className={`h-full rounded-full transition-all ${palette.bar}`}
                        style={{ width: `${projProgress.percent}%` }}
                      />
                    </div>
                    <span className="text-[11px] tabular-nums text-zinc-500">
                      {projProgress.completed}/{projProgress.total} task
                    </span>
                  </div>

                  {/* Current / Overdue Phase badge */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    {activePhase ? (
                      <span className="text-zinc-400">
                        <Layers className="mr-1 inline h-3 w-3 text-zinc-500" />
                        {activePhase.title} ({formatShortDate(activePhase.startDate)} –{' '}
                        {formatShortDate(activePhase.endDate)})
                      </span>
                    ) : (
                      <span className="text-zinc-500">Chưa có giai đoạn nào</span>
                    )}

                    {overduePhase && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRebalance(project.id, overduePhase.id);
                        }}
                        className="flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-200 hover:bg-rose-500/25"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        GĐ hết hạn · Cân chỉnh
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Phases & Tasks Manager */}
                {isExpanded && (
                  <div className="border-t border-zinc-800/80 p-3.5 space-y-3">
                    {/* Project toolbar + Add Phase Form */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjectId(project.id);
                          setEditingProjectTitle(project.title);
                        }}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                      >
                        <Pencil className="h-3 w-3" />
                        Đổi tên
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject(project.id, {
                              status: project.status === 'completed' ? 'active' : 'completed',
                            })
                          }
                          className="flex items-center gap-1 rounded-md px-2 py-1 text-emerald-300 hover:bg-emerald-500/10"
                        >
                          {project.status === 'completed' ? (
                            <>
                              <RotateCcw className="h-3 w-3" />
                              Mở lại dự án
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Hoàn thành dự án
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project.id)}
                          className="flex items-center gap-1 rounded-md px-2 py-1 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                          Xóa
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={(e) => handleCreatePhase(e, project.id)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-2.5 space-y-2"
                    >
                      <span className="block text-[11px] font-semibold text-zinc-300">
                        + Thêm Giai đoạn mới
                      </span>
                      <input
                        type="text"
                        value={phaseTitle}
                        onChange={(e) => setPhaseTitle(e.target.value)}
                        placeholder="Tên giai đoạn (VD: Giai đoạn 1 - Thiết kế)..."
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/50 focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <label className="flex items-center gap-1 text-zinc-400">
                          Từ
                          <input
                            type="date"
                            value={phaseStart}
                            onChange={(e) => {
                              const next = e.target.value;
                              setPhaseStart(next);
                              if (phaseEnd < next) setPhaseEnd(next);
                            }}
                            className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                          />
                        </label>
                        <label className="flex items-center gap-1 text-zinc-400">
                          Đến
                          <input
                            type="date"
                            min={phaseStart}
                            value={phaseEnd}
                            onChange={(e) => setPhaseEnd(e.target.value)}
                            className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                          />
                        </label>
                        <button
                          type="submit"
                          className="ml-auto flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-white"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          Thêm GĐ
                        </button>
                      </div>
                    </form>

                    {/* Phases List */}
                    {projPhases.map((phase) => {
                      const phaseTasks = projTasks
                        .filter((t) => t.phaseId === phase.id)
                        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
                      const phaseProgress = calculateProgress(phaseTasks);
                      const density = getPhaseWorkloadDensity(phase, projTasks, todayKey);
                      const draft = getTaskDraft(phase);

                      return (
                        <div
                          key={phase.id}
                          className={`rounded-xl border p-3 ${
                            density.isOverdue
                              ? 'border-rose-500/40 bg-rose-500/5'
                              : 'border-zinc-800 bg-zinc-900/40'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                {editingPhaseId === phase.id ? (
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingPhaseTitle}
                                    onChange={(e) => setEditingPhaseTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        onUpdatePhaseTitle(phase.id, editingPhaseTitle);
                                        setEditingPhaseId(null);
                                      } else if (e.key === 'Escape') {
                                        setEditingPhaseId(null);
                                      }
                                    }}
                                    onBlur={() => {
                                      onUpdatePhaseTitle(phase.id, editingPhaseTitle);
                                      setEditingPhaseId(null);
                                    }}
                                    className="rounded border border-amber-500/50 bg-zinc-950 px-1.5 py-0.5 text-xs font-bold text-zinc-100 focus:outline-none"
                                  />
                                ) : (
                                  <h4
                                    onDoubleClick={() => {
                                      setEditingPhaseId(phase.id);
                                      setEditingPhaseTitle(phase.title);
                                    }}
                                    title="Nhấp đúp để đổi tên giai đoạn"
                                    className="cursor-text text-xs font-bold text-zinc-100"
                                  >
                                    {phase.title}
                                  </h4>
                                )}
                                <span className="text-[10px] font-semibold tabular-nums text-zinc-400">
                                  {phaseProgress.completed}/{phaseProgress.total} ({phaseProgress.percent}%)
                                </span>
                                {phase.slipCount > 0 && (
                                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] text-zinc-400">
                                    Dời {phase.slipCount} lần
                                  </span>
                                )}
                              </div>

                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                <input
                                  type="date"
                                  value={phase.startDate}
                                  max={phase.endDate}
                                  onChange={(e) =>
                                    onUpdatePhaseDates(phase.id, e.target.value, phase.endDate)
                                  }
                                  className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[11px] text-zinc-300"
                                />
                                <span className="text-zinc-600">→</span>
                                <input
                                  type="date"
                                  value={phase.endDate}
                                  min={phase.startDate}
                                  onChange={(e) =>
                                    onUpdatePhaseDates(phase.id, phase.startDate, e.target.value)
                                  }
                                  className="rounded border border-zinc-800 bg-zinc-950 px-1.5 py-0.5 text-[11px] text-zinc-300"
                                />
                                {density.remainingTasks > 0 && (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                      density.isOverdue
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : density.isCompressed
                                          ? 'bg-amber-500/20 text-amber-300'
                                          : 'bg-zinc-800 text-zinc-400'
                                    }`}
                                  >
                                    {density.isOverdue
                                      ? `Quá hạn (${density.remainingTasks} task)`
                                      : `${density.tasksPerDay} task/ngày`}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => onOpenRebalance(project.id, phase.id)}
                                title="Cân chỉnh thời gian giai đoạn"
                                className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-amber-300"
                                aria-label="Cân chỉnh thời gian giai đoạn"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePhase(phase.id)}
                                title="Xóa giai đoạn"
                                className="rounded-md p-1.5 text-zinc-600 transition hover:bg-zinc-800 hover:text-rose-400"
                                aria-label="Xóa giai đoạn"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Add Task inside Phase (Date locked inside [startDate, endDate]) */}
                          <form
                            onSubmit={(e) => handleCreateTask(e, project.id, phase)}
                            className="mt-2.5 flex flex-wrap gap-1.5"
                          >
                            <input
                              type="text"
                              value={draft.title}
                              onChange={(e) => updateTaskDraft(phase, { title: e.target.value })}
                              placeholder="Thêm task nhỏ cho giai đoạn..."
                              className="min-w-[140px] flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/50 focus:outline-none"
                            />
                            <input
                              type="date"
                              min={phase.startDate}
                              max={phase.endDate}
                              value={draft.date}
                              onChange={(e) => updateTaskDraft(phase, { date: e.target.value })}
                              title="Chọn ngày thực hiện trong mốc của giai đoạn"
                              className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                            >
                              + Task
                            </button>
                          </form>

                          {/* Tasks inside Phase */}
                          {phaseTasks.length > 0 && (
                            <div className="mt-2.5 space-y-1">
                              {phaseTasks.map((task) => {
                                const isDone = task.status === 'done';
                                return (
                                  <div
                                    key={task.id}
                                    className="group flex items-center gap-2 rounded-lg bg-zinc-950/70 px-2.5 py-1.5 text-xs"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => onToggleProjectTask(task.id)}
                                      className="shrink-0 text-zinc-400 hover:text-amber-400"
                                    >
                                      {isDone ? (
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                      ) : (
                                        <Circle className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                    <span
                                      className={`flex-1 truncate ${
                                        isDone ? 'text-zinc-500 line-through' : 'text-zinc-200'
                                      }`}
                                    >
                                      {task.title}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onSelectDateOnCalendar(task.scheduledDate)}
                                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] tabular-nums transition hover:bg-zinc-800 ${
                                        !isDone && task.scheduledDate < todayKey
                                          ? 'bg-rose-500/20 text-rose-300'
                                          : 'text-zinc-400'
                                      }`}
                                      title="Nhảy tới ngày này trên Lịch"
                                    >
                                      {formatShortDate(task.scheduledDate)}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteProjectTask(task.id)}
                                      className="text-zinc-600 opacity-0 transition group-hover:opacity-100 hover:text-rose-400"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

import { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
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
import { BlobMascot, CANDY_PALETTE, MiniBentoBars } from './CandyVisuals';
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
  onAddPhase: (
    projectId: string,
    title: string,
    startDate: string,
    endDate: string
  ) => Promise<Phase | null>;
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

const COLORS: GoalColor[] = ['violet', 'sky', 'rose', 'amber', 'emerald'];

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
  const [newProjColor, setNewProjColor] = useState<GoalColor>('violet');

  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProjectTitle, setEditingProjectTitle] = useState('');
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editingPhaseTitle, setEditingPhaseTitle] = useState('');

  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    projects[0]?.id ?? null
  );

  const [phaseTitle, setPhaseTitle] = useState('');
  const [phaseStart, setPhaseStart] = useState(todayKey);
  const [phaseEnd, setPhaseEnd] = useState(() => shiftDay(todayKey, 7));
  const [taskInputs, setTaskInputs] = useState<
    Record<string, { title: string; date: string; isMit: boolean }>
  >({});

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
    <section className="flex h-full min-h-0 flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1">
        <div>
          <h2 className="font-editorial text-2xl leading-none text-zinc-100">Tiến độ Dự án</h2>
          <p className="mt-1 text-[11px] text-zinc-500">
            Dự án xuyên tháng → Giai đoạn → Task ngày
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-full border border-white/10 bg-white/5 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`rounded-full px-2.5 py-1 font-medium transition ${
                statusFilter === 'active'
                  ? 'bg-white text-zinc-950 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Đang chạy
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`rounded-full px-2.5 py-1 font-medium transition ${
                statusFilter === 'completed'
                  ? 'bg-emerald-400 text-zinc-950 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Đã xong{completedCount > 0 ? ` (${completedCount})` : ''}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreatingProject((v) => !v)}
            className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Dự án
          </button>
        </div>
      </div>

      {/* Create Project Form */}
      {creatingProject && (
        <form
          onSubmit={handleCreateProject}
          className="space-y-2.5 rounded-[24px] bg-white p-4 text-zinc-900 shadow-xl"
        >
          <input
            type="text"
            value={newProjTitle}
            onChange={(e) => setNewProjTitle(e.target.value)}
            placeholder="Tên dự án (xuyên nhiều tháng)..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-semibold text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
          />
          <input
            type="text"
            value={newProjDesc}
            onChange={(e) => setNewProjDesc(e.target.value)}
            placeholder="Mô tả ngắn (tùy chọn)..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-700 placeholder:text-zinc-400 focus:outline-none"
          />
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-zinc-500">Màu Bento:</span>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewProjColor(c)}
                  style={{ backgroundColor: CANDY_PALETTE[c].hex }}
                  className={`h-5 w-5 rounded-full transition ${
                    newProjColor === c
                      ? 'ring-2 ring-zinc-900 ring-offset-2 ring-offset-white'
                      : 'opacity-55 hover:opacity-90'
                  }`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreatingProject(false)}
                className="rounded-full px-3 py-1 text-xs font-medium text-zinc-500 hover:text-zinc-900"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-full bg-zinc-950 px-4 py-1.5 text-xs font-bold text-white hover:bg-zinc-800"
              >
                Tạo dự án
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Candy Bento Project Cards */}
      <div className="flex-1 space-y-3 overflow-y-auto pr-1 pb-2">
        {filteredProjects.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-white/15 bg-white/[0.03] p-6 text-center text-xs text-zinc-400">
            {statusFilter === 'completed'
              ? 'Chưa có dự án nào được đánh dấu hoàn thành.'
              : 'Chưa có dự án nào. Bấm + Dự án để khởi tạo các giai đoạn.'}
          </div>
        ) : (
          filteredProjects.map((project, idx) => {
            const candy = CANDY_PALETTE[project.color] ?? CANDY_PALETTE.violet;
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

            // Build mini bar chart ratios across phases (or fallback task density)
            const barRatios =
              projPhases.length > 0
                ? projPhases.slice(0, 6).map((ph) => {
                    const phTasks = projTasks.filter((t) => t.phaseId === ph.id);
                    if (phTasks.length === 0) return 0.2;
                    return calculateProgress(phTasks).percent / 100 || 0.25;
                  })
                : [0.25, 0.4, 0.3];

            return (
              <div
                key={project.id}
                className={`overflow-hidden rounded-[26px] ${candy.bentoClass} p-1.5 shadow-lg transition`}
              >
                {/* Candy Gradient Bento Header */}
                <div
                  onClick={() => handleOpenProject(project.id)}
                  className="relative cursor-pointer overflow-hidden rounded-[22px] p-4 text-white"
                >
                  {/* Mascot illustration peeking at bottom-right */}
                  <BlobMascot
                    variant={idx % 2 === 0 ? 'cloud' : 'heart'}
                    className="absolute -bottom-3 -right-2 h-24 w-28 opacity-85"
                  />

                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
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
                          className="w-full rounded-lg bg-white/95 px-2.5 py-1 text-sm font-bold text-zinc-950 focus:outline-none"
                        />
                      ) : (
                        <h3 className="text-base font-bold leading-tight text-white drop-shadow-xs">
                          {project.title}
                        </h3>
                      )}

                      {activePhase ? (
                        <p className="mt-1 text-xs font-medium text-white/85">
                          <Layers className="mr-1 inline h-3 w-3" />
                          {activePhase.title} · {formatShortDate(activePhase.startDate)}–
                          {formatShortDate(activePhase.endDate)}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-white/80">Chưa thiết lập giai đoạn</p>
                      )}
                    </div>

                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-white" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-white" />
                      )}
                    </span>
                  </div>

                  {/* Bottom Hero Metric + Mini Bento Bar Chart */}
                  <div className="relative z-10 mt-4 flex items-end justify-between gap-4">
                    <div>
                      <div className="font-editorial text-[36px] leading-none text-white">
                        {projProgress.percent}%
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-white/85">
                        {projProgress.completed}/{projProgress.total} task hoàn thành
                      </p>
                    </div>

                    <div className="mr-20 hidden sm:block">
                      <MiniBentoBars ratios={barRatios} />
                    </div>
                  </div>

                  {overduePhase && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRebalance(project.id, overduePhase.id);
                      }}
                      className="relative z-10 mt-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/85 px-3 py-1 text-[11px] font-semibold text-white shadow-sm hover:bg-zinc-950"
                    >
                      <AlertTriangle className="h-3 w-3 text-amber-300" />
                      GĐ hết hạn · Cân chỉnh ngay
                    </button>
                  )}
                </div>

                {/* Expanded Tactile White Drawer for Phases & Tasks */}
                {isExpanded && (
                  <div className="mt-1 space-y-3 rounded-[20px] bg-white p-3.5 text-zinc-900">
                    {/* Project Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjectId(project.id);
                          setEditingProjectTitle(project.title);
                        }}
                        className="flex items-center gap-1 rounded-full px-2.5 py-1 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                      >
                        <Pencil className="h-3 w-3" />
                        Đổi tên
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject(project.id, {
                              status: project.status === 'completed' ? 'active' : 'completed',
                            })
                          }
                          className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          {project.status === 'completed' ? (
                            <>
                              <RotateCcw className="h-3 w-3" />
                              Mở lại
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Hoàn thành
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project.id)}
                          className="rounded-full p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Xóa dự án"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Add Phase Form */}
                    <form
                      onSubmit={(e) => handleCreatePhase(e, project.id)}
                      className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-2.5"
                    >
                      <span className="block text-[11px] font-bold text-zinc-700">
                        + Thêm Giai đoạn mới
                      </span>
                      <input
                        type="text"
                        value={phaseTitle}
                        onChange={(e) => setPhaseTitle(e.target.value)}
                        placeholder="Tên giai đoạn (VD: Giai đoạn 1 - Thiết kế)..."
                        className="w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <label className="flex items-center gap-1 text-zinc-600">
                          Từ
                          <input
                            type="date"
                            value={phaseStart}
                            onChange={(e) => {
                              const next = e.target.value;
                              setPhaseStart(next);
                              if (phaseEnd < next) setPhaseEnd(next);
                            }}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                          />
                        </label>
                        <label className="flex items-center gap-1 text-zinc-600">
                          Đến
                          <input
                            type="date"
                            min={phaseStart}
                            value={phaseEnd}
                            onChange={(e) => setPhaseEnd(e.target.value)}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                          />
                        </label>
                        <button
                          type="submit"
                          className="ml-auto flex items-center gap-1 rounded-full bg-zinc-950 px-3 py-1 text-xs font-bold text-white hover:bg-zinc-800"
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
                          className={`rounded-2xl border p-3 ${
                            density.isOverdue
                              ? 'border-rose-300 bg-rose-50/70'
                              : 'border-zinc-200 bg-zinc-50/80'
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
                                    className="rounded-lg border border-zinc-300 bg-white px-2 py-0.5 text-xs font-bold text-zinc-900 focus:outline-none"
                                  />
                                ) : (
                                  <h4
                                    onDoubleClick={() => {
                                      setEditingPhaseId(phase.id);
                                      setEditingPhaseTitle(phase.title);
                                    }}
                                    title="Nhấp đúp để đổi tên giai đoạn"
                                    className="cursor-text text-xs font-bold text-zinc-900"
                                  >
                                    {phase.title}
                                  </h4>
                                )}
                                <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-zinc-700">
                                  {phaseProgress.completed}/{phaseProgress.total}
                                </span>
                                {phase.slipCount > 0 && (
                                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                                    Dời {phase.slipCount}×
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
                                  className="rounded-lg border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] text-zinc-700"
                                />
                                <span className="text-zinc-400">→</span>
                                <input
                                  type="date"
                                  value={phase.endDate}
                                  min={phase.startDate}
                                  onChange={(e) =>
                                    onUpdatePhaseDates(phase.id, phase.startDate, e.target.value)
                                  }
                                  className="rounded-lg border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] text-zinc-700"
                                />
                                {density.remainingTasks > 0 && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      density.isOverdue
                                        ? 'bg-rose-100 text-rose-700'
                                        : density.isCompressed
                                          ? 'bg-orange-100 text-orange-700'
                                          : 'bg-zinc-200/70 text-zinc-600'
                                    }`}
                                  >
                                    {density.isOverdue
                                      ? `Quá hạn (${density.remainingTasks})`
                                      : `${density.tasksPerDay}/ngày`}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => onOpenRebalance(project.id, phase.id)}
                                title="Cân chỉnh thời gian giai đoạn"
                                className="rounded-full p-1.5 text-zinc-500 transition hover:bg-zinc-200 hover:text-zinc-900"
                                aria-label="Cân chỉnh thời gian giai đoạn"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePhase(phase.id)}
                                title="Xóa giai đoạn"
                                className="rounded-full p-1.5 text-zinc-400 transition hover:bg-rose-100 hover:text-rose-600"
                                aria-label="Xóa giai đoạn"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Add Task inside Phase */}
                          <form
                            onSubmit={(e) => handleCreateTask(e, project.id, phase)}
                            className="mt-2.5 flex flex-wrap gap-1.5"
                          >
                            <input
                              type="text"
                              value={draft.title}
                              onChange={(e) => updateTaskDraft(phase, { title: e.target.value })}
                              placeholder="Thêm task nhỏ..."
                              className="min-w-[130px] flex-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
                            />
                            <input
                              type="date"
                              min={phase.startDate}
                              max={phase.endDate}
                              value={draft.date}
                              onChange={(e) => updateTaskDraft(phase, { date: e.target.value })}
                              className="rounded-xl border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-800"
                            />
                            <button
                              type="submit"
                              className="rounded-full bg-zinc-950 px-3 py-1 text-xs font-bold text-white hover:bg-zinc-800"
                            >
                              + Task
                            </button>
                          </form>

                          {/* Phase Tasks */}
                          {phaseTasks.length > 0 && (
                            <div className="mt-2.5 space-y-1">
                              {phaseTasks.map((task) => {
                                const isDone = task.status === 'done';
                                return (
                                  <div
                                    key={task.id}
                                    className="group flex items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => onToggleProjectTask(task.id)}
                                      className="shrink-0 text-zinc-400 hover:text-zinc-900"
                                    >
                                      {isDone ? (
                                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                                        </span>
                                      ) : (
                                        <Circle className="h-4 w-4" />
                                      )}
                                    </button>
                                    <span
                                      className={`flex-1 truncate font-medium ${
                                        isDone ? 'text-zinc-400 line-through' : 'text-zinc-800'
                                      }`}
                                    >
                                      {task.title}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onSelectDateOnCalendar(task.scheduledDate)}
                                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums transition hover:bg-zinc-200 ${
                                        !isDone && task.scheduledDate < todayKey
                                          ? 'bg-rose-100 text-rose-700'
                                          : 'bg-zinc-100 text-zinc-600'
                                      }`}
                                      title="Nhảy tới ngày này trên Lịch"
                                    >
                                      {formatShortDate(task.scheduledDate)}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteProjectTask(task.id)}
                                      className="text-zinc-300 opacity-0 transition group-hover:opacity-100 hover:text-rose-600"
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

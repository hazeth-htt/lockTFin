import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  CollectionAddButton,
  DatePicker,
  Dialog,
  DropdownMenu,
  Icon,
  MeshSurface,
  ProgressBar,
  TextInput,
  getMeshCssVars,
  projectAccentPalette,
  useTheme,
} from '../design-system';
import {
  generateAdaptiveSchedule,
  getPhaseContinuationNotice,
} from '../lib/adaptiveScheduler';
import {
  calculateProgress,
  formatShortDate,
  getPhaseWorkloadDensity,
  shiftDay,
} from '../lib/dates';
import { pickRelevantPhase, toProjectTaskItem, type DailyTaskItem } from '../lib/dailyViewModel';
import type { DailyTodo, GoalColor, Phase, Project, ProjectTask } from '../types/planner';
import { TodoItem } from './TodoItem';

interface ProjectWorkspaceProps {
  project: Project;
  initialPhaseId?: string | null;
  allProjects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  todayKey: string;
  selectedTaskKey: string | null;
  userId?: string | null;
  onStartFocus?: (item: DailyTaskItem) => void;
  onBack: () => void;
  onActivePhaseChange?: (phaseId: string | null) => void;
  onSelectTask: (item: DailyTaskItem) => void;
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
  onUpdatePhaseDates: (
    phaseId: string,
    startDate: string,
    endDate: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeletePhase: (phaseId: string) => void;
  onOpenQuickAdd: (projectId: string, phaseId: string) => void;
  onToggleProjectTask: (taskId: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onRescheduleBatch: (
    items: Array<{ type: 'project_task' | 'daily_todo'; id: string; newDate: string }>
  ) => Promise<{ ok: boolean; updatedCount: number; skippedCount: number; error?: string }>;
}

const COLORS: GoalColor[] = ['violet', 'sky', 'emerald', 'amber', 'rose'];

export function ProjectWorkspace({
  project,
  initialPhaseId,
  allProjects,
  phases,
  projectTasks,
  dailyTodos,
  todayKey,
  selectedTaskKey,
  userId,
  onStartFocus,
  onBack,
  onActivePhaseChange,
  onSelectTask,
  onUpdateProject,
  onDeleteProject,
  onAddPhase,
  onUpdatePhaseTitle,
  onUpdatePhaseDates,
  onDeletePhase,
  onOpenQuickAdd,
  onToggleProjectTask,
  onToggleProjectTaskMit,
  onDeleteProjectTask,
  onRescheduleBatch,
}: ProjectWorkspaceProps) {
  const { theme } = useTheme();
  const projectMeshVars = getMeshCssVars(project.color, theme);
  const projPhases = useMemo(
    () =>
      phases
        .filter((ph) => ph.projectId === project.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate)),
    [phases, project.id]
  );

  const projTasks = useMemo(
    () => projectTasks.filter((t) => t.projectId === project.id),
    [projectTasks, project.id]
  );

  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(() => {
    if (initialPhaseId && projPhases.some((ph) => ph.id === initialPhaseId)) {
      return initialPhaseId;
    }
    return pickRelevantPhase(projPhases, projTasks, todayKey).phase?.id ?? projPhases[0]?.id ?? null;
  });
  const [mobileView, setMobileView] = useState<'phases' | 'phase-detail'>('phases');

  useEffect(() => {
    onActivePhaseChange?.(selectedPhaseId);
  }, [selectedPhaseId, onActivePhaseChange]);

  // Sync selected phase ONLY when switching project/initialPhaseId or if current phase was deleted
  useEffect(() => {
    if (initialPhaseId && projPhases.some((ph) => ph.id === initialPhaseId)) {
      setSelectedPhaseId(initialPhaseId);
    } else {
      setSelectedPhaseId(
        pickRelevantPhase(projPhases, projTasks, todayKey).phase?.id ?? projPhases[0]?.id ?? null
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, initialPhaseId]);

  useEffect(() => {
    if (selectedPhaseId && projPhases.some((ph) => ph.id === selectedPhaseId)) return;
    setSelectedPhaseId(
      pickRelevantPhase(projPhases, projTasks, todayKey).phase?.id ?? projPhases[0]?.id ?? null
    );
  }, [projPhases, projTasks, selectedPhaseId, todayKey]);

  const [completedOpen, setCompletedOpen] = useState(false);
  const [adaptiveOpen, setAdaptiveOpen] = useState(false);
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  // Project edit/delete dialogs
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [projTitleDraft, setProjTitleDraft] = useState(project.title);
  const [projDescDraft, setProjDescDraft] = useState(project.description);
  const [projColorDraft, setProjColorDraft] = useState<GoalColor>(project.color);
  const [confirmDeleteProjOpen, setConfirmDeleteProjOpen] = useState(false);

  // Phase add/edit/delete dialogs
  const [addPhaseOpen, setAddPhaseOpen] = useState(false);
  const [newPhaseTitle, setNewPhaseTitle] = useState('');
  const [newPhaseStart, setNewPhaseStart] = useState(todayKey);
  const [newPhaseEnd, setNewPhaseEnd] = useState(() => shiftDay(todayKey, 7));
  const [addPhaseBusy, setAddPhaseBusy] = useState(false);
  const [addPhaseError, setAddPhaseError] = useState<string | null>(null);

  const [renamePhaseOpen, setRenamePhaseOpen] = useState(false);
  const [renamePhaseDraft, setRenamePhaseDraft] = useState('');
  const [editPhaseDatesOpen, setEditPhaseDatesOpen] = useState(false);
  const [editStartDraft, setEditStartDraft] = useState(todayKey);
  const [editEndDraft, setEditEndDraft] = useState(todayKey);
  const [phaseDateError, setPhaseDateError] = useState<string | null>(null);
  const [confirmDeletePhaseOpen, setConfirmDeletePhaseOpen] = useState(false);

  const selectedPhase = projPhases.find((ph) => ph.id === selectedPhaseId) ?? projPhases[0] ?? null;

  useEffect(() => {
    setAdaptiveOpen(false);
    setBatchError(null);
  }, [selectedPhase?.id]);

  const palette = projectAccentPalette[project.color] ?? projectAccentPalette.violet;
  const projProgress = calculateProgress(projTasks);

  const selectedPhaseTasks = useMemo(() => {
    if (!selectedPhase) return [];
    return projTasks
      .filter((t) => t.phaseId === selectedPhase.id)
      .sort((a, b) => {
        if (a.isMit !== b.isMit) return a.isMit ? -1 : 1;
        const dateCmp = a.scheduledDate.localeCompare(b.scheduledDate);
        if (dateCmp !== 0) return dateCmp;
        const timeA = a.scheduledTime || '99:99';
        const timeB = b.scheduledTime || '99:99';
        return timeA.localeCompare(timeB);
      });
  }, [projTasks, selectedPhase]);

  const openTasks = selectedPhaseTasks.filter((t) => t.status !== 'done');
  const doneTasks = selectedPhaseTasks.filter((t) => t.status === 'done');
  const selectedPhaseProgress = calculateProgress(selectedPhaseTasks);

  const phaseNotice = useMemo(
    () =>
      selectedPhase
        ? getPhaseContinuationNotice(
            selectedPhase,
            phases,
            projectTasks,
            dailyTodos,
            allProjects,
            todayKey
          )
        : null,
    [selectedPhase, phases, projectTasks, dailyTodos, allProjects, todayKey]
  );

  const phaseAdaptiveSchedule = useMemo(
    () =>
      selectedPhase && adaptiveOpen
        ? generateAdaptiveSchedule({
            projects: allProjects,
            phases,
            projectTasks,
            dailyTodos,
            todayKey,
            targetProjectId: project.id,
            targetPhaseId: selectedPhase.id,
          })
        : null,
    [adaptiveOpen, selectedPhase, allProjects, phases, projectTasks, dailyTodos, todayKey, project.id]
  );

  const openAddPhaseDialog = () => {
    const latestPhase = projPhases[projPhases.length - 1];
    const defaultStart = latestPhase ? shiftDay(latestPhase.endDate, 1) : todayKey;
    setNewPhaseTitle('');
    setNewPhaseStart(defaultStart);
    setNewPhaseEnd(shiftDay(defaultStart, 6));
    setAddPhaseError(null);
    setAddPhaseOpen(true);
  };

  const handleCreatePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseTitle.trim() || newPhaseEnd < newPhaseStart || addPhaseBusy) return;
    setAddPhaseBusy(true);
    setAddPhaseError(null);
    try {
      const created = await onAddPhase(project.id, newPhaseTitle, newPhaseStart, newPhaseEnd);
      if (!created) {
        setAddPhaseError('Không thể tạo giai đoạn lúc này. Vui lòng thử lại.');
        return;
      }
      setAddPhaseOpen(false);
      setSelectedPhaseId(created.id);
    } finally {
      setAddPhaseBusy(false);
    }
  };

  const handleApplyPhaseAdaptive = async () => {
    if (!phaseAdaptiveSchedule) return;
    const batchItems = phaseAdaptiveSchedule.proposals
      .map((proposal) => {
        const chosenDate = draftDates[proposal.key] || proposal.proposedDate || '';
        if (!chosenDate) return null;
        return {
          type: 'project_task' as const,
          id: proposal.id,
          newDate: chosenDate,
        };
      })
      .filter((x): x is { type: 'project_task'; id: string; newDate: string } => Boolean(x));

    if (batchItems.length === 0) return;

    setBatchBusy(true);
    setBatchError(null);
    try {
      const res = await onRescheduleBatch(batchItems);
      if (!res.ok) {
        setBatchError(res.error || 'Không thể cập nhật lịch thực hiện.');
        return;
      }
      setAdaptiveOpen(false);
      setDraftDates({});
    } finally {
      setBatchBusy(false);
    }
  };

  const renderPhaseTaskRow = (task: ProjectTask) => {
    const item = toProjectTaskItem(task);
    const isOverdue = task.status !== 'done' && task.scheduledDate < todayKey;
    const outsidePlan =
      Boolean(selectedPhase) &&
      (task.scheduledDate < selectedPhase!.startDate || task.scheduledDate > selectedPhase!.endDate);

    return (
      <TodoItem
        key={item.key}
        item={item}
        userId={userId}
        selected={selectedTaskKey === item.key}
        overdue={isOverdue}
        showDateChip={!isOverdue}
        outsidePhasePlan={outsidePlan}
        onToggleDone={() => onToggleProjectTask(task.id)}
        onOpenDetail={() => onSelectTask(item)}
        onToggleMit={() => onToggleProjectTaskMit(task.id)}
        onStartFocus={onStartFocus ? () => onStartFocus(item) : undefined}
        onDelete={() => onDeleteProjectTask(task.id)}
      />
    );
  };

  return (
    <main className="flex h-full min-h-0 flex-col gap-3">
      {/* 1. Fixed Project Mesh Identity Header */}
      <MeshSurface
        palette={project.color}
        seedKey={project.id}
        composition="diffused-waves"
        intensity="balanced"
        radius="lg"
        className="shrink-0 px-3.5 py-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (mobileView === 'phase-detail' && window.innerWidth < 1024) {
                  setMobileView('phases');
                } else {
                  onBack();
                }
              }}
              aria-label="Quay lại"
              title="Quay lại"
              className="ds-transition-fast inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[var(--mesh-fg)] cursor-pointer hover:bg-black/8 dark:hover:bg-white/10"
            >
              <Icon name="chevron-left" size="md" tone="inherit" />
            </button>
            <div className="min-w-0">
              <h2 className="font-display truncate text-[20px] sm:text-[24px] font-semibold leading-[1.15] tracking-[-0.015em] text-[var(--mesh-fg)]">
                {project.title}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {projProgress.total > 0 && (
              <div className="hidden items-center gap-2.5 sm:flex">
                <div className="w-28">
                  <ProgressBar
                    value={projProgress.completed}
                    max={projProgress.total}
                    size="sm"
                    customColor="var(--mesh-progress-fill)"
                    customTrackColor="var(--mesh-progress-track)"
                  />
                </div>
                <span className="text-[12px] font-semibold tabular-nums text-[var(--mesh-fg)]">
                  {projProgress.completed}/{projProgress.total} ({projProgress.percent}%)
                </span>
              </div>
            )}

            <div>
              <DropdownMenu
                triggerLabel={`Tùy chọn dự án ${project.title}`}
                triggerVariant="on-mesh"
                items={[
                  {
                    id: 'edit-project',
                    label: 'Chỉnh sửa dự án',
                    icon: 'edit',
                    onSelect: () => {
                      setProjTitleDraft(project.title);
                      setProjDescDraft(project.description);
                      setProjColorDraft(project.color);
                      setEditProjectOpen(true);
                    },
                  },
                  {
                    id: 'toggle-complete',
                    label: project.status === 'completed' ? 'Mở lại dự án' : 'Đánh dấu hoàn thành',
                    icon: project.status === 'completed' ? 'refresh' : 'check-ring',
                    onSelect: () =>
                      onUpdateProject(project.id, {
                        status: project.status === 'completed' ? 'active' : 'completed',
                      }),
                  },
                  {
                    id: 'archive-project',
                    label: project.status === 'archived' ? 'Khôi phục dự án' : 'Lưu trữ dự án',
                    icon: 'folder',
                    onSelect: () =>
                      onUpdateProject(project.id, {
                        status: project.status === 'archived' ? 'active' : 'archived',
                      }),
                  },
                  {
                    id: 'delete-project',
                    label: 'Xóa dự án',
                    icon: 'trash',
                    tone: 'danger',
                    onSelect: () => setConfirmDeleteProjOpen(true),
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Mobile compact overall progress bar */}
        {projProgress.total > 0 && (
          <div className="mt-2.5 flex items-center gap-2.5 sm:hidden">
            <div className="flex-1">
              <ProgressBar
                value={projProgress.completed}
                max={projProgress.total}
                size="sm"
                customColor="var(--mesh-progress-fill)"
                customTrackColor="var(--mesh-progress-track)"
              />
            </div>
            <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[var(--mesh-fg)]">
              {projProgress.completed}/{projProgress.total} ({projProgress.percent}%)
            </span>
          </div>
        )}
      </MeshSurface>

      {/* 2. Progressive Navigation on Mobile / Two Independent Scrollable Columns on Desktop */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Left Column: Vertical Phase Roadmap Navigation */}
        <Card
          variant="secondary"
          padding="none"
          radius="lg"
          className={`flex-col overflow-hidden lg:flex lg:min-h-0 ${
            mobileView === 'phases' ? 'flex' : 'hidden'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-3 pb-2">
            <h3 className="font-display text-[17px] font-semibold leading-[1.2] text-[var(--ds-text-primary)]">
              Giai đoạn
            </h3>
            <div className="hidden lg:block">
              <Button variant="secondary" size="sm" leftIcon="add" onClick={openAddPhaseDialog}>
                Thêm
              </Button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2.5">
            {projPhases.length === 0 ? (
              <div className="px-3 py-6 text-center">
                <p className="text-[13px] text-[var(--ds-text-muted)]">
                  Chưa có giai đoạn
                </p>
                <div className="lg:hidden">
                  <CollectionAddButton
                    placement="empty"
                    label="Thêm giai đoạn"
                    onClick={openAddPhaseDialog}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {projPhases.map((phase, index) => {
                  const active = selectedPhase?.id === phase.id;
                  const phaseTasks = projTasks.filter((t) => t.phaseId === phase.id);
                  const prog = calculateProgress(phaseTasks);
                  const density = getPhaseWorkloadDensity(phase, projTasks, todayKey);
                  const isCompleted = prog.total > 0 && prog.completed === prog.total;
                  const isCurrentWindow =
                    phase.startDate <= todayKey && phase.endDate >= todayKey;
                  const isFirst = index === 0;
                  const isLast = index === projPhases.length - 1;
                  const dateLabel =
                    phase.startDate === phase.endDate
                      ? formatShortDate(phase.startDate)
                      : `${formatShortDate(phase.startDate)} – ${formatShortDate(phase.endDate)}`;
                  const segmentCount = Math.min(prog.total, 14);
                  const filledCount =
                    prog.total <= 14
                      ? prog.completed
                      : Math.round((prog.completed / prog.total) * segmentCount);

                  return (
                    <button
                      key={phase.id}
                      type="button"
                      onClick={() => {
                        setSelectedPhaseId(phase.id);
                        setMobileView('phase-detail');
                      }}
                      aria-current={active ? 'page' : undefined}
                      style={projectMeshVars}
                      className={`ds-transition-fast group relative flex w-full items-stretch gap-2.5 rounded-[14px] px-3 py-2.5 text-left cursor-pointer ${
                        active
                          ? 'ds-surface-interactive-sm'
                          : 'bg-transparent hover:bg-[var(--ds-bg-surface)]/70'
                      }`}
                    >
                      {/* Mini Timeline Indicator */}
                      <div className="relative flex w-4 shrink-0 flex-col items-center pt-0.5">
                        {!isFirst && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-3.5 bottom-[calc(100%-6px)] w-[1.5px] bg-[var(--ds-border-strong)]/45"
                          />
                        )}
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="absolute top-[18px] -bottom-4 w-[1.5px] bg-[var(--ds-border-strong)]/45"
                          />
                        )}

                        {isCompleted ? (
                          <span
                            aria-hidden="true"
                            className="relative z-[1] flex h-4 w-4 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: palette.dot }}
                          >
                            <Icon name="check" size="xs" tone="inherit" className="!h-2.5 !w-2.5" />
                          </span>
                        ) : active || isCurrentWindow ? (
                          <span
                            aria-hidden="true"
                            className="relative z-[1] flex h-4 w-4 items-center justify-center rounded-full"
                            style={{ backgroundColor: 'var(--mesh-tinted-soft)' }}
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: palette.dot }}
                            />
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="relative z-[1] mt-0.5 h-3 w-3 rounded-full border-[1.5px] border-[var(--ds-border-strong)] bg-[var(--ds-bg-surface)]"
                          />
                        )}
                      </div>

                      {/* Phase Info & Segmented Progress */}
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={`truncate text-[13.5px] leading-snug ${
                              active
                                ? 'font-semibold text-[var(--ds-text-primary)]'
                                : 'font-medium text-[var(--ds-text-primary)]'
                            }`}
                          >
                            {phase.title}
                          </span>
                          {(density.isOverdue || density.isCompressed) && (
                            <span className="inline-flex shrink-0 items-center">
                              <span
                                aria-hidden="true"
                                title={density.isOverdue ? 'Chậm dự kiến' : 'Khối lượng cao'}
                                className={`h-2 w-2 rounded-full ${
                                  density.isOverdue
                                    ? 'bg-[var(--ds-status-danger)]'
                                    : 'bg-[var(--ds-status-warning)]'
                                }`}
                              />
                              <span className="sr-only">
                                {density.isOverdue ? 'Chậm dự kiến' : 'Khối lượng cao'}
                              </span>
                            </span>
                          )}
                        </div>

                        <div className="flex w-full items-center justify-between gap-2 text-[11.5px] tabular-nums text-[var(--ds-text-muted)]">
                          <span className="truncate">{dateLabel}</span>
                          {prog.total > 0 && (
                            <span className="shrink-0 font-medium">
                              {prog.completed}/{prog.total}
                            </span>
                          )}
                        </div>

                        {prog.total > 0 && (
                          <div
                            aria-hidden="true"
                            className="flex w-full items-center gap-1 pt-0.5"
                          >
                            {Array.from({ length: segmentCount }).map((_, idx) => (
                              <span
                                key={idx}
                                className="h-[4px] flex-1 rounded-full transition-colors"
                                style={{
                                  backgroundColor:
                                    idx < filledCount
                                      ? palette.dot
                                      : 'var(--mesh-progress-track)',
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {projPhases.length > 0 && (
            <div className="lg:hidden">
              <CollectionAddButton
                placement="persistent-footer"
                label="Thêm giai đoạn"
                onClick={openAddPhaseDialog}
              />
            </div>
          )}
        </Card>

        {/* Right Column: Selected Phase Workspace */}
        <Card
          padding="none"
          radius="lg"
          className={`flex-col overflow-hidden lg:flex lg:min-h-0 ${
            mobileView === 'phase-detail' ? 'flex' : 'hidden'
          }`}
        >
          {!selectedPhase ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <p className="text-[14px] text-[var(--ds-text-muted)]">
                Chưa có giai đoạn
              </p>
              <CollectionAddButton
                placement="empty"
                label="Thêm giai đoạn"
                onClick={openAddPhaseDialog}
              />
            </div>
          ) : (
            <>
              {/* Fixed Phase Header */}
              <div className="shrink-0 border-b border-[var(--ds-border-subtle)] px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-[20px] font-semibold leading-[1.25] tracking-[-0.01em] text-[var(--ds-text-primary)]">
                      {selectedPhase.title}
                    </h3>
                    <p className="mt-0.5 text-[12px] tabular-nums text-[var(--ds-text-muted)]">
                      Dự kiến: {formatShortDate(selectedPhase.startDate)} –{' '}
                      {formatShortDate(selectedPhase.endDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {selectedPhaseProgress.total > 0 && (
                      <span className="text-[12px] font-medium tabular-nums text-[var(--ds-text-secondary)]">
                        {selectedPhaseProgress.completed}/{selectedPhaseProgress.total} (
                        {selectedPhaseProgress.percent}%)
                      </span>
                    )}

                    <div className="hidden lg:block">
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon="add"
                        onClick={() => onOpenQuickAdd(project.id, selectedPhase.id)}
                      >
                        Thêm công việc
                      </Button>
                    </div>

                    <DropdownMenu
                      triggerLabel={`Tùy chọn giai đoạn ${selectedPhase.title}`}
                      items={[
                        {
                          id: 'rename-phase',
                          label: 'Đổi tên giai đoạn',
                          icon: 'edit',
                          onSelect: () => {
                            setRenamePhaseDraft(selectedPhase.title);
                            setRenamePhaseOpen(true);
                          },
                        },
                        {
                          id: 'edit-phase-dates',
                          label: 'Đổi thời gian dự kiến',
                          icon: 'calendar-range',
                          onSelect: () => {
                            setEditStartDraft(selectedPhase.startDate);
                            setEditEndDraft(selectedPhase.endDate);
                            setPhaseDateError(null);
                            setEditPhaseDatesOpen(true);
                          },
                        },
                        {
                          id: 'delete-phase',
                          label: 'Xóa giai đoạn',
                          icon: 'trash',
                          tone: 'danger',
                          onSelect: () => setConfirmDeletePhaseOpen(true),
                        },
                      ]}
                    />
                  </div>
                </div>

                {selectedPhaseProgress.total > 0 && (
                  <div className="mt-2.5">
                    <ProgressBar
                      value={selectedPhaseProgress.completed}
                      max={selectedPhaseProgress.total}
                      size="sm"
                      customColor={palette.dot}
                    />
                  </div>
                )}
              </div>

              {/* Conditional Notice & Collapsible Adaptive Proposal */}
              {phaseNotice?.hasNotice && (
                <div
                  className={`shrink-0 border-b border-[var(--ds-border-subtle)] px-4 py-2.5 ${
                    phaseNotice.tone === 'danger'
                      ? 'bg-[var(--ds-status-danger-soft)]/50'
                      : 'bg-[var(--ds-status-warning-soft)]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 text-[12px]">
                      <p
                        className={`font-semibold ${
                          phaseNotice.tone === 'danger'
                            ? 'text-[var(--ds-status-danger)]'
                            : 'text-[var(--ds-status-warning)]'
                        }`}
                      >
                        {phaseNotice.headline}
                      </p>
                      {phaseNotice.detail && (
                        <p className="mt-0.5 text-[var(--ds-text-secondary)]">
                          {phaseNotice.detail}
                        </p>
                      )}
                    </div>

                    {openTasks.some((t) => t.scheduledDate < todayKey) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setAdaptiveOpen((v) => !v)}
                      >
                        {adaptiveOpen ? 'Ẩn đề xuất' : 'Đề xuất lịch lại'}
                      </Button>
                    )}
                  </div>

                  {adaptiveOpen && phaseAdaptiveSchedule && phaseAdaptiveSchedule.proposals.length > 0 && (
                    <div className="mt-2.5 flex flex-col gap-2 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] p-2.5">
                      {phaseAdaptiveSchedule.proposals.map((proposal) => {
                        const chosenDate = draftDates[proposal.key] ?? proposal.proposedDate ?? '';
                        return (
                          <div
                            key={proposal.key}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ds-border-subtle)] pb-2 last:border-b-0 last:pb-0"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12px] font-medium text-[var(--ds-text-primary)]">
                                {proposal.title}
                              </p>
                              <p className="text-[11px] text-[var(--ds-text-muted)]">
                                Ngày cũ: {formatShortDate(proposal.previousDate)} · {proposal.reason}
                              </p>
                            </div>
                            <DatePicker
                              size="sm"
                              aria-label={`Ngày đề xuất cho ${proposal.title}`}
                              value={chosenDate}
                              onChange={(nextDate) =>
                                setDraftDates((prev) => ({
                                  ...prev,
                                  [proposal.key]: nextDate,
                                }))
                              }
                            />
                          </div>
                        );
                      })}

                      {batchError && (
                        <p className="text-[12px] font-medium text-[var(--ds-status-danger)]">
                          {batchError}
                        </p>
                      )}

                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAdaptiveOpen(false)}
                        >
                          Đóng
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          loading={batchBusy}
                          disabled={batchBusy}
                          onClick={() => void handleApplyPhaseAdaptive()}
                        >
                          Áp dụng đề xuất
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Independently Scrollable Phase Task List */}
              <div className="min-h-0 flex-1 overflow-y-auto">
                {openTasks.length > 0 ? (
                  <div>{openTasks.map(renderPhaseTaskRow)}</div>
                ) : (
                  <div className="px-4 py-6 text-center">
                    <p className="text-[13px] text-[var(--ds-text-muted)]">
                      {doneTasks.length > 0
                        ? 'Đã hoàn thành tất cả công việc trong giai đoạn này.'
                        : 'Không có công việc'}
                    </p>
                    {doneTasks.length === 0 && (
                      <div className="lg:hidden">
                        <CollectionAddButton
                          placement="empty"
                          label="Thêm công việc"
                          onClick={() => onOpenQuickAdd(project.id, selectedPhase.id)}
                        />
                      </div>
                    )}
                  </div>
                )}

                {doneTasks.length > 0 && (
                  <div className="border-t border-[var(--ds-border-subtle)]">
                    <button
                      type="button"
                      aria-expanded={completedOpen}
                      onClick={() => setCompletedOpen((v) => !v)}
                      className="ds-transition-fast flex w-full items-center gap-1.5 px-3.5 py-2 text-left text-[12px] font-medium text-[var(--ds-text-secondary)] cursor-pointer hover:bg-[var(--ds-bg-surface-secondary)]/60"
                    >
                      <Icon
                        name={completedOpen ? 'chevron-down' : 'chevron-right'}
                        size="xs"
                        tone="muted"
                      />
                      <span>Đã hoàn thành ({doneTasks.length})</span>
                    </button>

                    {completedOpen && (
                      <div className="opacity-80">{doneTasks.map(renderPhaseTaskRow)}</div>
                    )}
                  </div>
                )}
              </div>

              {(openTasks.length > 0 || doneTasks.length > 0) && (
                <div className="lg:hidden">
                  <CollectionAddButton
                    placement="persistent-footer"
                    label="Thêm công việc"
                    onClick={() => onOpenQuickAdd(project.id, selectedPhase.id)}
                  />
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Edit Project Dialog */}
      <Dialog
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        title="Chỉnh sửa dự án"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!projTitleDraft.trim()) return;
            onUpdateProject(project.id, {
              title: projTitleDraft.trim(),
              description: projDescDraft.trim(),
              color: projColorDraft,
            });
            setEditProjectOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <TextInput
            label="Tên dự án"
            value={projTitleDraft}
            onChange={(e) => setProjTitleDraft(e.target.value)}
            autoFocus
          />
          <TextInput
            label="Mô tả ngắn (tùy chọn)"
            value={projDescDraft}
            onChange={(e) => setProjDescDraft(e.target.value)}
          />
          <div className="flex items-center justify-between pt-1">
            <span className="text-[13px] font-medium text-[var(--ds-text-secondary)]">
              Màu nhận diện
            </span>
            <div className="flex items-center gap-2.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Màu ${projectAccentPalette[c].label}`}
                  onClick={() => setProjColorDraft(c)}
                  style={{ backgroundColor: projectAccentPalette[c].dot }}
                  className={`h-6 w-6 rounded-full cursor-pointer transition ${
                    projColorDraft === c
                      ? 'ring-2 ring-[var(--ds-text-primary)] ring-offset-2 ring-offset-[var(--ds-bg-surface)]'
                      : 'opacity-55 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditProjectOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!projTitleDraft.trim()}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirm Delete Project */}
      <Dialog
        open={confirmDeleteProjOpen}
        onClose={() => setConfirmDeleteProjOpen(false)}
        title="Xóa dự án?"
        maxWidth="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDeleteProjOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onDeleteProject(project.id);
                setConfirmDeleteProjOpen(false);
                onBack();
              }}
            >
              Xóa vĩnh viễn
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--ds-text-secondary)]">
          Xóa dự án <strong className="text-[var(--ds-text-primary)]">{project.title}</strong> sẽ xóa toàn bộ các giai đoạn và công việc thuộc dự án này.
        </p>
      </Dialog>

      {/* Add Phase Dialog */}
      <Dialog
        open={addPhaseOpen}
        onClose={() => setAddPhaseOpen(false)}
        title="Thêm giai đoạn"
        maxWidth="sm"
      >
        <form onSubmit={(e) => void handleCreatePhase(e)} className="flex flex-col gap-4">
          <TextInput
            label="Tên giai đoạn"
            value={newPhaseTitle}
            onChange={(e) => setNewPhaseTitle(e.target.value)}
            placeholder="Ví dụ: Ôn tập N5"
            autoFocus
          />
          <div className="grid grid-cols-2 gap-3">
            <DatePicker
              label="Bắt đầu dự kiến"
              value={newPhaseStart}
              onChange={setNewPhaseStart}
              className="w-full"
            />
            <DatePicker
              label="Kết thúc dự kiến"
              value={newPhaseEnd}
              min={newPhaseStart}
              onChange={setNewPhaseEnd}
              className="w-full"
            />
          </div>
          {addPhaseError && (
            <p role="alert" className="rounded-[10px] bg-[var(--ds-status-danger-soft)] px-3 py-2 text-[12px] font-medium text-[var(--ds-status-danger)]">
              {addPhaseError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAddPhaseOpen(false)}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={addPhaseBusy}
              disabled={!newPhaseTitle.trim() || newPhaseEnd < newPhaseStart || addPhaseBusy}
            >
              Tạo giai đoạn
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Rename Phase Dialog */}
      <Dialog
        open={renamePhaseOpen}
        onClose={() => setRenamePhaseOpen(false)}
        title="Đổi tên giai đoạn"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!selectedPhase || !renamePhaseDraft.trim()) return;
            onUpdatePhaseTitle(selectedPhase.id, renamePhaseDraft);
            setRenamePhaseOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <TextInput
            label="Tên giai đoạn"
            value={renamePhaseDraft}
            onChange={(e) => setRenamePhaseDraft(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenamePhaseOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!renamePhaseDraft.trim()}>
              Lưu
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Phase Planned Dates Dialog (separate from task execution dates) */}
      <Dialog
        open={editPhaseDatesOpen}
        onClose={() => setEditPhaseDatesOpen(false)}
        title="Đổi thời gian dự kiến"
        maxWidth="sm"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedPhase) return;
            const res = await onUpdatePhaseDates(selectedPhase.id, editStartDraft, editEndDraft);
            if (!res.ok) {
              setPhaseDateError(res.error || 'Không thể cập nhật mốc thời gian.');
              return;
            }
            setEditPhaseDatesOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <p className="text-[13px] text-[var(--ds-text-secondary)]">
            Thay đổi mốc thời gian dự kiến của giai đoạn. Ngày thực hiện của các công việc hiện tại vẫn được giữ nguyên.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <DatePicker
              label="Bắt đầu dự kiến"
              value={editStartDraft}
              onChange={(nextDate) => {
                setEditStartDraft(nextDate);
                setPhaseDateError(null);
              }}
              className="w-full"
            />
            <DatePicker
              label="Kết thúc dự kiến"
              value={editEndDraft}
              min={editStartDraft}
              onChange={(nextDate) => {
                setEditEndDraft(nextDate);
                setPhaseDateError(null);
              }}
              className="w-full"
            />
          </div>
          {phaseDateError && (
            <p className="text-[12px] font-medium text-[var(--ds-status-danger)]">
              {phaseDateError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditPhaseDatesOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={editEndDraft < editStartDraft}>
              Lưu mốc dự kiến
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirm Delete Phase */}
      <Dialog
        open={confirmDeletePhaseOpen}
        onClose={() => setConfirmDeletePhaseOpen(false)}
        title="Xóa giai đoạn?"
        maxWidth="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDeletePhaseOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (selectedPhase) onDeletePhase(selectedPhase.id);
                setConfirmDeletePhaseOpen(false);
              }}
            >
              Xóa giai đoạn
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--ds-text-secondary)]">
          Xóa giai đoạn <strong className="text-[var(--ds-text-primary)]">{selectedPhase?.title}</strong> sẽ xóa toàn bộ công việc thuộc giai đoạn này.
        </p>
      </Dialog>
    </main>
  );
}

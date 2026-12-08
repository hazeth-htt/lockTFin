import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Divider,
  Icon,
  IconButton,
  ProgressBar,
  Stack,
  TextInput,
  projectAccentPalette,
} from '../design-system';
import {
  calculateProgress,
  formatShortDate,
  getPhaseWorkloadDensity,
  shiftDay,
} from '../lib/dates';
import { pickRelevantPhase } from '../lib/dailyViewModel';
import type { Phase, Project, ProjectTask } from '../types/planner';

interface ProjectRoadmapModalProps {
  open: boolean;
  project: Project | null;
  initialPhaseId?: string | null;
  phases: Phase[];
  projectTasks: ProjectTask[];
  todayKey: string;
  onClose: () => void;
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
  onOpenAddPhaseTask: (projectId: string, phaseId: string) => void;
  onToggleProjectTask: (taskId: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onSelectDateOnCalendar: (dateKey: string) => void;
  onOpenRebalance: (projectId: string, phaseId: string) => void;
}

export function ProjectRoadmapModal({
  open,
  project,
  initialPhaseId,
  phases,
  projectTasks,
  todayKey,
  onClose,
  onUpdateProject,
  onDeleteProject,
  onAddPhase,
  onUpdatePhaseTitle,
  onUpdatePhaseDates,
  onDeletePhase,
  onOpenAddPhaseTask,
  onToggleProjectTask,
  onDeleteProjectTask,
  onSelectDateOnCalendar,
  onOpenRebalance,
}: ProjectRoadmapModalProps) {
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);

  // Stacked Pop-ups (keep Roadmap layout 100% stable)
  const [renameProjOpen, setRenameProjOpen] = useState(false);
  const [renameProjDraft, setRenameProjDraft] = useState('');
  const [confirmDeleteProjOpen, setConfirmDeleteProjOpen] = useState(false);

  const [addPhaseOpen, setAddPhaseOpen] = useState(false);
  const [newPhaseTitle, setNewPhaseTitle] = useState('');
  const [newPhaseStart, setNewPhaseStart] = useState(todayKey);
  const [newPhaseEnd, setNewPhaseEnd] = useState(() => shiftDay(todayKey, 7));

  const [renamePhaseOpen, setRenamePhaseOpen] = useState(false);
  const [renamePhaseDraft, setRenamePhaseDraft] = useState('');
  const [editPhaseDatesOpen, setEditPhaseDatesOpen] = useState(false);
  const [editStartDraft, setEditStartDraft] = useState(todayKey);
  const [editEndDraft, setEditEndDraft] = useState(todayKey);
  const [confirmDeletePhaseOpen, setConfirmDeletePhaseOpen] = useState(false);

  const projPhases = project
    ? phases
        .filter((ph) => ph.projectId === project.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate))
    : [];
  const projTasks = project ? projectTasks.filter((t) => t.projectId === project.id) : [];

  useEffect(() => {
    if (!open || !project) return;
    setRenameProjOpen(false);
    setConfirmDeleteProjOpen(false);
    setAddPhaseOpen(false);
    setRenamePhaseOpen(false);
    setEditPhaseDatesOpen(false);
    setConfirmDeletePhaseOpen(false);

    if (initialPhaseId && projPhases.some((ph) => ph.id === initialPhaseId)) {
      setSelectedPhaseId(initialPhaseId);
    } else {
      const relevant = pickRelevantPhase(projPhases, projTasks, todayKey);
      setSelectedPhaseId(relevant.phase?.id ?? projPhases[0]?.id ?? null);
    }

    const lastPhase = projPhases[projPhases.length - 1];
    const nextStart = lastPhase ? shiftDay(lastPhase.endDate, 1) : todayKey;
    setNewPhaseStart(nextStart);
    setNewPhaseEnd(shiftDay(nextStart, 7));
  }, [open, project?.id, initialPhaseId]);

  const activePhase =
    projPhases.find((ph) => ph.id === selectedPhaseId) ?? projPhases[0] ?? null;

  if (!open || !project) return null;

  const palette = projectAccentPalette[project.color] ?? projectAccentPalette.violet;
  const projProgress = calculateProgress(projTasks);

  const handleCreatePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseTitle.trim() || newPhaseEnd < newPhaseStart) return;
    const created = await onAddPhase(project.id, newPhaseTitle, newPhaseStart, newPhaseEnd);
    setNewPhaseTitle('');
    setAddPhaseOpen(false);
    if (created) {
      setSelectedPhaseId(created.id);
      const nextStart = shiftDay(created.endDate, 1);
      setNewPhaseStart(nextStart);
      setNewPhaseEnd(shiftDay(nextStart, 7));
    }
  };

  const activePhaseTasks = activePhase
    ? projTasks
        .filter((t) => t.phaseId === activePhase.id)
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    : [];
  const activePhaseProgress = calculateProgress(activePhaseTasks);
  const activeDensity = activePhase
    ? getPhaseWorkloadDensity(activePhase, projTasks, todayKey)
    : null;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={project.title}
        titleBadge={
          <Badge
            dotColor={palette.dot}
            tone={
              project.status === 'completed'
                ? 'success'
                : project.status === 'archived'
                  ? 'neutral'
                  : 'accent'
            }
          >
            {project.status === 'completed'
              ? 'Đã xong'
              : project.status === 'archived'
                ? 'Lưu trữ'
                : 'Đang chạy'}
          </Badge>
        }
        maxWidth="lg"
      >
        <Stack gap={4}>
          {/* Project Overview & Actions */}
          <div className="flex flex-col gap-3">
            {project.description && (
              <p className="text-[13px] text-[var(--ds-text-secondary)]">{project.description}</p>
            )}

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <ProgressBar
                  value={projProgress.completed}
                  max={projProgress.total || 1}
                  customColor={palette.dot}
                />
              </div>
              <span className="text-[13px] font-semibold tabular-nums text-[var(--ds-text-primary)]">
                {projProgress.total === 0
                  ? '0 công việc'
                  : `${projProgress.completed}/${projProgress.total} (${projProgress.percent}%)`}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                leftIcon="edit"
                onClick={() => {
                  setRenameProjDraft(project.title);
                  setRenameProjOpen(true);
                }}
              >
                Đổi tên
              </Button>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={project.status === 'completed' ? 'refresh' : 'check-ring'}
                  onClick={() =>
                    onUpdateProject(project.id, {
                      status: project.status === 'completed' ? 'active' : 'completed',
                    })
                  }
                >
                  {project.status === 'completed' ? 'Mở lại' : 'Hoàn thành'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon="folder"
                  onClick={() =>
                    onUpdateProject(project.id, {
                      status: project.status === 'archived' ? 'active' : 'archived',
                    })
                  }
                >
                  {project.status === 'archived' ? 'Khôi phục' : 'Lưu trữ'}
                </Button>
                <IconButton
                  icon="trash"
                  label="Xóa dự án"
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmDeleteProjOpen(true)}
                />
              </div>
            </div>
          </div>

          <Divider />

          {/* Phase Roadmap Timeline */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[var(--ds-text-primary)]">
                Lộ trình giai đoạn
              </h3>
              <Button
                variant="secondary"
                size="sm"
                leftIcon="calendar-add"
                onClick={() => setAddPhaseOpen(true)}
              >
                Giai đoạn
              </Button>
            </div>

            {projPhases.length === 0 ? (
              <div className="rounded-[16px] bg-[var(--ds-bg-surface-secondary)] px-4 py-5 text-center">
                <p className="text-[13px] text-[var(--ds-text-muted)]">
                  Dự án chưa có giai đoạn nào.
                </p>
              </div>
            ) : (
              <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                {projPhases.map((phase, idx) => {
                  const phTasks = projTasks.filter((t) => t.phaseId === phase.id);
                  const phProgress = calculateProgress(phTasks);
                  const phDensity = getPhaseWorkloadDensity(phase, projTasks, todayKey);
                  const isSelected = activePhase?.id === phase.id;

                  return (
                    <div key={phase.id} className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedPhaseId(phase.id)}
                        className={`ds-transition-fast flex w-[176px] flex-col gap-1.5 rounded-[14px] border p-3 text-left cursor-pointer ${
                          isSelected
                            ? 'border-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)]'
                            : 'border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] hover:border-[var(--ds-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-[var(--ds-text-primary)]">
                            {phase.title}
                          </span>
                          {phDensity.isOverdue ? (
                            <span
                              title="Giai đoạn quá hạn"
                              className="h-2 w-2 shrink-0 rounded-full bg-[var(--ds-status-danger)]"
                            />
                          ) : phDensity.isCompressed ? (
                            <span
                              title="Khối lượng công việc cao"
                              className="h-2 w-2 shrink-0 rounded-full bg-[var(--ds-status-warning)]"
                            />
                          ) : null}
                        </div>

                        <span className="text-[11px] tabular-nums text-[var(--ds-text-muted)]">
                          {formatShortDate(phase.startDate)} – {formatShortDate(phase.endDate)}
                        </span>

                        <div className="mt-1 flex items-center gap-2">
                          <div className="flex-1">
                            <ProgressBar
                              value={phProgress.completed}
                              max={phProgress.total || 1}
                              size="sm"
                              customColor={palette.dot}
                            />
                          </div>
                          <span className="text-[11px] font-medium tabular-nums text-[var(--ds-text-secondary)]">
                            {phProgress.completed}/{phProgress.total}
                          </span>
                        </div>
                      </button>

                      {idx < projPhases.length - 1 && (
                        <Icon name="arrow-right" size="xs" tone="muted" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Phase Detail + Task List */}
          {activePhase && activeDensity && (
            <Card padding="none" radius="xl" className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-[var(--ds-border-subtle)] bg-[var(--ds-bg-surface-secondary)]/65 px-4 py-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[15px] font-semibold text-[var(--ds-text-primary)]">
                      {activePhase.title}
                    </h4>
                    <span className="text-[12px] tabular-nums text-[var(--ds-text-muted)]">
                      {formatShortDate(activePhase.startDate)} –{' '}
                      {formatShortDate(activePhase.endDate)}
                    </span>
                    <span className="text-[12px] font-medium tabular-nums text-[var(--ds-text-secondary)]">
                      · {activePhaseProgress.completed}/{activePhaseProgress.total}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon="edit"
                      onClick={() => {
                        setRenamePhaseDraft(activePhase.title);
                        setRenamePhaseOpen(true);
                      }}
                    >
                      Tên
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon="calendar-range"
                      onClick={() => {
                        setEditStartDraft(activePhase.startDate);
                        setEditEndDraft(activePhase.endDate);
                        setEditPhaseDatesOpen(true);
                      }}
                    >
                      Đổi ngày
                    </Button>
                    <Button
                      variant="soft"
                      size="sm"
                      leftIcon="sliders"
                      onClick={() => onOpenRebalance(project.id, activePhase.id)}
                    >
                      Cân chỉnh
                    </Button>
                    <IconButton
                      icon="trash"
                      label="Xóa giai đoạn"
                      variant="danger"
                      size="sm"
                      onClick={() => setConfirmDeletePhaseOpen(true)}
                    />
                  </div>
                </div>

                {/* Contextual Phase Workload */}
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <Badge tone="neutral">{activeDensity.remainingTasks} còn lại</Badge>
                  <Badge tone="neutral">{activeDensity.remainingDays} ngày còn</Badge>
                  <Badge
                    tone={
                      activeDensity.isOverdue
                        ? 'danger'
                        : activeDensity.isCompressed
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {activeDensity.isOverdue
                      ? 'Quá hạn'
                      : activeDensity.isCompressed
                        ? `Cao (${activeDensity.tasksPerDay}/ngày)`
                        : `${activeDensity.tasksPerDay}/ngày`}
                  </Badge>
                  {activePhase.slipCount > 0 && (
                    <Badge tone="warning">Dời {activePhase.slipCount}×</Badge>
                  )}
                </div>
              </div>

              <div>
                {activePhaseTasks.length === 0 ? (
                  <div className="px-4 py-5 text-center text-[13px] text-[var(--ds-text-muted)]">
                    Chưa có công việc trong giai đoạn này.
                  </div>
                ) : (
                  activePhaseTasks.map((task) => {
                    const isDone = task.status === 'done';
                    const isOverdue = !isDone && task.scheduledDate < todayKey;
                    return (
                      <div
                        key={task.id}
                        className="group flex items-center justify-between gap-3 border-b border-[var(--ds-border-subtle)] px-4 py-2.5 last:border-b-0"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <Checkbox
                            checked={isDone}
                            onChange={() => onToggleProjectTask(task.id)}
                            ariaLabel={
                              isDone ? `Mở lại ${task.title}` : `Hoàn thành ${task.title}`
                            }
                            size="sm"
                          />
                          <span
                            className={`truncate text-[14px] ${
                              isDone
                                ? 'line-through text-[var(--ds-text-muted)]'
                                : 'font-medium text-[var(--ds-text-primary)]'
                            }`}
                          >
                            {task.title}
                          </span>
                          {task.isMit && !isDone && (
                            <Icon name="star-fill" size="xs" tone="accent" />
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDateOnCalendar(task.scheduledDate);
                              onClose();
                            }}
                            title="Xem ngày này trên Lịch"
                            className={`ds-transition-fast rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums cursor-pointer ${
                              isOverdue
                                ? 'bg-[var(--ds-status-danger-soft)] text-[var(--ds-status-danger)]'
                                : 'bg-[var(--ds-bg-surface-secondary)] text-[var(--ds-text-secondary)] hover:bg-[var(--ds-accent-soft)] hover:text-[var(--ds-accent-text)]'
                            }`}
                          >
                            {formatShortDate(task.scheduledDate)}
                          </button>
                          <IconButton
                            icon="trash"
                            label="Xóa công việc"
                            size="sm"
                            variant="danger"
                            onClick={() => onDeleteProjectTask(task.id)}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Open Add Task Pop-up scoped to this Project & Phase */}
              <div className="border-t border-[var(--ds-border-subtle)]">
                <button
                  type="button"
                  onClick={() => onOpenAddPhaseTask(project.id, activePhase.id)}
                  className="ds-transition-fast flex w-full items-center gap-2 px-4 py-3 text-left text-[13px] font-medium text-[var(--ds-text-muted)] cursor-pointer hover:bg-[var(--ds-bg-surface-secondary)] hover:text-[var(--ds-text-primary)]"
                >
                  <Icon name="add" size="sm" tone="accent" />
                  <span>Thêm công việc vào {activePhase.title}...</span>
                </button>
              </div>
            </Card>
          )}
        </Stack>
      </Dialog>

      {/* Stacked Pop-up: Add Phase */}
      <Dialog
        open={addPhaseOpen}
        onClose={() => setAddPhaseOpen(false)}
        title="Thêm giai đoạn mới"
        maxWidth="sm"
      >
        <form onSubmit={handleCreatePhase} className="flex flex-col gap-4">
          <TextInput
            label="Tên giai đoạn"
            value={newPhaseTitle}
            onChange={(e) => setNewPhaseTitle(e.target.value)}
            placeholder="VD: Thiết kế hệ thống..."
            autoFocus
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Từ ngày
              </label>
              <input
                type="date"
                value={newPhaseStart}
                onChange={(e) => {
                  const next = e.target.value;
                  setNewPhaseStart(next);
                  if (newPhaseEnd < next) setNewPhaseEnd(next);
                }}
                className="h-10 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[13px] text-[var(--ds-text-primary)]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Đến ngày
              </label>
              <input
                type="date"
                min={newPhaseStart}
                value={newPhaseEnd}
                onChange={(e) => setNewPhaseEnd(e.target.value)}
                className="h-10 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[13px] text-[var(--ds-text-primary)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddPhaseOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!newPhaseTitle.trim()}>
              Thêm giai đoạn
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Stacked Pop-up: Rename Project */}
      <Dialog
        open={renameProjOpen}
        onClose={() => setRenameProjOpen(false)}
        title="Đổi tên dự án"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (renameProjDraft.trim()) {
              onUpdateProject(project.id, { title: renameProjDraft });
              setRenameProjOpen(false);
            }
          }}
          className="flex flex-col gap-4"
        >
          <TextInput
            label="Tên dự án"
            value={renameProjDraft}
            onChange={(e) => setRenameProjDraft(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenameProjOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!renameProjDraft.trim()}>
              Lưu
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Stacked Pop-up: Rename Phase */}
      <Dialog
        open={renamePhaseOpen}
        onClose={() => setRenamePhaseOpen(false)}
        title="Đổi tên giai đoạn"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (activePhase && renamePhaseDraft.trim()) {
              onUpdatePhaseTitle(activePhase.id, renamePhaseDraft);
              setRenamePhaseOpen(false);
            }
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

      {/* Stacked Pop-up: Edit Phase Dates */}
      <Dialog
        open={editPhaseDatesOpen}
        onClose={() => setEditPhaseDatesOpen(false)}
        title="Chỉnh ngày giai đoạn"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (activePhase && editEndDraft >= editStartDraft) {
              onUpdatePhaseDates(activePhase.id, editStartDraft, editEndDraft);
              setEditPhaseDatesOpen(false);
            }
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Từ ngày
              </label>
              <input
                type="date"
                value={editStartDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setEditStartDraft(next);
                  if (editEndDraft < next) setEditEndDraft(next);
                }}
                className="h-10 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[13px] text-[var(--ds-text-primary)]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--ds-text-secondary)]">
                Đến ngày
              </label>
              <input
                type="date"
                min={editStartDraft}
                value={editEndDraft}
                onChange={(e) => setEditEndDraft(e.target.value)}
                className="h-10 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-3 text-[13px] text-[var(--ds-text-primary)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditPhaseDatesOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={editEndDraft < editStartDraft}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Stacked Pop-up: Confirm Delete Project */}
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
                onClose();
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

      {/* Stacked Pop-up: Confirm Delete Phase */}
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
                if (activePhase) onDeletePhase(activePhase.id);
                setConfirmDeletePhaseOpen(false);
              }}
            >
              Xóa giai đoạn
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--ds-text-secondary)]">
          Xóa giai đoạn <strong className="text-[var(--ds-text-primary)]">{activePhase?.title}</strong> sẽ xóa toàn bộ công việc thuộc giai đoạn này.
        </p>
      </Dialog>
    </>
  );
}

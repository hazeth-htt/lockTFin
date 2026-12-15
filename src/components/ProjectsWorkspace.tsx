import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CollectionAddButton,
  Dialog,
  DropdownMenu,
  Icon,
  LayeredSurface,
  SegmentedControl,
  TextInput,
  projectAccentPalette,
} from '../design-system';
import {
  calculateProgress,
  formatShortDate,
  getPhaseWorkloadDensity,
} from '../lib/dates';
import { pickRelevantPhase } from '../lib/dailyViewModel';
import type { GoalColor, Phase, Project, ProjectStatus, ProjectTask } from '../types/planner';

interface ProjectsWorkspaceProps {
  todayKey: string;
  layoutMode?: 'rail' | 'full';
  projects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  onAddProject: (title: string, description: string, color: GoalColor) => Promise<Project | null>;
  onUpdateProject: (
    projectId: string,
    patch: Partial<Pick<Project, 'title' | 'description' | 'color' | 'status'>>
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onOpenProject: (projectId: string, phaseId?: string) => void;
}

const COLORS: GoalColor[] = ['violet', 'sky', 'emerald', 'amber', 'rose'];

export function ProjectsWorkspace({
  todayKey,
  layoutMode = 'rail',
  projects,
  phases,
  projectTasks,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onOpenProject,
}: ProjectsWorkspaceProps) {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjColor, setNewProjColor] = useState<GoalColor>('violet');
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { completedCount, archivedCount, filteredProjects } = useMemo(() => {
    let completed = 0;
    let archived = 0;
    const filtered: Project[] = [];
    for (const p of projects) {
      if (p.status === 'completed') completed += 1;
      else if (p.status === 'archived') archived += 1;
      if (p.status === statusFilter) filtered.push(p);
    }
    return {
      completedCount: completed,
      archivedCount: archived,
      filteredProjects: filtered,
    };
  }, [projects, statusFilter]);

  const phasesByProject = useMemo(() => {
    const map = new Map<string, Phase[]>();
    for (const ph of phases) {
      const list = map.get(ph.projectId);
      if (list) list.push(ph);
      else map.set(ph.projectId, [ph]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));
    }
    return map;
  }, [phases]);

  const tasksByProject = useMemo(() => {
    const map = new Map<string, ProjectTask[]>();
    for (const t of projectTasks) {
      const list = map.get(t.projectId);
      if (list) list.push(t);
      else map.set(t.projectId, [t]);
    }
    return map;
  }, [projectTasks]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim() || createBusy) return;
    setCreateBusy(true);
    setCreateError(null);
    try {
      const created = await onAddProject(newProjTitle, newProjDesc, newProjColor);
      if (!created) {
        setCreateError('Không thể tạo dự án lúc này. Vui lòng thử lại.');
        return;
      }
      setNewProjTitle('');
      setNewProjDesc('');
      setCreateOpen(false);
      setStatusFilter('active');
      onOpenProject(created.id);
    } finally {
      setCreateBusy(false);
    }
  };

  const confirmDeleteProject = confirmDeleteId
    ? projects.find((p) => p.id === confirmDeleteId) ?? null
    : null;

  return (
    <section className="flex min-w-0 flex-col gap-3 lg:h-full lg:min-h-0">
      {/* Top-aligned Projects Header (hidden on mobile because MobileHeader shows Dự án + Add) */}
      <div className="hidden shrink-0 items-center justify-between gap-3 lg:flex">
        <h2 className="font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--ds-text-primary)]">
          Dự án
        </h2>

        <DropdownMenu
          triggerLabel="Tùy chọn hiển thị dự án"
          items={[
            {
              id: 'archived',
              label:
                statusFilter === 'archived'
                  ? 'Xem dự án đang thực hiện'
                  : archivedCount > 0
                    ? `Xem kho lưu trữ (${archivedCount})`
                    : 'Xem kho lưu trữ',
              icon: 'folder',
              onSelect: () =>
                setStatusFilter((curr) => (curr === 'archived' ? 'active' : 'archived')),
            },
          ]}
        />
      </div>

      {/* Status Filter + Archive menu (mobile) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<'active' | 'completed'>
            ariaLabel="Lọc trạng thái dự án"
            size="sm"
            value={statusFilter === 'completed' ? 'completed' : 'active'}
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: 'active', label: 'Đang thực hiện' },
              {
                value: 'completed',
                label: 'Hoàn thành',
                badge: completedCount > 0 ? completedCount : undefined,
              },
            ]}
          />

          {statusFilter === 'archived' && (
            <Badge tone="neutral" icon="folder">
              Kho lưu trữ
            </Badge>
          )}
        </div>

        <div className="lg:hidden">
          <DropdownMenu
            triggerLabel="Tùy chọn hiển thị dự án"
            items={[
              {
                id: 'archived',
                label:
                  statusFilter === 'archived'
                    ? 'Xem dự án đang thực hiện'
                    : archivedCount > 0
                      ? `Xem kho lưu trữ (${archivedCount})`
                      : 'Xem kho lưu trữ',
                icon: 'folder',
                onSelect: () =>
                  setStatusFilter((curr) => (curr === 'archived' ? 'active' : 'archived')),
              },
            ]}
          />
        </div>
        <div className="hidden lg:block">
          <Button
            variant="primary"
            size="sm"
            leftIcon="add"
            onClick={() => setCreateOpen(true)}
          >
            Tạo dự án
          </Button>
        </div>
      </div>

      {/* Project Cards List (independently scrollable on desktop) */}
      <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-0.5">
        {filteredProjects.length === 0 ? (
          <Card padding="md" radius="lg" className="text-center">
            <p className="text-[14px] font-medium text-[var(--ds-text-muted)]">
              {statusFilter === 'completed'
                ? 'Chưa có dự án hoàn thành'
                : statusFilter === 'archived'
                  ? 'Kho lưu trữ trống'
                  : 'Chưa có dự án'}
            </p>
            {statusFilter === 'active' && (
              <div className="lg:hidden">
                <CollectionAddButton
                  placement="empty"
                  label="Tạo dự án"
                  onClick={() => setCreateOpen(true)}
                />
              </div>
            )}
          </Card>
        ) : (
          <div
            className={
              layoutMode === 'full'
                ? 'grid grid-cols-1 gap-3 pb-1 md:grid-cols-2 xl:grid-cols-3'
                : 'flex flex-col gap-2.5 pb-1'
            }
          >
            {filteredProjects.map((project) => {
            const projPhases = phasesByProject.get(project.id) ?? [];
            const projTasks = tasksByProject.get(project.id) ?? [];
            const relevant = pickRelevantPhase(projPhases, projTasks, todayKey);
            const displayedTasks = relevant.phase
              ? projTasks.filter((t) => t.phaseId === relevant.phase!.id)
              : projTasks;
            const displayedProgress = calculateProgress(displayedTasks);

            const hasOverduePhase = projPhases.some(
              (ph) => getPhaseWorkloadDensity(ph, projTasks, todayKey).isOverdue
            );
            const hasCompressedPhase =
              !hasOverduePhase &&
              projPhases.some(
                (ph) => getPhaseWorkloadDensity(ph, projTasks, todayKey).isCompressed
              );

            const hasInnerContent =
              Boolean(relevant.phase) ||
              displayedProgress.total > 0 ||
              hasOverduePhase ||
              hasCompressedPhase;

            return (
              <LayeredSurface
                key={project.id}
                palette={project.color}
                seedKey={project.id}
                intensity="balanced"
                radius="lg"
                interactive
                contentPadding="sm"
                className="group cursor-pointer"
                onClick={() =>
                  onOpenProject(project.id, relevant.phase?.id)
                }
                header={
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenProject(project.id, relevant.phase?.id);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-[6px] text-left text-[var(--mesh-fg)] cursor-pointer"
                    >
                      <Icon name="folder" size="sm" tone="inherit" />
                      <h3 className="font-display truncate text-[18px] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--mesh-fg)]">
                        {project.title}
                      </h3>
                    </button>

                    <div
                      className="shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu
                        triggerLabel={`Tùy chọn cho ${project.title}`}
                        triggerVariant="on-mesh"
                        items={[
                          {
                            id: 'open',
                            label: 'Mở dự án',
                            icon: 'layers',
                            onSelect: () =>
                              onOpenProject(project.id, relevant.phase?.id),
                          },
                          {
                            id: 'toggle-complete',
                            label:
                              project.status === 'completed' ? 'Mở lại dự án' : 'Đánh dấu xong',
                            icon: project.status === 'completed' ? 'refresh' : 'check-ring',
                            onSelect: () =>
                              onUpdateProject(project.id, {
                                status: project.status === 'completed' ? 'active' : 'completed',
                              }),
                          },
                          {
                            id: 'archive',
                            label:
                              project.status === 'archived' ? 'Khôi phục dự án' : 'Lưu trữ dự án',
                            icon: 'folder',
                            onSelect: () =>
                              onUpdateProject(project.id, {
                                status: project.status === 'archived' ? 'active' : 'archived',
                              }),
                          },
                          {
                            id: 'delete',
                            label: 'Xóa dự án',
                            icon: 'trash',
                            tone: 'danger',
                            onSelect: () => setConfirmDeleteId(project.id),
                          },
                        ]}
                      />
                    </div>
                  </div>
                }
                footer={
                  projPhases.length > 0 ? (
                    <div className="flex items-center justify-end text-[11px] font-medium text-[var(--mesh-fg)] opacity-85">
                      <span>{projPhases.length} giai đoạn</span>
                    </div>
                  ) : undefined
                }
              >
                {hasInnerContent ? (
                  <div className="flex flex-col gap-2">
                    {/* Relevant Phase & Planned Dates */}
                    {relevant.phase && (
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate font-medium text-[var(--ds-text-secondary)]">
                          {relevant.phase.title}
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--ds-text-muted)]">
                          {formatShortDate(relevant.phase.startDate)} –{' '}
                          {formatShortDate(relevant.phase.endDate)}
                        </span>
                      </div>
                    )}

                    {/* Segmented Progress for displayed Phase */}
                    {displayedProgress.total > 0 && (() => {
                      const segmentCount = Math.min(displayedProgress.total, 20);
                      const filledCount =
                        displayedProgress.total <= 20
                          ? displayedProgress.completed
                          : Math.round(
                              (displayedProgress.completed / displayedProgress.total) * segmentCount
                            );
                      return (
                        <div
                          role="progressbar"
                          aria-label={`${displayedProgress.completed}/${displayedProgress.total} công việc (${displayedProgress.percent}%)`}
                          aria-valuenow={displayedProgress.completed}
                          aria-valuemin={0}
                          aria-valuemax={displayedProgress.total}
                          title={`${displayedProgress.completed}/${displayedProgress.total} công việc (${displayedProgress.percent}%)`}
                          className="flex w-full items-center gap-1"
                        >
                          {Array.from({ length: segmentCount }).map((_, idx) => (
                            <span
                              key={idx}
                              aria-hidden="true"
                              className="h-[6px] flex-1 rounded-full transition-colors"
                              style={{
                                backgroundColor:
                                  idx < filledCount
                                    ? 'var(--mesh-progress-fill)'
                                    : 'var(--mesh-progress-track)',
                              }}
                            />
                          ))}
                        </div>
                      );
                    })()}

                    {/* Conditional Natural Warnings Only */}
                    {(hasOverduePhase || hasCompressedPhase) && (
                      <div className="flex flex-wrap gap-1.5">
                        {hasOverduePhase && (
                          <Badge tone="danger" icon="alarm">
                            Chậm dự kiến
                          </Badge>
                        )}
                        {hasCompressedPhase && (
                          <Badge tone="warning" icon="info">
                            Khối lượng cao
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[12px] text-[var(--ds-text-muted)]">
                    Mở dự án để thêm giai đoạn
                  </p>
                )}
              </LayeredSurface>
            );
          })}
          </div>
        )}
      </div>

      {/* Mobile Add Project button below populated active project list */}
      {statusFilter === 'active' && filteredProjects.length > 0 && (
        <div className="lg:hidden">
          <CollectionAddButton
            placement="footer"
            label="Tạo dự án"
            onClick={() => setCreateOpen(true)}
            className="shrink-0 pt-0.5"
          />
        </div>
      )}

      {/* Create Project Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo dự án mới"
        maxWidth="sm"
      >
        <form onSubmit={handleCreateProject} className="flex flex-col gap-4">
          <TextInput
            label="Tên dự án"
            value={newProjTitle}
            onChange={(e) => setNewProjTitle(e.target.value)}
            placeholder="Ví dụ: Nghiên cứu giáo dục..."
            autoFocus
          />
          <TextInput
            label="Mô tả ngắn (tùy chọn)"
            value={newProjDesc}
            onChange={(e) => setNewProjDesc(e.target.value)}
            placeholder="Mục tiêu chính..."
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
                  aria-pressed={newProjColor === c}
                  aria-label={`Màu ${projectAccentPalette[c].label}`}
                  onClick={() => setNewProjColor(c)}
                  style={{ backgroundColor: projectAccentPalette[c].dot }}
                  className={`h-6 w-6 rounded-full cursor-pointer transition ${
                    newProjColor === c
                      ? 'ring-2 ring-[var(--ds-text-primary)] ring-offset-2 ring-offset-[var(--ds-bg-surface)]'
                      : 'opacity-55 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {createError && (
            <p role="alert" className="rounded-[10px] bg-[var(--ds-status-danger-soft)] px-3 py-2 text-[12px] font-medium text-[var(--ds-status-danger)]">
              {createError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" loading={createBusy} disabled={!newProjTitle.trim() || createBusy}>
              Tạo dự án
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Project Confirmation */}
      <Dialog
        open={Boolean(confirmDeleteProject)}
        onClose={() => setConfirmDeleteId(null)}
        title="Xóa dự án?"
        maxWidth="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDeleteId(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirmDeleteProject) {
                  onDeleteProject(confirmDeleteProject.id);
                }
                setConfirmDeleteId(null);
              }}
            >
              Xóa vĩnh viễn
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--ds-text-secondary)]">
          Xóa dự án <strong className="text-[var(--ds-text-primary)]">{confirmDeleteProject?.title}</strong> sẽ xóa toàn bộ các giai đoạn và công việc thuộc dự án này.
        </p>
      </Dialog>
    </section>
  );
}

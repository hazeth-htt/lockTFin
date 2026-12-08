import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DropdownMenu,
  ProgressBar,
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
  projects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  onAddProject: (title: string, description: string, color: GoalColor) => Promise<Project | null>;
  onUpdateProject: (
    projectId: string,
    patch: Partial<Pick<Project, 'title' | 'description' | 'color' | 'status'>>
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onOpenProjectRoadmap: (projectId: string, phaseId?: string) => void;
}

const COLORS: GoalColor[] = ['violet', 'sky', 'emerald', 'amber', 'rose'];

export function ProjectsWorkspace({
  todayKey,
  projects,
  phases,
  projectTasks,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onOpenProjectRoadmap,
}: ProjectsWorkspaceProps) {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjColor, setNewProjColor] = useState<GoalColor>('violet');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const completedCount = projects.filter((p) => p.status === 'completed').length;
  const archivedCount = projects.filter((p) => p.status === 'archived').length;
  const filteredProjects = projects.filter((p) => p.status === statusFilter);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim()) return;
    const created = await onAddProject(newProjTitle, newProjDesc, newProjColor);
    setNewProjTitle('');
    setNewProjDesc('');
    setCreateOpen(false);
    setStatusFilter('active');
    if (created) {
      onOpenProjectRoadmap(created.id);
    }
  };

  const statusSummaryLabel =
    statusFilter === 'active'
      ? `${activeCount} đang chạy`
      : statusFilter === 'completed'
        ? `${completedCount} đã hoàn thành`
        : `${archivedCount} đang lưu trữ`;

  const confirmDeleteProject = confirmDeleteId
    ? projects.find((p) => p.id === confirmDeleteId) ?? null
    : null;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      {/* Top-aligned Projects Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[var(--ds-text-primary)]">
            Dự án
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--ds-text-secondary)]">
            {statusSummaryLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="primary"
            size="sm"
            leftIcon="add"
            onClick={() => setCreateOpen(true)}
          >
            Dự án
          </Button>
          <DropdownMenu
            triggerLabel="Tùy chọn hiển thị dự án"
            items={[
              {
                id: 'archived',
                label:
                  statusFilter === 'archived'
                    ? 'Xem dự án đang chạy'
                    : `Xem kho lưu trữ (${archivedCount})`,
                icon: 'folder',
                onSelect: () =>
                  setStatusFilter((curr) => (curr === 'archived' ? 'active' : 'archived')),
              },
            ]}
          />
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl<'active' | 'completed'>
          ariaLabel="Lọc trạng thái dự án"
          size="sm"
          value={statusFilter === 'completed' ? 'completed' : 'active'}
          onChange={(val) => setStatusFilter(val)}
          options={[
            { value: 'active', label: 'Đang chạy' },
            {
              value: 'completed',
              label: 'Đã xong',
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

      {/* Project Cards List */}
      {filteredProjects.length === 0 ? (
        <Card padding="md" radius="xl" className="text-center">
          <p className="text-[14px] font-medium text-[var(--ds-text-primary)]">
            {statusFilter === 'completed'
              ? 'Chưa có dự án hoàn thành'
              : statusFilter === 'archived'
                ? 'Kho lưu trữ trống'
                : 'Chưa có dự án'}
          </p>
          <p className="mt-1 text-[13px] text-[var(--ds-text-muted)]">
            {statusFilter === 'active'
              ? 'Bấm + Dự án ở góc trên để tạo mục tiêu và lộ trình giai đoạn.'
              : 'Các dự án thuộc nhóm này sẽ hiển thị tại đây.'}
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredProjects.map((project) => {
            const palette = projectAccentPalette[project.color] ?? projectAccentPalette.violet;
            const projPhases = phases
              .filter((ph) => ph.projectId === project.id)
              .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));
            const projTasks = projectTasks.filter((t) => t.projectId === project.id);
            const projProgress = calculateProgress(projTasks);
            const relevant = pickRelevantPhase(projPhases, projTasks, todayKey);

            const hasOverduePhase = projPhases.some(
              (ph) => getPhaseWorkloadDensity(ph, projTasks, todayKey).isOverdue
            );
            const hasCompressedPhase =
              !hasOverduePhase &&
              projPhases.some(
                (ph) => getPhaseWorkloadDensity(ph, projTasks, todayKey).isCompressed
              );

            const phaseLabel =
              relevant.totalPhases > 0 && relevant.phaseIndex >= 0
                ? `Giai đoạn ${relevant.phaseIndex + 1}/${relevant.totalPhases}`
                : null;

            return (
              <Card
                key={project.id}
                padding="md"
                radius="xl"
                className="ds-transition-fast group cursor-pointer hover:border-[var(--ds-accent-primary)]/50 hover:shadow-[var(--ds-shadow-floating)]"
                onClick={() =>
                  onOpenProjectRoadmap(project.id, relevant.phase?.id)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenProjectRoadmap(project.id, relevant.phase?.id);
                  }
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: palette.dot }}
                    />
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold leading-snug text-[var(--ds-text-primary)] group-hover:text-[var(--ds-accent-text)]">
                        {project.title}
                      </h3>
                      {phaseLabel && (
                        <p className="mt-0.5 text-[12px] text-[var(--ds-text-muted)]">
                          {phaseLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className="shrink-0"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <DropdownMenu
                      triggerLabel={`Tùy chọn cho ${project.title}`}
                      items={[
                        {
                          id: 'open',
                          label: 'Mở lộ trình',
                          icon: 'layers',
                          onSelect: () =>
                            onOpenProjectRoadmap(project.id, relevant.phase?.id),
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

                {/* Relevant Phase & Date Range */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  {relevant.phase ? (
                    <>
                      <span className="truncate font-medium text-[var(--ds-text-secondary)]">
                        {relevant.phase.title}
                      </span>
                      <span className="shrink-0 text-[12px] tabular-nums text-[var(--ds-text-muted)]">
                        {formatShortDate(relevant.phase.startDate)} –{' '}
                        {formatShortDate(relevant.phase.endDate)}
                      </span>
                    </>
                  ) : (
                    <span className="text-[12px] text-[var(--ds-text-muted)]">
                      Chưa thiết lập giai đoạn
                    </span>
                  )}
                </div>

                {/* Overall Progress */}
                <div className="mt-3">
                  <ProgressBar
                    value={projProgress.completed}
                    max={projProgress.total || 1}
                    size="sm"
                    customColor={palette.dot}
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[12px] tabular-nums">
                    <span className="text-[var(--ds-text-muted)]">
                      {projProgress.total === 0
                        ? 'Chưa có công việc'
                        : `${projProgress.completed}/${projProgress.total} công việc`}
                    </span>
                    {projProgress.total > 0 && (
                      <span className="font-semibold text-[var(--ds-text-primary)]">
                        {projProgress.percent}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Conditional Warnings Only */}
                {(hasOverduePhase || hasCompressedPhase) && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {hasOverduePhase && (
                      <Badge tone="danger" icon="alarm">
                        Giai đoạn quá hạn
                      </Badge>
                    )}
                    {hasCompressedPhase && (
                      <Badge tone="warning" icon="info">
                        Khối lượng công việc cao
                      </Badge>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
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

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={!newProjTitle.trim()}>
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

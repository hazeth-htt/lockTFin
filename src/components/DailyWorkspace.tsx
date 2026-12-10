import { useMemo, useState } from 'react';
import {
  Button,
  CalendarGrid,
  Card,
  CollectionAddButton,
  DatePicker,
  Dialog,
  Icon,
  IconButton,
  LayeredSurface,
  ProgressBar,
  SegmentedControl,
} from '../design-system';
import { generateAdaptiveSchedule } from '../lib/adaptiveScheduler';
import {
  formatDisplayDate,
  formatDisplayMonth,
  formatShortDate,
  getCompactMonthCalendarGrid,
  getWeekCalendarStrip,
  shiftDay,
} from '../lib/dates';
import {
  buildDailyWorkspaceModel,
  buildDayDotColorsMap,
  type DailyTaskItem,
  type TaskSourceFilter,
} from '../lib/dailyViewModel';
import { projectAccentPalette } from '../design-system/tokens';
import type { DailyTodo, Phase, Project, ProjectTask } from '../types/planner';
import {
  DailyTaskList,
  MobileTaskFilterControl,
  TASK_FILTER_OPTIONS,
} from './DailyTaskList';

interface DailyWorkspaceProps {
  userId?: string | null;
  monthKey: string;
  selectedDateKey: string;
  todayKey: string;
  projects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedTaskKey: string | null;
  onSelectTask: (item: DailyTaskItem) => void;
  onStartFocus?: (item: DailyTaskItem) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
  onOpenQuickAdd: () => void;
  onToggleProjectTask: (taskId: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onRescheduleProjectTask: (
    taskId: string,
    newDate: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProjectTask: (taskId: string) => void;
  onToggleDailyTodo: (todoId: string) => void;
  onRescheduleDailyTodo: (
    todoId: string,
    newDateKey: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onRescheduleBatch: (
    items: Array<{ type: 'project_task' | 'daily_todo'; id: string; newDate: string }>
  ) => Promise<{ ok: boolean; updatedCount: number; skippedCount: number; error?: string }>;
  onDeleteDailyTodo: (todoId: string) => void;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function DailyWorkspace({
  userId = null,
  monthKey,
  selectedDateKey,
  todayKey,
  projects,
  phases,
  projectTasks,
  dailyTodos,
  searchQuery,
  onSearchChange: _onSearchChange,
  selectedTaskKey,
  onSelectTask,
  onStartFocus,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onOpenQuickAdd,
  onToggleProjectTask,
  onToggleProjectTaskMit,
  onRescheduleProjectTask,
  onDeleteProjectTask,
  onToggleDailyTodo,
  onRescheduleDailyTodo,
  onRescheduleBatch,
  onDeleteDailyTodo,
}: DailyWorkspaceProps) {
  const [monthCalendarOpen, setMonthCalendarOpen] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<TaskSourceFilter>('all');
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});
  const [applyBusy, setApplyBusy] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const monthCells = useMemo(() => getCompactMonthCalendarGrid(monthKey), [monthKey]);
  const weekCells = useMemo(
    () => getWeekCalendarStrip(selectedDateKey, monthKey),
    [selectedDateKey, monthKey]
  );
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const model = useMemo(
    () =>
      buildDailyWorkspaceModel({
        projects,
        projectTasks,
        dailyTodos,
        selectedDateKey,
        todayKey,
        sourceFilter,
        searchQuery,
      }),
    [projects, projectTasks, dailyTodos, selectedDateKey, todayKey, sourceFilter, searchQuery]
  );

  const dayDotColorsMap = useMemo(
    () => buildDayDotColorsMap(projects, projectTasks, dailyTodos, projectAccentPalette),
    [projects, projectTasks, dailyTodos]
  );

  const getDayDotColors = (dateKey: string): string[] => dayDotColorsMap.get(dateKey) ?? [];

  const monthGridData = useMemo(
    () =>
      monthCalendarOpen
        ? monthCells.map((cell) => ({
            ...cell,
            dotColors: dayDotColorsMap.get(cell.dateKey) ?? [],
          }))
        : [],
    [monthCalendarOpen, monthCells, dayDotColorsMap]
  );

  const isTodaySelected = selectedDateKey === todayKey;
  const tomorrowKey = shiftDay(todayKey, 1);

  const adaptiveSummary = useMemo(
    () =>
      rescheduleOpen && model.overdueItems.length > 0
        ? generateAdaptiveSchedule({
            projects,
            phases,
            projectTasks,
            dailyTodos,
            todayKey,
          })
        : null,
    [rescheduleOpen, model.overdueItems.length, projects, phases, projectTasks, dailyTodos, todayKey]
  );

  const proposalMap = useMemo(() => {
    const map = new Map<string, NonNullable<typeof adaptiveSummary>['proposals'][number]>();
    if (adaptiveSummary) {
      for (const p of adaptiveSummary.proposals) {
        map.set(p.key, p);
      }
    }
    return map;
  }, [adaptiveSummary]);

  const handleApplyBatchReschedule = async () => {
    const batchItems = model.overdueItems
      .map((item) => {
        const proposal = proposalMap.get(item.key);
        const targetDate = draftDates[item.key] || proposal?.proposedDate || '';
        if (!targetDate) return null;
        return {
          type: item.type,
          id: item.task.id,
          newDate: targetDate,
        };
      })
      .filter((x): x is { type: 'project_task' | 'daily_todo'; id: string; newDate: string } => Boolean(x));

    if (batchItems.length === 0) return;

    setApplyBusy(true);
    setRescheduleError(null);
    try {
      const res = await onRescheduleBatch(batchItems);
      if (!res.ok) {
        setRescheduleError(res.error || 'Không thể cập nhật lịch thực hiện.');
        return;
      }
      setDraftDates((prev) => {
        const next = { ...prev };
        for (const item of batchItems) {
          delete next[`${item.type}:${item.id}`];
        }
        return next;
      });
      if (res.skippedCount === batchItems.length) {
        setRescheduleError('Các công việc đã hoàn thành hoặc không còn tồn tại.');
      } else {
        setRescheduleOpen(false);
      }
    } finally {
      setApplyBusy(false);
    }
  };

  const handleSingleReschedule = async (item: DailyTaskItem, nextDate: string) => {
    setRescheduleError(null);
    if (item.type === 'project_task') {
      const res = await onRescheduleProjectTask(item.task.id, nextDate);
      if (!res.ok) {
        setRescheduleError(res.error || 'Không thể dời sang ngày này.');
      }
    } else {
      const res = await onRescheduleDailyTodo(item.task.id, nextDate);
      if (!res.ok) {
        setRescheduleError(res.error || 'Không thể dời sang ngày này.');
      }
    }
  };

  const overdueNoticeSlot =
    model.overdueItems.length > 0 ? (
      <div className="border-b border-[var(--ds-border-subtle)]">
        <button
          type="button"
          aria-expanded={rescheduleOpen}
          onClick={() => setRescheduleOpen((v) => !v)}
          className="ds-transition-fast flex w-full items-center justify-between gap-2 bg-[var(--ds-status-warning-soft)]/55 px-3.5 py-2 text-left cursor-pointer hover:bg-[var(--ds-status-warning-soft)]/80"
        >
          <span className="inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-[var(--ds-status-warning)]">
            <Icon name="alarm" size="xs" />
            <span className="truncate">
              Có {model.overdueItems.length} công việc cần lên lịch lại
            </span>
          </span>
          <Icon
            name={rescheduleOpen ? 'chevron-down' : 'chevron-right'}
            size="xs"
            tone="muted"
          />
        </button>

        {rescheduleOpen && (
          <div className="flex flex-col gap-2 bg-[var(--ds-bg-surface-secondary)]/55 px-3.5 py-2.5">
            {adaptiveSummary && (
              <p className="text-[12px] leading-relaxed text-[var(--ds-text-secondary)]">
                {adaptiveSummary.summarySentence}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              {model.overdueItems.map((item) => {
                const proposal = proposalMap.get(item.key);
                const chosenDate = draftDates[item.key] ?? proposal?.proposedDate ?? '';
                const project =
                  item.type === 'project_task'
                    ? projectMap.get(item.task.projectId)
                    : undefined;
                const dotColor = project
                  ? projectAccentPalette[project.color].dot
                  : undefined;

                return (
                  <div
                    key={item.key}
                    className="flex flex-col gap-1.5 rounded-[12px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-2.5 py-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectTask(item)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          {dotColor && (
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                          )}
                          <span className="truncate text-[13px] font-medium text-[var(--ds-text-primary)] hover:text-[var(--ds-accent-text)]">
                            {item.title}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ds-text-muted)]">
                          <span>Ngày cũ: {formatShortDate(item.dateKey)}</span>
                          {proposal?.reason && (
                            <span className="text-[var(--ds-text-secondary)]">
                              · {proposal.reason}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleSingleReschedule(item, todayKey)}
                          className="ds-transition-fast rounded-[8px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-2 py-1 text-[11px] font-medium text-[var(--ds-text-primary)] cursor-pointer hover:border-[var(--ds-accent-primary)] hover:text-[var(--ds-accent-text)]"
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSingleReschedule(item, tomorrowKey)}
                          className="ds-transition-fast rounded-[8px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-2 py-1 text-[11px] font-medium text-[var(--ds-text-primary)] cursor-pointer hover:border-[var(--ds-accent-primary)] hover:text-[var(--ds-accent-text)]"
                        >
                          Ngày mai
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--ds-text-secondary)]">
                        <span>Đề xuất:</span>
                        <DatePicker
                          size="sm"
                          aria-label={`Ngày đề xuất cho ${item.title}`}
                          value={chosenDate}
                          onChange={(nextDate) =>
                            setDraftDates((prev) => ({
                              ...prev,
                              [item.key]: nextDate,
                            }))
                          }
                        />
                      </div>

                      {chosenDate && (
                        <button
                          type="button"
                          onClick={() => void handleSingleReschedule(item, chosenDate)}
                          className="ds-transition-fast text-[11px] font-medium text-[var(--ds-accent-text)] cursor-pointer hover:underline"
                        >
                          Đổi ngay
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {rescheduleError && (
              <div
                role="alert"
                className="rounded-[10px] bg-[var(--ds-status-danger-soft)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--ds-status-danger)]"
              >
                {rescheduleError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-0.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRescheduleOpen(false)}
              >
                Để sau
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={applyBusy}
                disabled={
                  applyBusy ||
                  model.overdueItems.every(
                    (item) => !(draftDates[item.key] || proposalMap.get(item.key)?.proposedDate)
                  )
                }
                onClick={() => void handleApplyBatchReschedule()}
              >
                Áp dụng đề xuất
              </Button>
            </div>
          </div>
        )}
      </div>
    ) : null;

  return (
    <section className="flex min-w-0 flex-col gap-3 lg:h-full lg:min-h-0">
      {/* 1. Desktop DateHeader (hidden on mobile because MobileHeader already shows it) */}
      <div className="hidden shrink-0 flex-wrap items-baseline justify-between gap-2 lg:flex">
        <h2 className="font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--ds-text-primary)]">
          {isTodaySelected ? 'Hôm nay' : formatDisplayDate(selectedDateKey)}
        </h2>
      </div>

      {/* 2. Compact Weekly Calendar */}
      <Card padding="none" radius="lg" className="shrink-0 px-2.5 py-2 sm:px-3 sm:py-2.5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonthCalendarOpen(true)}
              className="ds-transition-fast inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[13px] font-semibold text-[var(--ds-text-primary)] cursor-pointer hover:bg-[var(--ds-bg-surface-secondary)]"
            >
              <Icon name="calendar" size="xs" tone="accent" />
              <span>{formatDisplayMonth(monthKey)}</span>
              <Icon name="chevron-down" size="xs" tone="muted" />
            </button>

            <div className="flex items-center gap-0.5">
              <IconButton
                icon="chevron-left"
                label="Tuần trước"
                size="sm"
                onClick={() => onSelectDate(shiftDay(selectedDateKey, -7))}
              />
              <IconButton
                icon="chevron-right"
                label="Tuần sau"
                size="sm"
                onClick={() => onSelectDate(shiftDay(selectedDateKey, 7))}
              />
            </div>
          </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {weekCells.map((cell, idx) => {
                const isSelected = cell.dateKey === selectedDateKey;
                const isToday = cell.dateKey === todayKey;
                const dots = getDayDotColors(cell.dateKey);

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDate(cell.dateKey)}
                    aria-label={cell.dateKey}
                    aria-current={isToday ? 'date' : undefined}
                    aria-selected={isSelected}
                    className={`ds-transition-fast flex flex-col items-center gap-1 rounded-[10px] py-1 cursor-pointer ${
                      cell.inCurrentMonth ? '' : 'opacity-45'
                    } hover:bg-[var(--ds-bg-surface-secondary)]/70`}
                  >
                    <span
                      className={`text-[11px] font-medium leading-none ${
                        isToday
                          ? 'font-semibold text-[var(--ds-accent-text)]'
                          : 'text-[var(--ds-text-muted)]'
                      }`}
                    >
                      {WEEKDAYS[idx]}
                    </span>

                    <span
                      className={`ds-transition-fast inline-flex h-8 w-8 items-center justify-center rounded-full text-[13px] tabular-nums ${
                        isSelected
                          ? 'bg-[var(--ds-accent-strong)] font-semibold text-[var(--ds-accent-foreground)]'
                          : isToday
                            ? 'ring-1.5 ring-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)] font-semibold text-[var(--ds-accent-text)]'
                            : 'font-medium text-[var(--ds-text-primary)]'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    <span className="flex h-1 items-center gap-0.5">
                      {dots.map((dot, i) => (
                        <span
                          key={i}
                          aria-hidden="true"
                          className="h-1 w-1 rounded-full"
                          style={{ backgroundColor: dot }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
      </Card>

      {/* Month Calendar Pop-up */}
      <Dialog
        open={monthCalendarOpen}
        onClose={() => setMonthCalendarOpen(false)}
        title="Chọn ngày"
        maxWidth="sm"
      >
        <CalendarGrid
          monthLabel={formatDisplayMonth(monthKey)}
          cells={monthGridData}
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          onSelectDate={(dateKey) => {
            onSelectDate(dateKey);
            setMonthCalendarOpen(false);
          }}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
          onJumpToday={() => {
            onSelectDate(todayKey);
            setMonthCalendarOpen(false);
          }}
        />
      </Dialog>

      {/* 3. TaskSection: Calm Neutral Layered Shell + Unified DailyTaskList */}
      <LayeredSurface
        palette="neutral"
        seedKey="daily-workspace"
        radius="lg"
        contentPadding="none"
        className="lg:min-h-0 lg:flex-1"
        contentClassName="flex flex-col overflow-hidden"
        header={
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <h3 className="font-display text-[18px] sm:text-[20px] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--mesh-fg)]">
                  Công việc
                </h3>
                {model.totalDayCount > 0 && (
                  <span className="text-[12px] font-semibold tabular-nums text-[var(--mesh-fg)] opacity-80 lg:hidden">
                    {model.completedDayCount}/{model.totalDayCount}
                  </span>
                )}
              </div>

              {/* Mobile compact filter */}
              <MobileTaskFilterControl value={sourceFilter} onChange={setSourceFilter} />

              {/* Desktop progress counter + bar */}
              {model.totalDayCount > 0 && (
                <div className="hidden items-center gap-2.5 lg:flex">
                  <span className="text-[12px] font-semibold tabular-nums text-[var(--mesh-fg)]">
                    {model.completedDayCount}/{model.totalDayCount} hoàn thành
                  </span>
                  <div className="w-[76px]">
                    <ProgressBar
                      value={model.completedDayCount}
                      max={model.totalDayCount}
                      size="sm"
                      customColor="var(--mesh-progress-fill)"
                      customTrackColor="var(--mesh-progress-track)"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Desktop filter + Add task row */}
            <div className="hidden flex-wrap items-center justify-between gap-2 lg:flex">
              <SegmentedControl<TaskSourceFilter>
                ariaLabel="Lọc nguồn công việc"
                size="sm"
                variant="on-mesh"
                value={sourceFilter}
                onChange={setSourceFilter}
                options={TASK_FILTER_OPTIONS}
              />

              <Button
                variant="primary"
                size="sm"
                leftIcon="add"
                onClick={onOpenQuickAdd}
              >
                Thêm công việc
              </Button>
            </div>
          </div>
        }
      >
        {/* TaskScrollArea (independently scrollable list on desktop) */}
        <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <DailyTaskList
            model={model}
            userId={userId}
            projectMap={projectMap}
            selectedTaskKey={selectedTaskKey}
            sourceFilter={sourceFilter}
            searchQuery={searchQuery}
            topSlot={overdueNoticeSlot}
            showEmptyMessage
            onAddTask={onOpenQuickAdd}
            onSelectTask={onSelectTask}
            onStartFocus={onStartFocus}
            onToggleProjectTask={onToggleProjectTask}
            onToggleProjectTaskMit={onToggleProjectTaskMit}
            onDeleteProjectTask={onDeleteProjectTask}
            onToggleDailyTodo={onToggleDailyTodo}
            onDeleteDailyTodo={onDeleteDailyTodo}
          />
        </div>

        {/* Mobile persistent Add Button footer when collection has items */}
        {model.totalDayCount > 0 && (
          <div className="lg:hidden">
            <CollectionAddButton
              placement="persistent-footer"
              label="Thêm công việc"
              onClick={onOpenQuickAdd}
            />
          </div>
        )}
      </LayeredSurface>
    </section>
  );
}

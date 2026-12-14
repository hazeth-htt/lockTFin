import { useMemo, useState } from 'react';
import {
  Button,
  CalendarGrid,
  Card,
  CollectionAddButton,
  LayeredSurface,
  ProgressBar,
  SegmentedControl,
} from '../design-system';
import {
  formatDisplayDate,
  formatDisplayMonth,
  getCompactMonthCalendarGrid,
} from '../lib/dates';
import {
  buildDailyWorkspaceModel,
  buildDayDotColorsMap,
  type DailyTaskItem,
  type TaskSourceFilter,
} from '../lib/dailyViewModel';
import { projectAccentPalette } from '../design-system/tokens';
import type { DailyTodo, Project, ProjectTask } from '../types/planner';
import {
  DailyTaskList,
  MobileTaskFilterControl,
  TASK_FILTER_OPTIONS,
} from './DailyTaskList';

interface CalendarPlannerViewProps {
  userId?: string | null;
  monthKey: string;
  selectedDateKey: string;
  todayKey: string;
  projects: Project[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  searchQuery: string;
  selectedTaskKey: string | null;
  onSelectTask: (item: DailyTaskItem) => void;
  onStartFocus?: (item: DailyTaskItem) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
  onOpenQuickAdd: () => void;
  onToggleProjectTask: (taskId: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onToggleDailyTodo: (todoId: string) => void;
  onDeleteDailyTodo: (todoId: string) => void;
}

export function CalendarPlannerView({
  userId = null,
  monthKey,
  selectedDateKey,
  todayKey,
  projects,
  projectTasks,
  dailyTodos,
  searchQuery,
  selectedTaskKey,
  onSelectTask,
  onStartFocus,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onOpenQuickAdd,
  onToggleProjectTask,
  onToggleProjectTaskMit,
  onDeleteProjectTask,
  onToggleDailyTodo,
  onDeleteDailyTodo,
}: CalendarPlannerViewProps) {
  const [sourceFilter, setSourceFilter] = useState<TaskSourceFilter>('all');

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const monthCells = useMemo(() => getCompactMonthCalendarGrid(monthKey), [monthKey]);

  const dayDotColorsMap = useMemo(
    () => buildDayDotColorsMap(projects, projectTasks, dailyTodos, projectAccentPalette),
    [projects, projectTasks, dailyTodos]
  );

  const monthGridData = useMemo(
    () =>
      monthCells.map((cell) => ({
        ...cell,
        dotColors: dayDotColorsMap.get(cell.dateKey) ?? [],
      })),
    [monthCells, dayDotColorsMap]
  );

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

  const selectedDateLabel =
    selectedDateKey === todayKey ? 'Hôm nay' : formatDisplayDate(selectedDateKey);

  return (
    <div className="grid grid-cols-1 gap-3.5 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)] lg:gap-5">
      {/* Left: Compact Monthly Calendar Planner (5 or 6 rows only) */}
      <section className="flex min-h-0 flex-col gap-3">
        <div className="hidden shrink-0 items-baseline justify-between gap-2 lg:flex">
          <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.015em] text-[var(--ds-text-primary)]">
            Lịch
          </h2>
          <span className="text-[13px] font-medium text-[var(--ds-text-muted)]">
            {formatDisplayMonth(monthKey)}
          </span>
        </div>

        <Card padding="sm" radius="lg" className="border-0 shadow-none lg:p-4">
          <CalendarGrid
            monthLabel={formatDisplayMonth(monthKey)}
            cells={monthGridData}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            onSelectDate={onSelectDate}
            onPrevMonth={onPrevMonth}
            onNextMonth={onNextMonth}
            onJumpToday={() => onSelectDate(todayKey)}
          />
        </Card>
      </section>

      {/* Right: Selected Date Agenda (Unified DailyTaskList + CollectionAddButton) */}
      <section className="flex min-h-0 flex-col gap-3 lg:h-full">
        <div className="hidden shrink-0 items-baseline justify-between gap-2 lg:flex">
          <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.015em] text-[var(--ds-text-primary)]">
            {selectedDateLabel}
          </h2>
          {model.totalDayCount > 0 && (
            <span className="text-[13px] font-medium tabular-nums text-[var(--ds-text-muted)]">
              {model.completedDayCount}/{model.totalDayCount}
            </span>
          )}
        </div>

        <LayeredSurface
          palette="neutral"
          radius="lg"
          contentPadding="none"
          className="lg:min-h-0 lg:flex-1"
          contentClassName="flex flex-col overflow-hidden"
          header={
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="font-display truncate text-[17px] lg:text-[19px] font-semibold leading-[1.2] text-[var(--mesh-fg)]">
                    <span className="lg:hidden">{selectedDateLabel}</span>
                    <span className="hidden lg:inline">Lịch trình ngày</span>
                  </span>
                  {model.totalDayCount > 0 && (
                    <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[var(--mesh-fg)] opacity-80 lg:hidden">
                      {model.completedDayCount}/{model.totalDayCount}
                    </span>
                  )}
                </div>

                {/* Mobile compact filter */}
                <MobileTaskFilterControl value={sourceFilter} onChange={setSourceFilter} />

                {/* Desktop segmented filter + Add task button */}
                <div className="hidden items-center gap-2 lg:flex">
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

              {model.totalDayCount > 0 && (
                <ProgressBar
                  value={model.completedDayCount}
                  max={model.totalDayCount}
                  size="sm"
                  customColor="var(--mesh-progress-fill)"
                  customTrackColor="var(--mesh-progress-track)"
                />
              )}
            </div>
          }
        >
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <DailyTaskList
              model={model}
              userId={userId}
              projectMap={projectMap}
              selectedTaskKey={selectedTaskKey}
              sourceFilter={sourceFilter}
              searchQuery={searchQuery}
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
    </div>
  );
}

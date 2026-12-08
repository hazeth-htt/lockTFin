import { useMemo, useState } from 'react';
import {
  CalendarGrid,
  Card,
  Dialog,
  Icon,
  IconButton,
  ProgressBar,
  SearchInput,
  SegmentedControl,
} from '../design-system';
import {
  formatDisplayDate,
  formatDisplayMonth,
  formatShortDate,
  getMonthCalendarGrid,
  getWeekCalendarStrip,
  shiftDay,
} from '../lib/dates';
import {
  buildDailyWorkspaceModel,
  type DailyTaskItem,
  type TaskSourceFilter,
} from '../lib/dailyViewModel';
import { projectAccentPalette } from '../design-system/tokens';
import type { DailyTodo, Project, ProjectTask } from '../types/planner';
import { TodoItem } from './TodoItem';

interface DailyWorkspaceProps {
  monthKey: string;
  selectedDateKey: string;
  todayKey: string;
  projects: Project[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedTaskKey: string | null;
  onSelectTask: (item: DailyTaskItem) => void;
  onOpenQuickAdd: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
  onToggleProjectTask: (taskId: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onToggleDailyTodo: (todoId: string) => void;
  onDeleteDailyTodo: (todoId: string) => void;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function DailyWorkspace({
  monthKey,
  selectedDateKey,
  todayKey,
  projects,
  projectTasks,
  dailyTodos,
  searchQuery,
  onSearchChange,
  selectedTaskKey,
  onSelectTask,
  onOpenQuickAdd,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onToggleProjectTask,
  onToggleProjectTaskMit,
  onDeleteProjectTask,
  onToggleDailyTodo,
  onDeleteDailyTodo,
}: DailyWorkspaceProps) {
  const [monthCalendarOpen, setMonthCalendarOpen] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<TaskSourceFilter>('all');
  const [completedOpen, setCompletedOpen] = useState(false);

  const monthCells = useMemo(() => getMonthCalendarGrid(monthKey), [monthKey]);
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

  const getDayDotColors = (dateKey: string): string[] => {
    const colors: string[] = [];
    for (const task of projectTasks) {
      if (task.scheduledDate !== dateKey) continue;
      const proj = projectMap.get(task.projectId);
      const dot = proj ? projectAccentPalette[proj.color].dot : 'var(--ds-accent-primary)';
      if (!colors.includes(dot)) colors.push(dot);
      if (colors.length >= 3) break;
    }
    if (colors.length < 3 && dailyTodos.some((d) => d.dateKey === dateKey)) {
      colors.push('var(--ds-text-muted)');
    }
    return colors;
  };

  const monthGridData = useMemo(
    () =>
      monthCells.map((cell) => ({
        ...cell,
        dotColors: getDayDotColors(cell.dateKey),
      })),
    [monthCells, projectTasks, dailyTodos, projectMap]
  );

  const isTodaySelected = selectedDateKey === todayKey;

  const renderTodoRow = (item: DailyTaskItem, overdue = false) => {
    const project =
      item.type === 'project_task' ? projectMap.get(item.task.projectId) : undefined;
    return (
      <TodoItem
        key={item.key}
        item={item}
        project={project}
        selected={selectedTaskKey === item.key}
        overdue={overdue}
        onToggleDone={() =>
          item.type === 'project_task'
            ? onToggleProjectTask(item.task.id)
            : onToggleDailyTodo(item.task.id)
        }
        onOpenDetail={() => onSelectTask(item)}
        onToggleMit={
          item.type === 'project_task'
            ? () => onToggleProjectTaskMit(item.task.id)
            : undefined
        }
        onDelete={() =>
          item.type === 'project_task'
            ? onDeleteProjectTask(item.task.id)
            : onDeleteDailyTodo(item.task.id)
        }
      />
    );
  };

  const hasAnyIncomplete =
    model.overdueItems.length > 0 ||
    model.mitItems.length > 0 ||
    model.remainingItems.length > 0;

  return (
    <section className="flex min-w-0 flex-col gap-4">
      {/* DateHeader — aligned horizontally with ProjectsWorkspace heading */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.015em] text-[var(--ds-text-primary)]">
            {isTodaySelected ? 'Hôm nay' : formatDisplayDate(selectedDateKey)}
          </h2>
          {isTodaySelected ? (
            <p className="mt-0.5 text-[13px] text-[var(--ds-text-secondary)]">
              {formatDisplayDate(todayKey)}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => onSelectDate(todayKey)}
              className="mt-0.5 text-[13px] font-medium text-[var(--ds-accent-text)] cursor-pointer hover:underline"
            >
              Quay về Hôm nay ({formatShortDate(todayKey)})
            </button>
          )}
        </div>

        {/* Mobile Search input (desktop uses Global Header search) */}
        <div className="w-full sm:hidden">
          <SearchInput
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Tìm công việc..."
            aria-label="Tìm công việc"
          />
        </div>
      </div>

      {/* Compact WeekCalendar (Month view opens in Pop-up Dialog) */}
      <Card padding="md" radius="xl">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMonthCalendarOpen(true)}
              className="ds-transition-fast inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[14px] font-semibold text-[var(--ds-text-primary)] cursor-pointer hover:bg-[var(--ds-bg-surface-secondary)]"
            >
              <Icon name="calendar" size="sm" tone="accent" />
              <span>{formatDisplayMonth(monthKey)}</span>
              <Icon name="chevron-down" size="xs" tone="muted" />
            </button>

            <div className="flex items-center gap-1">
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
                  className={`ds-transition-fast flex flex-col items-center gap-1.5 rounded-[14px] py-1.5 cursor-pointer ${
                    cell.inCurrentMonth ? '' : 'opacity-45'
                  } hover:bg-[var(--ds-bg-surface-secondary)]/70`}
                >
                  <span
                    className={`text-[11px] font-medium ${
                      isToday
                        ? 'font-semibold text-[var(--ds-accent-text)]'
                        : 'text-[var(--ds-text-muted)]'
                    }`}
                  >
                    {WEEKDAYS[idx]}
                  </span>

                  <span
                    className={`ds-transition-fast inline-flex h-9 w-9 items-center justify-center rounded-full text-[14px] tabular-nums ${
                      isSelected
                        ? 'bg-[var(--ds-accent-strong)] font-semibold text-[var(--ds-accent-foreground)]'
                        : isToday
                          ? 'ring-1.5 ring-[var(--ds-accent-primary)] bg-[var(--ds-accent-soft)] font-semibold text-[var(--ds-accent-text)]'
                          : 'font-medium text-[var(--ds-text-primary)]'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  <span className="flex h-1.5 items-center gap-0.5">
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

      {/* DailyTaskSection: Progress + Source Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h3 className="text-[16px] font-semibold text-[var(--ds-text-primary)]">
              Công việc
            </h3>
            {model.totalDayCount > 0 && (
              <span className="text-[13px] font-medium tabular-nums text-[var(--ds-text-secondary)]">
                {model.completedDayCount}/{model.totalDayCount} hoàn thành
              </span>
            )}
          </div>

          <SegmentedControl<TaskSourceFilter>
            ariaLabel="Lọc nguồn công việc"
            size="sm"
            value={sourceFilter}
            onChange={setSourceFilter}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'project', label: 'Thuộc dự án' },
              { value: 'daily', label: 'Cá nhân' },
            ]}
          />
        </div>

        {model.totalDayCount > 0 && (
          <ProgressBar
            value={model.completedDayCount}
            max={model.totalDayCount}
            size="sm"
            label="Tiến độ trong ngày"
          />
        )}

        {/* Shared List Surface (Overdue -> MIT -> Remaining -> QuickAdd Pop-up trigger) */}
        <Card padding="none" radius="xl" className="overflow-hidden">
          {model.overdueItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between bg-[var(--ds-status-warning-soft)]/70 px-4 py-2 text-[12px] font-semibold text-[var(--ds-status-warning)]">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="alarm" size="xs" />
                  <span>Quá hạn</span>
                </span>
                <span className="tabular-nums">{model.overdueItems.length}</span>
              </div>
              {model.overdueItems.map((item) => renderTodoRow(item, true))}
            </div>
          )}

          {model.mitItems.length > 0 && (
            <div>
              <div className="bg-[var(--ds-bg-surface-secondary)]/70 px-4 py-1.5 text-[12px] font-semibold text-[var(--ds-accent-text)]">
                Quan trọng nhất
              </div>
              {model.mitItems.map((item) => renderTodoRow(item, false))}
            </div>
          )}

          {model.remainingItems.length > 0 && (
            <div>{model.remainingItems.map((item) => renderTodoRow(item, false))}</div>
          )}

          {!hasAnyIncomplete && (
            <div className="px-4 py-5 text-center text-[13px] text-[var(--ds-text-muted)]">
              {searchQuery.trim()
                ? 'Không có công việc phù hợp từ khóa.'
                : model.completedItems.length > 0
                  ? 'Đã hoàn thành tất cả công việc trong ngày.'
                  : 'Chưa có công việc'}
            </div>
          )}

          <div className="border-t border-[var(--ds-border-subtle)]">
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="ds-transition-fast flex w-full items-center justify-between px-4 py-3 text-left text-[14px] text-[var(--ds-text-muted)] cursor-pointer hover:bg-[var(--ds-bg-surface-secondary)] hover:text-[var(--ds-text-primary)]"
            >
              <span className="inline-flex items-center gap-2.5 font-medium">
                <Icon name="add" size="sm" tone="accent" />
                <span>Thêm công việc...</span>
              </span>
              <kbd className="rounded-[6px] border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ds-text-muted)]">
                ⌘K
              </kbd>
            </button>
          </div>
        </Card>

        {/* Collapsible Completed Tasks */}
        {model.completedItems.length > 0 && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              aria-expanded={completedOpen}
              onClick={() => setCompletedOpen((v) => !v)}
              className="ds-transition-fast inline-flex w-fit items-center gap-1.5 rounded-[10px] px-2 py-1 text-[13px] font-medium text-[var(--ds-text-secondary)] cursor-pointer hover:bg-[var(--ds-bg-surface)] hover:text-[var(--ds-text-primary)]"
            >
              <Icon
                name={completedOpen ? 'chevron-down' : 'chevron-right'}
                size="xs"
                tone="muted"
              />
              <span>Đã hoàn thành ({model.completedItems.length})</span>
            </button>

            {completedOpen && (
              <Card padding="none" radius="xl" className="overflow-hidden opacity-85">
                {model.completedItems.map((item) => renderTodoRow(item, false))}
              </Card>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  FolderKanban,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatDisplayMonth,
  formatShortDate,
  getMonthCalendarGrid,
  getWeekCalendarStrip,
  shiftDay,
} from '../lib/dates';
import { GOAL_COLOR_CLASSES } from '../hooks/usePlannerStore';
import type { DailyTodo, Phase, Project, ProjectTask } from '../types/planner';

interface CalendarTodoPanelProps {
  monthKey: string;
  selectedDateKey: string;
  todayKey: string;
  projects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
  onToggleProjectTask: (taskId: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onUpdateProjectTaskTime: (taskId: string, time: string | null) => void;
  onRescheduleTask: (
    taskId: string,
    newDate: string
  ) => Promise<{ ok: boolean; reason?: 'outside_phase' }>;
  onRenameProjectTask: (taskId: string, title: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onOpenRebalance: (projectId: string, phaseId: string) => void;
  onSendPush: (task: ProjectTask) => void;
  onAddDailyTodo: (dateKey: string, title: string) => void;
  onToggleDailyTodo: (todoId: string) => void;
  onRenameDailyTodo: (todoId: string, title: string) => void;
  onDeleteDailyTodo: (todoId: string) => void;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function CalendarTodoPanel({
  monthKey,
  selectedDateKey,
  todayKey,
  projects,
  phases,
  projectTasks,
  dailyTodos,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onToggleProjectTask,
  onToggleProjectTaskMit,
  onUpdateProjectTaskTime,
  onRescheduleTask,
  onRenameProjectTask,
  onDeleteProjectTask,
  onOpenRebalance,
  onSendPush,
  onAddDailyTodo,
  onToggleDailyTodo,
  onRenameDailyTodo,
  onDeleteDailyTodo,
}: CalendarTodoPanelProps) {
  const [calendarExpanded, setCalendarExpanded] = useState(false);
  const [dailyInput, setDailyInput] = useState('');
  const [openMenuTaskId, setOpenMenuTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [editingDailyId, setEditingDailyId] = useState<string | null>(null);
  const [editingDailyTitle, setEditingDailyTitle] = useState('');
  const [reschedulingTaskId, setReschedulingTaskId] = useState<string | null>(null);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuTaskId) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuTaskId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuTaskId]);

  const monthCells = getMonthCalendarGrid(monthKey);
  const weekCells = getWeekCalendarStrip(selectedDateKey, monthKey);
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const phaseMap = new Map(phases.map((ph) => [ph.id, ph]));

  const dayProjectTasks = projectTasks
    .filter((t) => t.scheduledDate === selectedDateKey)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'done' ? 1 : -1;
      if (a.isMit !== b.isMit) return a.isMit ? -1 : 1;
      return (a.scheduledTime || '99:99').localeCompare(b.scheduledTime || '99:99');
    });

  const dayOnlyTodos = dailyTodos
    .filter((d) => d.dateKey === selectedDateKey)
    .sort((a, b) => (a.status === b.status ? 0 : a.status === 'done' ? 1 : -1));

  const overdueTasks = projectTasks.filter(
    (t) => t.status !== 'done' && t.scheduledDate < todayKey
  );

  const totalDayItems = dayProjectTasks.length + dayOnlyTodos.length;
  const completedDayItems =
    dayProjectTasks.filter((t) => t.status === 'done').length +
    dayOnlyTodos.filter((d) => d.status === 'done').length;
  const dayPercent = totalDayItems === 0 ? 0 : Math.round((completedDayItems / totalDayItems) * 100);

  const handleAddDailySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dailyInput.trim()) return;
    onAddDailyTodo(selectedDateKey, dailyInput);
    setDailyInput('');
  };

  const handleDateChange = async (taskId: string, newDate: string) => {
    if (!newDate) return;
    const res = await onRescheduleTask(taskId, newDate);
    if (!res.ok) {
      setRescheduleError('Ngày chọn phải nằm trong mốc thời gian của Giai đoạn.');
      return;
    }
    setRescheduleError(null);
    setReschedulingTaskId(null);
  };

  const handleStepBack = () => {
    if (calendarExpanded) {
      onPrevMonth();
    } else {
      onSelectDate(shiftDay(selectedDateKey, -7));
    }
  };

  const handleStepForward = () => {
    if (calendarExpanded) {
      onNextMonth();
    } else {
      onSelectDate(shiftDay(selectedDateKey, 7));
    }
  };

  const renderDayIndicators = (dateKey: string) => {
    const tasksOnDay = projectTasks.filter((t) => t.scheduledDate === dateKey);
    const todosOnDay = dailyTodos.filter((d) => d.dateKey === dateKey);
    const openProjectCount = tasksOnDay.filter((t) => t.status !== 'done').length;
    const hasOverdue = dateKey < todayKey && openProjectCount > 0;

    const projectColors = Array.from(
      new Set(
        tasksOnDay
          .map((t) => projectMap.get(t.projectId)?.color)
          .filter(Boolean)
      )
    ).slice(0, 3);

    if (projectColors.length === 0 && todosOnDay.length === 0 && !hasOverdue) {
      return <span className="h-1.5 w-1.5 opacity-0" />;
    }

    return (
      <div className="flex items-center justify-center gap-1">
        {hasOverdue && <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />}
        {projectColors.map((color) => (
          <span
            key={color}
            className={`h-1.5 w-1.5 rounded-full ${GOAL_COLOR_CLASSES[color!].dot}`}
          />
        ))}
        {todosOnDay.length > 0 && projectColors.length === 0 && (
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" />
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3.5 overflow-y-auto pr-0.5">
      {/* 1. Compact 7-day Strip (default) + Expandable Month Grid */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-3 sm:px-4">
        <div className="mb-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCalendarExpanded((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"
          >
            <span>{formatDisplayMonth(monthKey)}</span>
            {calendarExpanded ? (
              <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            )}
            <span className="ml-1 text-[10px] font-normal text-zinc-500">
              {calendarExpanded ? 'Thu gọn' : 'Mở lịch tháng'}
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleStepBack}
              className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              aria-label={calendarExpanded ? 'Tháng trước' : 'Tuần trước'}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleStepForward}
              className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              aria-label={calendarExpanded ? 'Tháng sau' : 'Tuần sau'}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-zinc-500">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-0.5">
              {wd}
            </div>
          ))}
        </div>

        {!calendarExpanded ? (
          <div className="mt-1 grid grid-cols-7 gap-1">
            {weekCells.map((cell) => {
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate(cell.dateKey)}
                  className="flex flex-col items-center gap-1.5 rounded-xl py-1.5 transition hover:bg-zinc-800/50"
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition ${
                      isSelected
                        ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                        : isToday
                          ? 'ring-1 ring-amber-400/70 text-amber-300'
                          : cell.inCurrentMonth
                            ? 'text-zinc-200'
                            : 'text-zinc-600'
                    }`}
                  >
                    {String(cell.dayNumber).padStart(2, '0')}
                  </span>
                  {renderDayIndicators(cell.dateKey)}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-1 grid grid-cols-7 gap-1">
            {monthCells.map((cell) => {
              const tasksOnDay = projectTasks.filter((t) => t.scheduledDate === cell.dateKey);
              const todosOnDay = dailyTodos.filter((d) => d.dateKey === cell.dateKey);
              const openCount =
                tasksOnDay.filter((t) => t.status !== 'done').length +
                todosOnDay.filter((d) => d.status !== 'done').length;
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate(cell.dateKey)}
                  className={`flex min-h-[46px] flex-col items-center justify-between rounded-xl border p-1.5 transition ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/15'
                      : isToday
                        ? 'border-sky-500/50 bg-sky-500/10'
                        : cell.inCurrentMonth
                          ? 'border-zinc-800/70 bg-zinc-950/60 hover:border-zinc-700'
                          : 'border-transparent bg-zinc-950/20 opacity-40 hover:opacity-75'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isSelected
                          ? 'text-amber-300'
                          : isToday
                            ? 'text-sky-300'
                            : 'text-zinc-300'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {openCount > 0 && (
                      <span className="rounded-full bg-zinc-800 px-1 text-[9px] font-bold tabular-nums text-zinc-300">
                        {openCount}
                      </span>
                    )}
                  </div>
                  {renderDayIndicators(cell.dateKey)}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Overdue Alert Banner */}
      {selectedDateKey === todayKey && overdueTasks.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              Có <strong>{overdueTasks.length}</strong> task dự án từ ngày trước chưa xong.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(overdueTasks[0].scheduledDate)}
            className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
          >
            Xem {formatShortDate(overdueTasks[0].scheduledDate)}
          </button>
        </div>
      )}

      {/* 3. Selected Day To-Do List */}
      <section className="flex flex-1 flex-col rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="w-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-zinc-100">
                  {formatDisplayDate(selectedDateKey)}
                </h2>
                {selectedDateKey === todayKey && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    Today
                  </span>
                )}
              </div>
              {totalDayItems > 0 && (
                <span className="text-[11px] font-semibold tabular-nums text-zinc-400">
                  {completedDayItems}/{totalDayItems} ({dayPercent}%)
                </span>
              )}
            </div>
            {totalDayItems > 0 ? (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{ width: `${dayPercent}%` }}
                />
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500">Chưa có đầu việc nào cho ngày này</p>
            )}
          </div>
        </div>

        {/* Group A: Project tasks */}
        <div className="mb-4 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <FolderKanban className="h-3.5 w-3.5 text-amber-400" />
            <span>Task từ Dự án</span>
          </div>

          {dayProjectTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
              Không có task dự án nào trong ngày này.
            </div>
          ) : (
            dayProjectTasks.map((task) => {
              const project = projectMap.get(task.projectId);
              const phase = phaseMap.get(task.phaseId);
              const palette = project
                ? GOAL_COLOR_CLASSES[project.color]
                : GOAL_COLOR_CLASSES.amber;
              const isDone = task.status === 'done';
              const isOverdue = !isDone && task.scheduledDate < todayKey;
              const isPhaseExpired = Boolean(phase && !isDone && todayKey > phase.endDate);
              const isRescheduling = reschedulingTaskId === task.id;
              const isMenuOpen = openMenuTaskId === task.id;

              return (
                <div
                  key={task.id}
                  className={`group relative flex rounded-2xl border px-3 py-2.5 transition ${
                    isOverdue
                      ? 'border-rose-500/40 bg-rose-500/5'
                      : task.isMit && !isDone
                        ? 'border-amber-500/30 bg-amber-500/5'
                        : 'border-zinc-800/80 bg-zinc-950/75 hover:border-zinc-700'
                  }`}
                >
                  {/* Left time column */}
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center pr-2 text-center">
                    <input
                      type="time"
                      value={task.scheduledTime || ''}
                      onChange={(e) => onUpdateProjectTaskTime(task.id, e.target.value || null)}
                      aria-label="Giờ thực hiện"
                      className="w-full bg-transparent text-center text-xs font-semibold tabular-nums text-zinc-200 focus:text-amber-300 focus:outline-none"
                    />
                    {!task.scheduledTime && (
                      <span className="text-[10px] text-zinc-600">--:--</span>
                    )}
                  </div>

                  {/* Vertical colored bar */}
                  <div className={`w-1 shrink-0 rounded-full ${palette.bar}`} />

                  {/* Right content + single compact menu */}
                  <div className="min-w-0 flex-1 pl-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-start gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleProjectTask(task.id)}
                          className="mt-0.5 shrink-0 text-zinc-400 transition hover:text-amber-400"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {task.isMit && (
                              <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                            )}
                            {isOverdue && (
                              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                                Quá hạn
                              </span>
                            )}
                            {editingTaskId === task.id ? (
                              <input
                                type="text"
                                autoFocus
                                value={editingTaskTitle}
                                onChange={(e) => setEditingTaskTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    onRenameProjectTask(task.id, editingTaskTitle);
                                    setEditingTaskId(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingTaskId(null);
                                  }
                                }}
                                onBlur={() => {
                                  onRenameProjectTask(task.id, editingTaskTitle);
                                  setEditingTaskId(null);
                                }}
                                className="w-full rounded border border-amber-500/50 bg-zinc-900 px-2 py-0.5 text-sm text-zinc-100 focus:outline-none"
                              />
                            ) : (
                              <p
                                onDoubleClick={() => {
                                  setEditingTaskId(task.id);
                                  setEditingTaskTitle(task.title);
                                }}
                                className={`text-sm font-medium leading-snug ${
                                  isDone ? 'text-zinc-500 line-through' : 'text-zinc-100'
                                }`}
                              >
                                {task.title}
                              </p>
                            )}
                          </div>

                          {project && (
                            <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                              {project.title}
                              {phase ? ` · ${phase.title}` : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Compact right actions: only urgent Rebalance pill + single ••• menu */}
                      <div
                        className="relative flex shrink-0 items-center gap-1"
                        ref={isMenuOpen ? menuContainerRef : undefined}
                      >
                        {isPhaseExpired && (
                          <button
                            type="button"
                            onClick={() => onOpenRebalance(task.projectId, phase!.id)}
                            className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/25"
                          >
                            Cân chỉnh GĐ
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpenMenuTaskId(isMenuOpen ? null : task.id)}
                          className="rounded-lg p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
                          aria-label="Thao tác"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 top-7 z-20 w-44 rounded-xl border border-zinc-800 bg-zinc-900 p-1 shadow-xl">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTaskId(task.id);
                                setEditingTaskTitle(task.title);
                                setOpenMenuTaskId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                            >
                              <Pencil className="h-3.5 w-3.5 text-zinc-400" />
                              Đổi tên
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onToggleProjectTaskMit(task.id);
                                setOpenMenuTaskId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                            >
                              <Star className="h-3.5 w-3.5 text-amber-400" />
                              {task.isMit ? 'Bỏ ưu tiên MIT' : 'Đánh dấu MIT'}
                            </button>

                            {!isDone && phase && !isPhaseExpired && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleError(null);
                                  setReschedulingTaskId((curr) =>
                                    curr === task.id ? null : task.id
                                  );
                                  setOpenMenuTaskId(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                              >
                                <CalendarClock className="h-3.5 w-3.5 text-sky-400" />
                                Dời ngày
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                onSendPush(task);
                                setOpenMenuTaskId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                            >
                              <BellRing className="h-3.5 w-3.5 text-amber-300" />
                              Nhắc iPhone
                            </button>

                            <div className="my-1 border-t border-zinc-800" />

                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProjectTask(task.id);
                                setOpenMenuTaskId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-rose-300 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Xóa task
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isRescheduling && phase && (
                      <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-900/90 p-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-zinc-400">
                            Chọn ngày ({formatShortDate(phase.startDate)} –{' '}
                            {formatShortDate(phase.endDate)}):
                          </span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="date"
                              min={phase.startDate}
                              max={phase.endDate}
                              defaultValue={task.scheduledDate}
                              onChange={(e) => handleDateChange(task.id, e.target.value)}
                              className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-xs text-zinc-100"
                            />
                            <button
                              type="button"
                              onClick={() => setReschedulingTaskId(null)}
                              className="px-1.5 py-0.5 text-[11px] text-zinc-500 hover:text-zinc-200"
                            >
                              Đóng
                            </button>
                          </div>
                        </div>
                        {rescheduleError && (
                          <p className="mt-1 text-[11px] text-rose-300">{rescheduleError}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Group B: Daily-only todos */}
        <div className="border-t border-zinc-800/80 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>Việc riêng ngày {formatShortDate(selectedDateKey)}</span>
            </div>
            <span className="text-[10px] text-zinc-500">Chỉ tồn tại trong ngày này</span>
          </div>

          <form onSubmit={handleAddDailySubmit} className="mb-2.5 flex gap-2">
            <input
              type="text"
              value={dailyInput}
              onChange={(e) => setDailyInput(e.target.value)}
              placeholder={`Thêm todo lẻ cho ngày ${formatShortDate(selectedDateKey)}...`}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-sky-500/50 focus:outline-none"
            />
            <button
              type="submit"
              className="flex shrink-0 items-center justify-center rounded-xl bg-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="space-y-1.5">
            {dayOnlyTodos.length === 0 ? (
              <p className="py-2 text-center text-[11px] text-zinc-600">
                Chưa có việc vặt nào riêng cho ngày này.
              </p>
            ) : (
              dayOnlyTodos.map((todo) => {
                const isDone = todo.status === 'done';
                return (
                  <div
                    key={todo.id}
                    className="group flex items-center gap-2.5 rounded-xl border border-zinc-800/70 bg-zinc-950/50 px-3 py-2"
                  >
                    <div className="h-4 w-1 shrink-0 rounded-full bg-sky-400/70" />
                    <button
                      type="button"
                      onClick={() => onToggleDailyTodo(todo.id)}
                      className="shrink-0 text-zinc-400 hover:text-sky-400"
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    {editingDailyId === todo.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingDailyTitle}
                        onChange={(e) => setEditingDailyTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onRenameDailyTodo(todo.id, editingDailyTitle);
                            setEditingDailyId(null);
                          } else if (e.key === 'Escape') {
                            setEditingDailyId(null);
                          }
                        }}
                        onBlur={() => {
                          onRenameDailyTodo(todo.id, editingDailyTitle);
                          setEditingDailyId(null);
                        }}
                        className="flex-1 rounded border border-sky-500/50 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-100 focus:outline-none"
                      />
                    ) : (
                      <span
                        onDoubleClick={() => {
                          setEditingDailyId(todo.id);
                          setEditingDailyTitle(todo.title);
                        }}
                        className={`flex-1 text-xs ${
                          isDone ? 'text-zinc-500 line-through' : 'text-zinc-200'
                        }`}
                      >
                        {todo.title}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDailyId(todo.id);
                        setEditingDailyTitle(todo.title);
                      }}
                      className="text-zinc-600 opacity-0 transition group-hover:opacity-100 hover:text-zinc-200"
                      aria-label="Đổi tên todo"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDailyTodo(todo.id)}
                      className="text-zinc-600 opacity-0 transition group-hover:opacity-100 hover:text-rose-400"
                      aria-label="Xóa todo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

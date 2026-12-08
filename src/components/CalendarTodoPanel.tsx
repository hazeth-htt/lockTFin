import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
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
import { CANDY_PALETTE, DayFaceToken, type DayTokenMood } from './CandyVisuals';
import type { DailyTodo, GoalColor, Phase, Project, ProjectTask } from '../types/planner';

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

  const activeProjectsCount = projects.filter((p) => p.status === 'active').length;
  const totalDayItems = dayProjectTasks.length + dayOnlyTodos.length;
  const completedDayItems =
    dayProjectTasks.filter((t) => t.status === 'done').length +
    dayOnlyTodos.filter((d) => d.status === 'done').length;
  const remainingDayItems = totalDayItems - completedDayItems;

  const getDayTokenInfo = (dateKey: string): { mood: DayTokenMood; color: GoalColor } => {
    const tasksOnDay = projectTasks.filter((t) => t.scheduledDate === dateKey);
    const todosOnDay = dailyTodos.filter((d) => d.dateKey === dateKey);
    const total = tasksOnDay.length + todosOnDay.length;
    if (total === 0) return { mood: 'empty', color: 'rose' };

    const openTasks = tasksOnDay.filter((t) => t.status !== 'done');
    const openTodos = todosOnDay.filter((d) => d.status !== 'done');
    const firstProjColor =
      (tasksOnDay[0] ? projectMap.get(tasksOnDay[0].projectId)?.color : undefined) ?? 'rose';

    if (openTasks.length === 0 && openTodos.length === 0) {
      return { mood: 'done', color: 'emerald' };
    }
    if (dateKey < todayKey && openTasks.length > 0) {
      return { mood: 'overdue', color: 'sky' };
    }
    return { mood: 'active', color: firstProjColor };
  };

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
    if (calendarExpanded) onPrevMonth();
    else onSelectDate(shiftDay(selectedDateKey, -7));
  };

  const handleStepForward = () => {
    if (calendarExpanded) onNextMonth();
    else onSelectDate(shiftDay(selectedDateKey, 7));
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto pr-1">
      {/* 1. Editorial Serif Hero Greeting */}
      <div className="px-1 pt-1">
        <p className="font-editorial text-[26px] leading-[1.25] text-zinc-100">
          {selectedDateKey === todayKey ? 'Hôm nay' : formatDisplayDate(selectedDateKey)}, bạn có{' '}
          <span className="inline-block rounded-lg bg-[#FDBA74] px-2 py-0.5 font-sans text-sm font-semibold text-zinc-950 align-middle">
            {remainingDayItems > 0 ? `${remainingDayItems} việc cần xong` : `${completedDayItems} việc đã xong`}
          </span>{' '}
          và{' '}
          <span className="inline-block rounded-lg bg-[#D8B4FE] px-2 py-0.5 font-sans text-sm font-semibold text-zinc-950 align-middle">
            {activeProjectsCount} dự án
          </span>{' '}
          đang chạy.
        </p>
      </div>

      {/* 2. 7-Day Vertical White Capsule Strip OR Expanded White Month Card */}
      <section>
        <div className="mb-2.5 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => setCalendarExpanded((v) => !v)}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
          >
            <span>{formatDisplayMonth(monthKey)}</span>
            {calendarExpanded ? (
              <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            )}
            <span className="text-[11px] text-zinc-400">
              {calendarExpanded ? 'Thu gọn' : 'Lịch tháng'}
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleStepBack}
              className="rounded-full border border-white/10 bg-white/5 p-1.5 text-zinc-300 transition hover:bg-white/15"
              aria-label={calendarExpanded ? 'Tháng trước' : 'Tuần trước'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleStepForward}
              className="rounded-full border border-white/10 bg-white/5 p-1.5 text-zinc-300 transition hover:bg-white/15"
              aria-label={calendarExpanded ? 'Tháng sau' : 'Tuần sau'}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {!calendarExpanded ? (
          /* 7 Vertical White Capsule Pills matching reference */
          <div className="grid grid-cols-7 gap-2">
            {weekCells.map((cell, idx) => {
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;
              const token = getDayTokenInfo(cell.dateKey);

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate(cell.dateKey)}
                  className={`flex flex-col items-center justify-between gap-2 rounded-full px-1.5 py-2 transition ${
                    isSelected
                      ? 'bg-white text-zinc-950 ring-2 ring-amber-400 shadow-lg scale-[1.03]'
                      : token.mood === 'empty'
                        ? 'bg-[#ECECEF]/90 text-zinc-600 hover:bg-white'
                        : 'bg-white text-zinc-900 hover:scale-[1.02]'
                  }`}
                >
                  <DayFaceToken mood={token.mood} color={token.color} size={34} />
                  <div className="pb-1 text-center leading-tight">
                    <div className="text-xs font-bold tabular-nums text-zinc-900">
                      {String(cell.dayNumber).padStart(2, '0')}
                    </div>
                    <div
                      className={`text-[10px] font-medium ${
                        isToday ? 'text-orange-600 font-bold' : 'text-zinc-500'
                      }`}
                    >
                      {isToday ? 'Nay' : WEEKDAYS[idx]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* Expanded White Month Calendar Card matching reference right side */
          <div className="rounded-[28px] bg-white p-4 text-zinc-900 shadow-xl">
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-zinc-500">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((cell) => {
                const token = getDayTokenInfo(cell.dateKey);
                const isSelected = cell.dateKey === selectedDateKey;
                const isToday = cell.dateKey === todayKey;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => onSelectDate(cell.dateKey)}
                    className={`flex flex-col items-center gap-1 rounded-2xl py-1.5 transition ${
                      isSelected
                        ? 'bg-zinc-900/10 ring-2 ring-zinc-900'
                        : isToday
                          ? 'bg-amber-100/80'
                          : 'hover:bg-zinc-100'
                    } ${cell.inCurrentMonth ? '' : 'opacity-35'}`}
                  >
                    <DayFaceToken mood={token.mood} color={token.color} size={32} />
                    <span className="text-[10px] font-semibold tabular-nums text-zinc-700">
                      {cell.dayNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 3. Overdue Alert Pill */}
      {selectedDateKey === todayKey && overdueTasks.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>
              Có <strong>{overdueTasks.length}</strong> task dự án từ ngày trước chưa xong.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(overdueTasks[0].scheduledDate)}
            className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-zinc-200"
          >
            Xem {formatShortDate(overdueTasks[0].scheduledDate)}
          </button>
        </div>
      )}

      {/* 4. Daily Routine / White Tactile Cards on Dark Canvas */}
      <section className="flex flex-1 flex-col gap-3 pb-2">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-100">
              {selectedDateKey === todayKey ? 'Việc hôm nay' : formatDisplayDate(selectedDateKey)}
            </h2>
            {totalDayItems > 0 && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-300">
                {completedDayItems}/{totalDayItems}
              </span>
            )}
          </div>
        </div>

        {/* Project Tasks */}
        {dayProjectTasks.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/15 bg-white/[0.03] p-5 text-center text-xs text-zinc-400">
            Chưa có task dự án nào trong ngày này. Bấm <strong>Thêm (⌘K)</strong> hoặc thêm từ thẻ Dự án bên phải.
          </div>
        ) : (
          <div className="space-y-2">
            {dayProjectTasks.map((task) => {
              const project = projectMap.get(task.projectId);
              const phase = phaseMap.get(task.phaseId);
              const color = project?.color ?? 'amber';
              const candy = CANDY_PALETTE[color];
              const isDone = task.status === 'done';
              const isOverdue = !isDone && task.scheduledDate < todayKey;
              const isPhaseExpired = Boolean(phase && !isDone && todayKey > phase.endDate);
              const isRescheduling = reschedulingTaskId === task.id;
              const isMenuOpen = openMenuTaskId === task.id;

              return (
                <div
                  key={task.id}
                  className={`relative rounded-[20px] bg-white px-3.5 py-2.5 text-zinc-900 shadow-sm transition ${
                    isDone ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    {/* Left Pastel Icon Toggle */}
                    <button
                      type="button"
                      onClick={() => onToggleProjectTask(task.id)}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                        isDone
                          ? 'bg-emerald-500 text-white'
                          : `${candy.softCircle} hover:scale-105`
                      }`}
                      title={isDone ? 'Đánh dấu chưa xong' : 'Hoàn thành'}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : (
                        <FolderKanban className="h-4 w-4" />
                      )}
                    </button>

                    {/* Title & Subtitle */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {task.isMit && (
                          <Star className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500" />
                        )}
                        {isOverdue && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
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
                            className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-0.5 text-sm font-semibold text-zinc-900 focus:outline-none"
                          />
                        ) : (
                          <p
                            onDoubleClick={() => {
                              setEditingTaskId(task.id);
                              setEditingTaskTitle(task.title);
                            }}
                            className={`truncate text-sm font-semibold ${
                              isDone ? 'text-zinc-400 line-through' : 'text-zinc-900'
                            }`}
                          >
                            {task.title}
                          </p>
                        )}
                      </div>

                      {project && (
                        <p className="truncate text-[11px] font-medium text-zinc-500">
                          {project.title}
                          {phase ? ` · ${phase.title}` : ''}
                        </p>
                      )}
                    </div>

                    {/* Right Time Pill + Compact Menu */}
                    <div
                      className="relative flex shrink-0 items-center gap-1.5"
                      ref={isMenuOpen ? menuContainerRef : undefined}
                    >
                      {isPhaseExpired && (
                        <button
                          type="button"
                          onClick={() => onOpenRebalance(task.projectId, phase!.id)}
                          className="rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-700 hover:bg-orange-200"
                        >
                          Cân chỉnh GĐ
                        </button>
                      )}

                      <label className="flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-700">
                        <Clock className="h-3 w-3 text-zinc-500" />
                        <input
                          type="time"
                          value={task.scheduledTime || ''}
                          onChange={(e) => onUpdateProjectTaskTime(task.id, e.target.value || null)}
                          className="w-[54px] bg-transparent text-[11px] font-semibold tabular-nums text-zinc-800 focus:outline-none"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setOpenMenuTaskId(isMenuOpen ? null : task.id)}
                        className="rounded-full p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
                        aria-label="Thao tác"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {isMenuOpen && (
                        <div className="absolute right-0 top-8 z-20 w-44 rounded-2xl border border-zinc-200 bg-white p-1.5 text-zinc-800 shadow-2xl">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setEditingTaskTitle(task.title);
                              setOpenMenuTaskId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium hover:bg-zinc-100"
                          >
                            <Pencil className="h-3.5 w-3.5 text-zinc-500" />
                            Đổi tên
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onToggleProjectTaskMit(task.id);
                              setOpenMenuTaskId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium hover:bg-zinc-100"
                          >
                            <Star className="h-3.5 w-3.5 text-amber-500" />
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
                              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium hover:bg-zinc-100"
                            >
                              <CalendarClock className="h-3.5 w-3.5 text-blue-600" />
                              Dời ngày
                            </button>
                          )}

                          <div className="my-1 border-t border-zinc-100" />

                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProjectTask(task.id);
                              setOpenMenuTaskId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Xóa task
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isRescheduling && phase && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-100 px-3 py-2 text-xs">
                      <span className="text-zinc-600">
                        Dời trong GĐ ({formatShortDate(phase.startDate)} –{' '}
                        {formatShortDate(phase.endDate)}):
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="date"
                          min={phase.startDate}
                          max={phase.endDate}
                          defaultValue={task.scheduledDate}
                          onChange={(e) => handleDateChange(task.id, e.target.value)}
                          className="rounded-lg border border-zinc-300 bg-white px-2 py-0.5 text-xs text-zinc-900"
                        />
                        <button
                          type="button"
                          onClick={() => setReschedulingTaskId(null)}
                          className="px-1.5 text-[11px] font-medium text-zinc-500 hover:text-zinc-900"
                        >
                          Đóng
                        </button>
                      </div>
                      {rescheduleError && (
                        <p className="w-full text-[11px] text-rose-600">{rescheduleError}</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Group B: Daily-only todos */}
        <div className="mt-2 space-y-2 border-t border-white/10 pt-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-pink-300" />
              <span>Việc riêng ngày {formatShortDate(selectedDateKey)}</span>
            </div>
            <span className="text-[11px] text-zinc-500">Chỉ tồn tại trong ngày này</span>
          </div>

          <form onSubmit={handleAddDailySubmit} className="flex gap-2">
            <input
              type="text"
              value={dailyInput}
              onChange={(e) => setDailyInput(e.target.value)}
              placeholder={`Thêm việc lẻ cho ngày ${formatShortDate(selectedDateKey)}...`}
              className="w-full rounded-full border border-white/10 bg-white/8 px-4 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-pink-300/60 focus:outline-none"
            />
            <button
              type="submit"
              className="flex shrink-0 items-center justify-center rounded-full bg-white px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>

          {dayOnlyTodos.length > 0 && (
            <div className="space-y-1.5">
              {dayOnlyTodos.map((todo) => {
                const isDone = todo.status === 'done';
                return (
                  <div
                    key={todo.id}
                    className={`group flex items-center gap-3 rounded-[18px] bg-white/95 px-3.5 py-2.5 text-zinc-900 ${
                      isDone ? 'opacity-65' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleDailyTodo(todo.id)}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
                        isDone
                          ? 'bg-emerald-500 text-white'
                          : 'bg-pink-100 text-pink-600 hover:scale-105'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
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
                        className="flex-1 rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-0.5 text-xs font-semibold text-zinc-900 focus:outline-none"
                      />
                    ) : (
                      <span
                        onDoubleClick={() => {
                          setEditingDailyId(todo.id);
                          setEditingDailyTitle(todo.title);
                        }}
                        className={`flex-1 text-xs font-semibold ${
                          isDone ? 'text-zinc-400 line-through' : 'text-zinc-900'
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
                      className="text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:text-zinc-800"
                      aria-label="Đổi tên todo"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDailyTodo(todo.id)}
                      className="text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:text-rose-600"
                      aria-label="Xóa todo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

import type { DailyTodo, ProjectTask } from '../types/planner';
import { formatDateKey, parseDateKey, shiftDay } from './dates';

export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export interface ActivityDayCell {
  dateKey: string;
  count: number;
  level: ActivityLevel;
  isFuture: boolean;
  isToday: boolean;
}

export interface ActivityMonthLabel {
  weekIndex: number;
  label: string;
}

export interface ActivityTrackerModel {
  weeks: ActivityDayCell[][]; // [weekIndex][dayOfWeek 0=Mon..6=Sun]
  monthLabels: ActivityMonthLabel[];
  totalCompleted: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  startDateKey: string;
  endDateKey: string;
}

export function getActivityLevel(count: number): ActivityLevel {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

/**
 * Builds a GitHub-style Monday-first contribution heatmap for the last `weeksCount` weeks
 * ending on the week containing `todayKey`.
 */
export function buildActivityTrackerModel({
  projectTasks,
  dailyTodos,
  todayKey,
  weeksCount = 52,
}: {
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  todayKey: string;
  weeksCount?: number;
}): ActivityTrackerModel {
  const countsByDate = new Map<string, number>();

  for (const task of projectTasks) {
    if (task.status !== 'done') continue;
    countsByDate.set(task.scheduledDate, (countsByDate.get(task.scheduledDate) ?? 0) + 1);
  }

  for (const todo of dailyTodos) {
    if (todo.status !== 'done') continue;
    countsByDate.set(todo.dateKey, (countsByDate.get(todo.dateKey) ?? 0) + 1);
  }

  const todayDate = parseDateKey(todayKey);
  const mondayOffset = (todayDate.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
  const endSunday = new Date(todayDate);
  endSunday.setDate(todayDate.getDate() + (6 - mondayOffset));
  const endDateKey = formatDateKey(endSunday);

  const totalDays = weeksCount * 7;
  const startDate = new Date(endSunday);
  startDate.setDate(endSunday.getDate() - (totalDays - 1));
  const startDateKey = formatDateKey(startDate);

  const weeks: ActivityDayCell[][] = [];
  const monthLabels: ActivityMonthLabel[] = [];
  let lastLabeledMonth = -1;

  let totalCompleted = 0;
  let activeDays = 0;

  for (let w = 0; w < weeksCount; w++) {
    const week: ActivityDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(startDate);
      cellDate.setDate(startDate.getDate() + w * 7 + d);
      const dateKey = formatDateKey(cellDate);
      const isFuture = dateKey > todayKey;
      const count = isFuture ? 0 : (countsByDate.get(dateKey) ?? 0);

      if (!isFuture) {
        totalCompleted += count;
        if (count > 0) {
          activeDays += 1;
        }
      }

      if (d === 0) {
        const monthNum = cellDate.getMonth() + 1;
        if (monthNum !== lastLabeledMonth) {
          monthLabels.push({ weekIndex: w, label: `Th${monthNum}` });
          lastLabeledMonth = monthNum;
        }
      }

      week.push({
        dateKey,
        count,
        level: getActivityLevel(count),
        isFuture,
        isToday: dateKey === todayKey,
      });
    }
    weeks.push(week);
  }

  // Compute all-time longest streak across all non-future active dates
  const sortedActiveDates = Array.from(countsByDate.entries())
    .filter(([dateKey, count]) => count > 0 && dateKey <= todayKey)
    .map(([dateKey]) => dateKey)
    .sort();

  let longestStreak = 0;
  let runningStreak = 0;
  let prevDateKey: string | null = null;
  for (const dateKey of sortedActiveDates) {
    if (prevDateKey && shiftDay(prevDateKey, 1) === dateKey) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > longestStreak) longestStreak = runningStreak;
    prevDateKey = dateKey;
  }

  // Compute all-time current streak ending today (or yesterday if today has 0 completed so far)
  let currentStreak = 0;
  let cursor = (countsByDate.get(todayKey) ?? 0) > 0 ? todayKey : shiftDay(todayKey, -1);
  while ((countsByDate.get(cursor) ?? 0) > 0) {
    currentStreak += 1;
    cursor = shiftDay(cursor, -1);
  }

  return {
    weeks,
    monthLabels,
    totalCompleted,
    activeDays,
    currentStreak,
    longestStreak,
    startDateKey,
    endDateKey,
  };
}

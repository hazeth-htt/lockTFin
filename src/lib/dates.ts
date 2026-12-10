import type { Phase, ProjectTask, RebalanceMode } from '../types/planner';

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function formatMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function shiftDay(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return formatDateKey(d);
}

export type RecurrenceRule = 'none' | 'daily' | 'weekdays' | 'weekly';

/**
 * Generates concrete 'YYYY-MM-DD' occurrence dates for a recurrence rule starting at `startDateKey`.
 */
export function generateRecurringDates(
  startDateKey: string,
  rule: RecurrenceRule
): string[] {
  if (rule === 'none') return [startDateKey];

  if (rule === 'daily') {
    return Array.from({ length: 7 }, (_, i) => shiftDay(startDateKey, i));
  }

  if (rule === 'weekly') {
    return Array.from({ length: 4 }, (_, i) => shiftDay(startDateKey, i * 7));
  }

  // 'weekdays': next 10 Mon–Fri dates starting at or after startDateKey
  const result: string[] = [];
  let cursor = startDateKey;
  while (result.length < 10) {
    const dow = parseDateKey(cursor).getDay(); // 0=Sun, 6=Sat
    if (dow !== 0 && dow !== 6) {
      result.push(cursor);
    }
    cursor = shiftDay(cursor, 1);
  }
  return result;
}

export function shiftMonth(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1, 12, 0, 0, 0);
  return formatMonthKey(d);
}

export function diffDays(startKey: string, endKey: string): number {
  const a = parseDateKey(startKey).getTime();
  const b = parseDateKey(endKey).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function inclusiveDayCount(startKey: string, endKey: string): number {
  return Math.max(0, diffDays(startKey, endKey) + 1);
}

export function clampDateKey(dateKey: string, minKey: string, maxKey: string): string {
  if (dateKey < minKey) return minKey;
  if (dateKey > maxKey) return maxKey;
  return dateKey;
}

export function formatDisplayMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `Tháng ${m}/${y}`;
}

export function formatShortDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  return `${d}/${m}`;
}

export function formatDisplayDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const weekdays = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return `${weekdays[d.getDay()]}, ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

/**
 * Generates a 6-row x 7-column Monday-first month grid for the given 'YYYY-MM' monthKey.
 */
export function getMonthCalendarGrid(monthKey: string): CalendarCell[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstOfMonth = new Date(y, m - 1, 1, 12, 0, 0, 0);
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - mondayOffset);

  return Array.from({ length: 42 }, (_, idx) => {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + idx);
    const key = formatDateKey(cellDate);
    return {
      dateKey: key,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: key.startsWith(monthKey),
    };
  });
}

/**
 * Generates only the exact number of Monday-first week rows (4, 5, or 6) needed for `monthKey`.
 */
export function getCompactMonthCalendarGrid(monthKey: string): CalendarCell[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstOfMonth = new Date(y, m - 1, 1, 12, 0, 0, 0);
  const daysInMonth = new Date(y, m, 0, 12, 0, 0, 0).getDate();
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const totalWeeks = Math.ceil((mondayOffset + daysInMonth) / 7);
  const cellCount = totalWeeks * 7;

  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - mondayOffset);

  return Array.from({ length: cellCount }, (_, idx) => {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + idx);
    const key = formatDateKey(cellDate);
    return {
      dateKey: key,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: key.startsWith(monthKey),
    };
  });
}

/**
 * Generates the 7 Monday-Sunday cells for the week containing `anchorDateKey`.
 */
export function getWeekCalendarStrip(anchorDateKey: string, activeMonthKey: string): CalendarCell[] {
  const anchor = parseDateKey(anchorDateKey);
  const mondayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - mondayOffset);

  return Array.from({ length: 7 }, (_, idx) => {
    const cellDate = new Date(monday);
    cellDate.setDate(monday.getDate() + idx);
    const key = formatDateKey(cellDate);
    return {
      dateKey: key,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: key.startsWith(activeMonthKey),
    };
  });
}

export function calculateProgress(tasks: Pick<ProjectTask, 'status'>[]): {
  percent: number;
  completed: number;
  total: number;
} {
  const total = tasks.length;
  if (total === 0) return { percent: 0, completed: 0, total: 0 };
  const completed = tasks.filter((t) => t.status === 'done').length;
  return {
    percent: Math.round((completed / total) * 100),
    completed,
    total,
  };
}

export function getPhaseWorkloadDensity(
  phase: Phase,
  tasks: ProjectTask[],
  referenceDateKey: string
): {
  remainingTasks: number;
  remainingDays: number;
  tasksPerDay: number;
  overdueDays: number;
  isOverdue: boolean;
  isCompressed: boolean;
} {
  const openTasks = tasks.filter((t) => t.phaseId === phase.id && t.status !== 'done');
  const remainingTasks = openTasks.length;
  const isOverdue = remainingTasks > 0 && referenceDateKey > phase.endDate;
  const overdueDays = isOverdue ? Math.max(1, diffDays(phase.endDate, referenceDateKey)) : 0;
  const effectiveStart = referenceDateKey > phase.startDate ? referenceDateKey : phase.startDate;
  const remainingDays =
    effectiveStart > phase.endDate ? 0 : inclusiveDayCount(effectiveStart, phase.endDate);
  const tasksPerDay =
    remainingTasks === 0
      ? 0
      : remainingDays === 0
        ? remainingTasks
        : Number((remainingTasks / remainingDays).toFixed(1));

  return {
    remainingTasks,
    remainingDays,
    tasksPerDay,
    overdueDays,
    isOverdue,
    isCompressed: tasksPerDay > 2.5 || (remainingTasks > 0 && remainingDays === 0),
  };
}

export interface RebalanceResult {
  ok: boolean;
  error?: string;
  phases: Phase[];
  tasks: ProjectTask[];
  shiftedPhaseIds: string[];
  clampedTaskIds: string[];
}

/**
 * Rebalances project phases when extending `targetPhaseId`'s endDate by `extendDays` (> 0).
 * - 'ripple': Shifts subsequent phases forward to prevent overlaps, also shifting their open tasks.
 * - 'absorb': Pushes the immediate next phase's startDate forward while keeping its endDate fixed
 *             (only allowed if the next phase keeps at least 1 day and enough days for its scheduled dates).
 */
export function rebalancePhases(
  allPhases: Phase[],
  allTasks: ProjectTask[],
  targetPhaseId: string,
  extendDays: number,
  mode: RebalanceMode
): RebalanceResult {
  if (extendDays <= 0) {
    return {
      ok: false,
      error: 'Số ngày gia hạn phải lớn hơn 0.',
      phases: allPhases,
      tasks: allTasks,
      shiftedPhaseIds: [],
      clampedTaskIds: [],
    };
  }

  const target = allPhases.find((p) => p.id === targetPhaseId);
  if (!target) {
    return {
      ok: false,
      error: 'Không tìm thấy giai đoạn cần điều chỉnh.',
      phases: allPhases,
      tasks: allTasks,
      shiftedPhaseIds: [],
      clampedTaskIds: [],
    };
  }

  const projectPhases = allPhases
    .filter((p) => p.projectId === target.projectId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));

  const targetIndex = projectPhases.findIndex((p) => p.id === targetPhaseId);
  const newTargetEnd = shiftDay(target.endDate, extendDays);

  const updatedPhaseMap = new Map<string, Phase>();
  const phaseDeltaMap = new Map<string, number>();
  const shiftedPhaseIds: string[] = [target.id];

  updatedPhaseMap.set(target.id, {
    ...target,
    endDate: newTargetEnd,
    slipCount: target.slipCount + 1,
  });

  if (mode === 'absorb') {
    const next = projectPhases[targetIndex + 1];
    if (next && next.startDate <= newTargetEnd) {
      const nextNewStart = shiftDay(newTargetEnd, 1);
      if (nextNewStart > next.endDate) {
        return {
          ok: false,
          error: `Giai đoạn kế tiếp ("${next.title}") không đủ ngày để hấp thụ ${extendDays} ngày. Hãy chọn "Tịnh tiến dây chuyền".`,
          phases: allPhases,
          tasks: allTasks,
          shiftedPhaseIds: [],
          clampedTaskIds: [],
        };
      }
      updatedPhaseMap.set(next.id, {
        ...next,
        startDate: nextNewStart,
      });
      shiftedPhaseIds.push(next.id);
    }
  } else {
    // Ripple shift: push subsequent phases whenever previous phase overlaps them
    let prevEnd = newTargetEnd;
    for (let i = targetIndex + 1; i < projectPhases.length; i++) {
      const curr = projectPhases[i];
      if (curr.startDate <= prevEnd) {
        const requiredShift = diffDays(curr.startDate, prevEnd) + 1;
        const shiftedStart = shiftDay(curr.startDate, requiredShift);
        const shiftedEnd = shiftDay(curr.endDate, requiredShift);
        updatedPhaseMap.set(curr.id, {
          ...curr,
          startDate: shiftedStart,
          endDate: shiftedEnd,
        });
        phaseDeltaMap.set(curr.id, requiredShift);
        shiftedPhaseIds.push(curr.id);
        prevEnd = shiftedEnd;
      } else {
        prevEnd = curr.endDate;
      }
    }
  }

  const nextPhases = allPhases.map((p) => updatedPhaseMap.get(p.id) ?? p);
  const clampedTaskIds: string[] = [];

  const nextTasks = allTasks.map((t) => {
    // Completed tasks preserve their historical execution date
    if (t.status === 'done') return t;
    // Only adjust tasks belonging to phases that were actually shifted
    const updatedPhase = updatedPhaseMap.get(t.phaseId);
    if (!updatedPhase) return t;

    const rippleDelta = phaseDeltaMap.get(t.phaseId) ?? 0;
    let candidateDate = t.scheduledDate;
    if (rippleDelta > 0) {
      candidateDate = shiftDay(t.scheduledDate, rippleDelta);
    }

    const clamped = clampDateKey(candidateDate, updatedPhase.startDate, updatedPhase.endDate);
    if (clamped !== t.scheduledDate) {
      clampedTaskIds.push(t.id);
      return { ...t, scheduledDate: clamped };
    }
    return t;
  });

  return {
    ok: true,
    phases: nextPhases,
    tasks: nextTasks,
    shiftedPhaseIds,
    clampedTaskIds,
  };
}

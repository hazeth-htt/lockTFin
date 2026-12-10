import { describe, expect, it } from 'vitest';
import {
  calculateProgress,
  generateRecurringDates,
  getCompactMonthCalendarGrid,
  getMonthCalendarGrid,
  getPhaseWorkloadDensity,
  getWeekCalendarStrip,
  rebalancePhases,
  shiftDay,
  shiftMonth,
} from './dates';
import type { Phase, ProjectTask } from '../types/planner';

describe('calendar & date helpers', () => {
  it('shifts days and months across boundaries', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('builds a 42-cell Monday-first month calendar grid', () => {
    const grid = getMonthCalendarGrid('2026-12');
    expect(grid).toHaveLength(42);
    // Dec 1, 2026 is Tuesday, so Monday Nov 30, 2026 is cell[0]
    expect(grid[0].dateKey).toBe('2026-11-30');
    expect(grid[0].inCurrentMonth).toBe(false);
    expect(grid[1].dateKey).toBe('2026-12-01');
    expect(grid[1].inCurrentMonth).toBe(true);
  });

  it('builds a compact 4-, 5-, or 6-row month calendar grid using only needed weeks', () => {
    // Feb 2027 starts on Monday and has 28 days => exactly 4 weeks (28 cells)
    expect(getCompactMonthCalendarGrid('2027-02')).toHaveLength(28);
    // Dec 2026 starts on Tuesday and has 31 days => 5 weeks (35 cells)
    const dec = getCompactMonthCalendarGrid('2026-12');
    expect(dec).toHaveLength(35);
    expect(dec[0].dateKey).toBe('2026-11-30');
    expect(dec[dec.length - 1].dateKey).toBe('2027-01-03');
    // Nov 2026 starts on Sunday and has 30 days => 6 weeks (42 cells)
    expect(getCompactMonthCalendarGrid('2026-11')).toHaveLength(42);
  });

  it('generates recurring dates for daily, weekdays, and weekly rules', () => {
    expect(generateRecurringDates('2026-12-10', 'none')).toEqual(['2026-12-10']);
    expect(generateRecurringDates('2026-12-10', 'daily')).toHaveLength(7);
    expect(generateRecurringDates('2026-12-10', 'weekly')).toEqual([
      '2026-12-10',
      '2026-12-17',
      '2026-12-24',
      '2026-12-31',
    ]);
    // Dec 12, 2026 is Saturday -> weekdays skips Sat/Sun and starts Monday Dec 14
    const weekdays = generateRecurringDates('2026-12-12', 'weekdays');
    expect(weekdays).toHaveLength(10);
    expect(weekdays[0]).toBe('2026-12-14');
    expect(weekdays[4]).toBe('2026-12-18');
    expect(weekdays[5]).toBe('2026-12-21');
  });

  it('builds a 7-day Monday-Sunday strip around any anchor date', () => {
    const strip = getWeekCalendarStrip('2026-12-08', '2026-12');
    expect(strip).toHaveLength(7);
    expect(strip[0].dateKey).toBe('2026-12-07');
    expect(strip[1].dateKey).toBe('2026-12-08');
    expect(strip[6].dateKey).toBe('2026-12-13');
  });
});

describe('rebalancePhases', () => {
  const basePhases: Phase[] = [
    {
      id: 'p1',
      projectId: 'proj1',
      title: 'Giai đoạn 1',
      startDate: '2026-12-01',
      endDate: '2026-12-07',
      sortOrder: 1,
      slipCount: 0,
      createdAt: '',
    },
    {
      id: 'p2',
      projectId: 'proj1',
      title: 'Giai đoạn 2',
      startDate: '2026-12-08',
      endDate: '2026-12-14',
      sortOrder: 2,
      slipCount: 0,
      createdAt: '',
    },
  ];

  const baseTasks: ProjectTask[] = [
    {
      id: 't1',
      projectId: 'proj1',
      phaseId: 'p2',
      title: 'Task trong GĐ 2',
      scheduledDate: '2026-12-09',
      scheduledTime: null,
      isMit: false,
      status: 'todo',
      slipCount: 0,
      createdAt: '',
    },
  ];

  it('ripple-shifts subsequent phases and their open tasks', () => {
    const res = rebalancePhases(basePhases, baseTasks, 'p1', 3, 'ripple');
    expect(res.ok).toBe(true);
    expect(res.phases[0].endDate).toBe('2026-12-10');
    expect(res.phases[0].slipCount).toBe(1);
    expect(res.phases[1].startDate).toBe('2026-12-11');
    expect(res.phases[1].endDate).toBe('2026-12-17');
    expect(res.tasks[0].scheduledDate).toBe('2026-12-12');
  });

  it('absorbs extension into next phase when enough days remain, and clamps tasks', () => {
    const res = rebalancePhases(basePhases, baseTasks, 'p1', 3, 'absorb');
    expect(res.ok).toBe(true);
    expect(res.phases[0].endDate).toBe('2026-12-10');
    expect(res.phases[1].startDate).toBe('2026-12-11');
    expect(res.phases[1].endDate).toBe('2026-12-14');
    // t1 was on Dec 9, which fell before new start Dec 11 -> clamped to Dec 11
    expect(res.tasks[0].scheduledDate).toBe('2026-12-11');
  });

  it('rejects absorb mode if next phase would have < 1 day left', () => {
    const res = rebalancePhases(basePhases, baseTasks, 'p1', 8, 'absorb');
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it('computes progress and workload density accurately', () => {
    const tasks: ProjectTask[] = [
      { ...baseTasks[0], id: 'a', phaseId: 'p1', scheduledDate: '2026-12-07', status: 'done' },
      { ...baseTasks[0], id: 'b', phaseId: 'p1', scheduledDate: '2026-12-07', status: 'todo' },
    ];
    expect(calculateProgress(tasks)).toEqual({ percent: 50, completed: 1, total: 2 });
    const density = getPhaseWorkloadDensity(basePhases[0], tasks, '2026-12-08');
    expect(density.isOverdue).toBe(true);
    expect(density.remainingTasks).toBe(1);
  });

  it('never modifies completed tasks or unrelated phases during rebalance', () => {
    const doneTask: ProjectTask = {
      ...baseTasks[0],
      id: 'done-in-p2',
      phaseId: 'p2',
      scheduledDate: '2026-12-09',
      status: 'done',
    };
    const otherProjPhase: Phase = {
      id: 'other-ph',
      projectId: 'proj-other',
      title: 'Other',
      startDate: '2026-12-01',
      endDate: '2026-12-05',
      sortOrder: 1,
      slipCount: 0,
      createdAt: '',
    };
    const outOfPhaseTask: ProjectTask = {
      ...baseTasks[0],
      id: 'other-late',
      projectId: 'proj-other',
      phaseId: 'other-ph',
      scheduledDate: '2026-12-12',
      status: 'todo',
    };

    const res = rebalancePhases(
      [...basePhases, otherProjPhase],
      [baseTasks[0], doneTask, outOfPhaseTask],
      'p1',
      3,
      'absorb'
    );
    expect(res.ok).toBe(true);
    expect(res.tasks.find((t) => t.id === 'done-in-p2')?.scheduledDate).toBe('2026-12-09');
    expect(res.tasks.find((t) => t.id === 'other-late')?.scheduledDate).toBe('2026-12-12');
    expect(res.clampedTaskIds).toEqual(['t1']);
  });
});

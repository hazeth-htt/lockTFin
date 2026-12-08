import { describe, expect, it } from 'vitest';
import {
  calculateProgress,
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
});

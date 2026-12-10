import { describe, expect, it } from 'vitest';
import type { DailyTodo, ProjectTask } from '../types/planner';
import { buildActivityTrackerModel, getActivityLevel } from './activityTracker';

describe('activityTracker', () => {
  it('maps task counts to 0..4 GitHub-style intensity levels', () => {
    expect(getActivityLevel(0)).toBe(0);
    expect(getActivityLevel(1)).toBe(1);
    expect(getActivityLevel(2)).toBe(2);
    expect(getActivityLevel(3)).toBe(2);
    expect(getActivityLevel(4)).toBe(3);
    expect(getActivityLevel(6)).toBe(4);
  });

  it('aggregates completed project tasks and daily todos and calculates streaks', () => {
    const projectTasks: ProjectTask[] = [
      {
        id: 't1',
        projectId: 'p1',
        phaseId: 'ph1',
        title: 'Task 1',
        scheduledDate: '2026-12-10',
        scheduledTime: null,
        isMit: false,
        status: 'done',
        slipCount: 0,
        createdAt: '',
      },
      {
        id: 't2',
        projectId: 'p1',
        phaseId: 'ph1',
        title: 'Open task ignored',
        scheduledDate: '2026-12-10',
        scheduledTime: null,
        isMit: false,
        status: 'todo',
        slipCount: 0,
        createdAt: '',
      },
    ];

    const dailyTodos: DailyTodo[] = [
      {
        id: 'd1',
        dateKey: '2026-12-10',
        title: 'Daily 1',
        scheduledTime: null,
        status: 'done',
        createdAt: '',
      },
      {
        id: 'd2',
        dateKey: '2026-12-09',
        title: 'Daily 2',
        scheduledTime: null,
        status: 'done',
        createdAt: '',
      },
      {
        id: 'd3',
        dateKey: '2026-12-08',
        title: 'Daily 3',
        scheduledTime: null,
        status: 'done',
        createdAt: '',
      },
    ];

    const model = buildActivityTrackerModel({
      projectTasks,
      dailyTodos,
      todayKey: '2026-12-10',
      weeksCount: 12,
    });

    expect(model.weeks).toHaveLength(12);
    expect(model.totalCompleted).toBe(4);
    expect(model.activeDays).toBe(3);
    expect(model.currentStreak).toBe(3);
    expect(model.longestStreak).toBe(3);

    const todayCell = model.weeks.flat().find((c) => c.dateKey === '2026-12-10');
    expect(todayCell?.count).toBe(2);
    expect(todayCell?.level).toBe(2);
    expect(todayCell?.isToday).toBe(true);
  });

  it('computes all-time longest streak even beyond the heatmap window', () => {
    const oldStreak: DailyTodo[] = [
      { id: 'o1', dateKey: '2024-01-01', title: 'A', scheduledTime: null, status: 'done', createdAt: '' },
      { id: 'o2', dateKey: '2024-01-02', title: 'B', scheduledTime: null, status: 'done', createdAt: '' },
      { id: 'o3', dateKey: '2024-01-03', title: 'C', scheduledTime: null, status: 'done', createdAt: '' },
      { id: 'o4', dateKey: '2024-01-04', title: 'D', scheduledTime: null, status: 'done', createdAt: '' },
      { id: 'o5', dateKey: '2024-01-05', title: 'E', scheduledTime: null, status: 'done', createdAt: '' },
      { id: 'c1', dateKey: '2026-12-10', title: 'Today', scheduledTime: null, status: 'done', createdAt: '' },
    ];

    const model = buildActivityTrackerModel({
      projectTasks: [],
      dailyTodos: oldStreak,
      todayKey: '2026-12-10',
      weeksCount: 52,
    });

    expect(model.currentStreak).toBe(1);
    expect(model.longestStreak).toBe(5);
  });
});

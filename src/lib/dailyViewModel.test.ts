import { describe, expect, it } from 'vitest';
import {
  buildDailyWorkspaceModel,
  buildDayDotColorsMap,
  pickRelevantPhase,
} from './dailyViewModel';
import type { DailyTodo, Phase, Project, ProjectTask } from '../types/planner';

const proj: Project = {
  id: '1',
  title: 'Nghiên cứu giáo dục',
  description: '',
  color: 'violet',
  status: 'active',
  createdAt: '2026-12-01T00:00:00Z',
};

const phase1: Phase = {
  id: '10',
  projectId: '1',
  title: 'Giai đoạn 1',
  startDate: '2026-12-01',
  endDate: '2026-12-07',
  sortOrder: 1,
  slipCount: 0,
  createdAt: '',
};

const phase2: Phase = {
  id: '11',
  projectId: '1',
  title: 'Giai đoạn 2',
  startDate: '2026-12-10',
  endDate: '2026-12-20',
  sortOrder: 2,
  slipCount: 0,
  createdAt: '',
};

describe('buildDailyWorkspaceModel', () => {
  const projectTasks: ProjectTask[] = [
    {
      id: 'pt1',
      projectId: '1',
      phaseId: '10',
      title: 'Overdue project task',
      scheduledDate: '2026-12-06',
      scheduledTime: null,
      isMit: true,
      status: 'todo',
      slipCount: 0,
      createdAt: '2026-12-01',
    },
    {
      id: 'pt2',
      projectId: '1',
      phaseId: '11',
      title: 'MIT task today',
      scheduledDate: '2026-12-09',
      scheduledTime: '09:00',
      isMit: true,
      status: 'todo',
      slipCount: 0,
      createdAt: '2026-12-02',
    },
    {
      id: 'pt3',
      projectId: '1',
      phaseId: '11',
      title: 'Done project task today',
      scheduledDate: '2026-12-09',
      scheduledTime: null,
      isMit: false,
      status: 'done',
      slipCount: 0,
      createdAt: '2026-12-03',
    },
  ];

  const dailyTodos: DailyTodo[] = [
    {
      id: 'dt1',
      dateKey: '2026-12-09',
      title: 'Thanh toán tiền mạng',
      scheduledTime: null,
      status: 'todo',
      createdAt: '2026-12-04',
    },
    {
      id: 'dt2',
      dateKey: '2026-12-08',
      title: 'Gọi điện cho đối tác',
      scheduledTime: null,
      status: 'todo',
      createdAt: '2026-12-04',
    },
  ];

  it('unifies ProjectTask and DailyTodo for today without inflating denominator with overdue items', () => {
    const model = buildDailyWorkspaceModel({
      projects: [proj],
      projectTasks,
      dailyTodos,
      selectedDateKey: '2026-12-09',
      todayKey: '2026-12-09',
      sourceFilter: 'all',
      searchQuery: '',
    });

    expect(model.totalDayCount).toBe(3); // pt2, pt3, dt1
    expect(model.completedDayCount).toBe(1); // pt3
    expect(model.overdueItems.map((i) => i.key)).toEqual(['pt:pt1', 'dt:dt2']);
    expect(model.mitItems.map((i) => i.key)).toEqual(['pt:pt2']);
    expect(model.remainingItems.map((i) => i.key)).toEqual(['dt:dt1']);
    expect(model.completedItems.map((i) => i.key)).toEqual(['pt:pt3']);
  });

  it('hides overdue section when inspecting non-today dates and preserves source filter', () => {
    const model = buildDailyWorkspaceModel({
      projects: [proj],
      projectTasks,
      dailyTodos,
      selectedDateKey: '2026-12-08',
      todayKey: '2026-12-09',
      sourceFilter: 'daily',
      searchQuery: '',
    });

    expect(model.overdueItems).toHaveLength(0);
    expect(model.remainingItems.map((i) => i.key)).toEqual(['dt:dt2']);
  });

  it('excludes tasks from archived and completed projects from daily counts, overdue lists, and calendar dots', () => {
    const completedProj: Project = { ...proj, id: '2', title: 'Xong rồi', status: 'completed' };
    const archivedProj: Project = { ...proj, id: '3', title: 'Lưu trữ', status: 'archived' };
    const extraTasks: ProjectTask[] = [
      ...projectTasks,
      {
        id: 'pt-completed-today',
        projectId: '2',
        phaseId: '20',
        title: 'Task của dự án đã xong',
        scheduledDate: '2026-12-09',
        scheduledTime: null,
        isMit: true,
        status: 'todo',
        slipCount: 0,
        createdAt: '2026-12-01',
      },
      {
        id: 'pt-archived-overdue',
        projectId: '3',
        phaseId: '30',
        title: 'Task quá hạn của dự án lưu trữ',
        scheduledDate: '2026-12-05',
        scheduledTime: null,
        isMit: false,
        status: 'todo',
        slipCount: 0,
        createdAt: '2026-12-01',
      },
    ];

    const model = buildDailyWorkspaceModel({
      projects: [proj, completedProj, archivedProj],
      projectTasks: extraTasks,
      dailyTodos,
      selectedDateKey: '2026-12-09',
      todayKey: '2026-12-09',
      sourceFilter: 'all',
      searchQuery: '',
    });

    expect(model.totalDayCount).toBe(3);
    expect(model.overdueItems.map((i) => i.key)).toEqual(['pt:pt1', 'dt:dt2']);

    const dotMap = buildDayDotColorsMap(
      [proj, completedProj, archivedProj],
      extraTasks,
      dailyTodos,
      { violet: { dot: '#9478be' } }
    );
    expect(dotMap.get('2026-12-05')).toBeUndefined();
    expect(dotMap.get('2026-12-09')).toEqual(['#9478be', 'var(--ds-text-muted)']);
  });
});

describe('pickRelevantPhase', () => {
  it('handles empty, gap, overdue, and active phases accurately', () => {
    expect(pickRelevantPhase([], [], '2026-12-09').relation).toBe('none');

    // Dec 8 falls in the gap between phase1 (1-7) and phase2 (10-20), with no open overdue tasks in phase1
    const gapInfo = pickRelevantPhase([phase1, phase2], [], '2026-12-08');
    expect(gapInfo.relation).toBe('gap');
    expect(gapInfo.phase?.id).toBe('11');
    expect(gapInfo.phaseIndex).toBe(1);

    // If phase1 has an unfinished task on Dec 8, phase1 surfaces as overdue
    const overdueTask: ProjectTask = {
      id: 't1',
      projectId: '1',
      phaseId: '10',
      title: 'Pending',
      scheduledDate: '2026-12-07',
      scheduledTime: null,
      isMit: false,
      status: 'todo',
      slipCount: 0,
      createdAt: '',
    };
    const overdueInfo = pickRelevantPhase([phase1, phase2], [overdueTask], '2026-12-08');
    expect(overdueInfo.relation).toBe('overdue');
    expect(overdueInfo.phase?.id).toBe('10');

    // On Dec 12, phase2 is active
    const activeInfo = pickRelevantPhase([phase1, phase2], [], '2026-12-12');
    expect(activeInfo.relation).toBe('active');
    expect(activeInfo.phase?.id).toBe('11');
  });
});

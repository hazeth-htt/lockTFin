import { describe, expect, it } from 'vitest';
import {
  generateAdaptiveSchedule,
  getPhaseContinuationNotice,
} from './adaptiveScheduler';
import { buildDailyWorkspaceModel } from './dailyViewModel';
import type { DailyTodo, Phase, Project, ProjectTask } from '../types/planner';

const project: Project = {
  id: 'p1',
  title: 'Học tiếng Nhật',
  description: '',
  color: 'violet',
  status: 'active',
  createdAt: '',
};

const phase1: Phase = {
  id: 'ph1',
  projectId: 'p1',
  title: 'Ôn tập N5',
  startDate: '2026-12-07',
  endDate: '2026-12-13',
  sortOrder: 1,
  slipCount: 0,
  createdAt: '',
};

const phase2: Phase = {
  id: 'ph2',
  projectId: 'p1',
  title: 'Luyện đề N5',
  startDate: '2026-12-14',
  endDate: '2026-12-20',
  sortOrder: 2,
  slipCount: 0,
  createdAt: '',
};

describe('generateAdaptiveSchedule', () => {
  it('distributes backlog across lighter days instead of dumping all tasks on today', () => {
    const projectTasks: ProjectTask[] = [
      // 3 existing tasks already scheduled today (2026-12-14)
      ...['a1', 'a2', 'a3'].map((id) => ({
        id,
        projectId: 'p1',
        phaseId: 'ph2',
        title: `Today ${id}`,
        scheduledDate: '2026-12-14',
        scheduledTime: null,
        isMit: false,
        status: 'todo' as const,
        slipCount: 0,
        createdAt: '2026-12-01',
      })),
      // 3 overdue tasks from phase 1 (2026-12-11..12), 1 MIT
      {
        id: 'o1',
        projectId: 'p1',
        phaseId: 'ph1',
        title: 'Ôn tập 50 từ vựng',
        scheduledDate: '2026-12-12',
        scheduledTime: null,
        isMit: false,
        status: 'todo',
        slipCount: 0,
        createdAt: '2026-12-01',
      },
      {
        id: 'o2',
        projectId: 'p1',
        phaseId: 'ph1',
        title: 'Làm đề ngữ pháp (MIT)',
        scheduledDate: '2026-12-12',
        scheduledTime: null,
        isMit: true,
        status: 'todo',
        slipCount: 0,
        createdAt: '2026-12-01',
      },
    ];

    const dailyTodos: DailyTodo[] = [
      {
        id: 'd1',
        dateKey: '2026-12-15',
        title: 'Đi siêu thị',
        scheduledTime: null,
        status: 'todo',
        createdAt: '2026-12-01',
      },
    ];

    const res = generateAdaptiveSchedule({
      projects: [project],
      phases: [phase1, phase2],
      projectTasks,
      dailyTodos,
      todayKey: '2026-12-14',
      dailySoftCap: 4,
    });

    expect(res.proposals).toHaveLength(2);
    // MIT should be prioritized first
    expect(res.proposals[0].id).toBe('o2');
    // Tomorrow (Dec 15) has load 1 vs today (Dec 14) load 3 -> non-MIT goes to lightest upcoming days
    expect(res.proposals[0].proposedDate).toBe('2026-12-15');
    expect(res.proposals[1].proposedDate).toBe('2026-12-16');
    expect(res.unfeasibleCount).toBe(0);
  });

  it('reports unfeasible cleanly when entire horizon exceeds capacity', () => {
    const overloadedTasks: ProjectTask[] = [];
    for (let d = 0; d < 5; d++) {
      for (let i = 0; i < 6; i++) {
        overloadedTasks.push({
          id: `f-${d}-${i}`,
          projectId: 'p1',
          phaseId: 'ph2',
          title: 'Busy',
          scheduledDate: `2026-12-${14 + d}`,
          scheduledTime: null,
          isMit: false,
          status: 'todo',
          slipCount: 0,
          createdAt: '',
        });
      }
    }
    overloadedTasks.push({
      id: 'late',
      projectId: 'p1',
      phaseId: 'ph1',
      title: 'Tồn đọng',
      scheduledDate: '2026-12-10',
      scheduledTime: null,
      isMit: false,
      status: 'todo',
      slipCount: 0,
      createdAt: '',
    });

    const res = generateAdaptiveSchedule({
      projects: [project],
      phases: [phase1, phase2],
      projectTasks: overloadedTasks,
      dailyTodos: [],
      todayKey: '2026-12-14',
      horizonDays: 5,
      dailySoftCap: 4,
    });

    expect(res.proposals[0].feasible).toBe(false);
    expect(res.proposals[0].proposedDate).toBeNull();
    expect(res.unfeasibleCount).toBe(1);
  });

  it('keeps non-MIT tasks under the soft cap but lets an MIT use the extra headroom', () => {
    const task = (id: string, date: string, isMit: boolean): ProjectTask => ({
      id,
      projectId: 'p1',
      phaseId: 'ph2',
      title: id,
      scheduledDate: date,
      scheduledTime: null,
      isMit,
      status: 'todo',
      slipCount: 0,
      createdAt: '',
    });
    // Every day in a 5-day horizon already holds 4 tasks (= dailySoftCap)
    const full: ProjectTask[] = [];
    for (let d = 0; d < 5; d++) {
      for (let i = 0; i < 4; i++) full.push(task(`f-${d}-${i}`, `2026-12-${14 + d}`, false));
    }
    const run = (isMit: boolean) =>
      generateAdaptiveSchedule({
        projects: [project],
        phases: [phase1, phase2],
        projectTasks: [...full, task('late', '2026-12-10', isMit)],
        dailyTodos: [],
        todayKey: '2026-12-14',
        horizonDays: 5,
        dailySoftCap: 4,
      });

    expect(run(false).proposals[0].feasible).toBe(false);
    expect(run(true).proposals[0].feasible).toBe(true);
  });

  it('produces plain-language continuation advice when a phase ends with open tasks', () => {
    const openTask: ProjectTask = {
      id: 't1',
      projectId: 'p1',
      phaseId: 'ph1',
      title: 'Ôn tập 50 từ vựng',
      scheduledDate: '2026-12-12',
      scheduledTime: null,
      isMit: false,
      status: 'todo',
      slipCount: 0,
      createdAt: '',
    };

    const notice = getPhaseContinuationNotice(
      phase1,
      [phase1, phase2],
      [openTask],
      [],
      [project],
      '2026-12-15'
    );

    expect(notice.hasNotice).toBe(true);
    expect(notice.tone).toBe('danger');
    expect(notice.headline).toContain('Chậm hơn kế hoạch dự kiến 2 ngày');
    expect(notice.affectsNextPhase).toBe(true);
    expect(notice.detail).toContain('Luyện đề N5');
  });

  it('keeps original phase ownership when a task is scheduled past planned phase endDate', () => {
    const carriedTask: ProjectTask = {
      id: 'vocab-50',
      projectId: 'p1',
      phaseId: 'ph1',
      title: 'Ôn tập 50 từ vựng',
      scheduledDate: '2026-12-15',
      scheduledTime: null,
      isMit: false,
      status: 'todo',
      slipCount: 1,
      createdAt: '',
    };

    const dailyModel = buildDailyWorkspaceModel({
      projects: [project],
      projectTasks: [carriedTask],
      dailyTodos: [],
      selectedDateKey: '2026-12-15',
      todayKey: '2026-12-15',
      sourceFilter: 'all',
      searchQuery: '',
    });

    expect(dailyModel.remainingItems).toHaveLength(1);
    const taskItem = dailyModel.remainingItems[0];
    expect(taskItem.type).toBe('project_task');
    if (taskItem.type === 'project_task') {
      expect(taskItem.task.phaseId).toBe('ph1');
    }

    const notice = getPhaseContinuationNotice(
      phase1,
      [phase1, phase2],
      [carriedTask],
      [],
      [project],
      '2026-12-14'
    );
    expect(notice.hasNotice).toBe(true);
    expect(notice.affectsNextPhase).toBe(true);
  });

  it('excludes completed and archived project tasks from scheduler load and backlog', () => {
    const completedProject: Project = { ...project, id: 'p-done', status: 'completed' };
    const archivedProject: Project = { ...project, id: 'p-arch', status: 'archived' };
    const tasks: ProjectTask[] = [
      {
        id: 'done-proj-overdue',
        projectId: 'p-done',
        phaseId: 'ph-x',
        title: 'Should be ignored',
        scheduledDate: '2026-12-10',
        scheduledTime: null,
        isMit: true,
        status: 'todo',
        slipCount: 0,
        createdAt: '',
      },
      {
        id: 'arch-proj-overdue',
        projectId: 'p-arch',
        phaseId: 'ph-y',
        title: 'Also ignored',
        scheduledDate: '2026-12-10',
        scheduledTime: null,
        isMit: false,
        status: 'todo',
        slipCount: 0,
        createdAt: '',
      },
    ];

    const res = generateAdaptiveSchedule({
      projects: [project, completedProject, archivedProject],
      phases: [phase1, phase2],
      projectTasks: tasks,
      dailyTodos: [],
      todayKey: '2026-12-14',
    });

    expect(res.proposals).toHaveLength(0);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  appendNoticeEntry,
  buildLiveNotices,
  clearNoticeHistory,
  loadNoticeHistory,
  markAllNoticesRead,
} from './noticeCenter';
import type { DailyTodo, Project, ProjectTask } from '../types/planner';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('noticeCenter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds live upcoming timed tasks and overdue tasks from active items only', () => {
    const projects: Project[] = [
      {
        id: 'p1',
        title: 'N3',
        description: '',
        color: 'sky',
        status: 'active',
        createdAt: '2026-12-01T00:00:00Z',
      },
      {
        id: 'p2',
        title: 'Archived',
        description: '',
        color: 'rose',
        status: 'archived',
        createdAt: '2026-12-01T00:00:00Z',
      },
    ];

    const projectTasks: ProjectTask[] = [
      {
        id: 'pt1',
        projectId: 'p1',
        phaseId: 'ph1',
        title: 'Nghe hiểu',
        scheduledDate: '2026-12-14',
        scheduledTime: '10:00',
        status: 'todo',
        isMit: true,
        slipCount: 0,
        createdAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 'pt2',
        projectId: 'p2',
        phaseId: 'ph2',
        title: 'Ignored archived task',
        scheduledDate: '2026-12-12',
        scheduledTime: null,
        status: 'todo',
        isMit: false,
        slipCount: 0,
        createdAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 'pt3',
        projectId: 'p1',
        phaseId: 'ph1',
        title: 'Đã xong',
        scheduledDate: '2026-12-12',
        scheduledTime: '09:00',
        status: 'done',
        isMit: false,
        slipCount: 0,
        createdAt: '2026-12-10T00:00:00Z',
      },
    ];

    const dailyTodos: DailyTodo[] = [
      {
        id: 'dt1',
        dateKey: '2026-12-14',
        scheduledTime: '14:30',
        title: 'Mua sách',
        status: 'todo',
        createdAt: '2026-12-10T00:00:00Z',
      },
      {
        id: 'dt2',
        dateKey: '2026-12-13',
        scheduledTime: null,
        title: 'Quá hạn hôm qua',
        status: 'todo',
        createdAt: '2026-12-10T00:00:00Z',
      },
    ];

    const result = buildLiveNotices({
      projects,
      projectTasks,
      dailyTodos,
      todayKey: '2026-12-14',
      nowMinutes: 9 * 60 + 30, // 09:30 -> 10:00 is within +60 min window
    });

    expect(result.upcomingToday).toHaveLength(2);
    expect(result.upcomingToday[0].title).toBe('Nghe hiểu');
    expect(result.upcomingToday[0].isUrgent).toBe(true);
    expect(result.upcomingToday[1].title).toBe('Mua sách');
    expect(result.upcomingToday[1].isUrgent).toBe(false);

    expect(result.overdue).toHaveLength(1);
    expect(result.overdue[0].title).toBe('Quá hạn hôm qua');
  });

  it('persists, marks read, and clears notice history cleanly', () => {
    const localStorage = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage,
      dispatchEvent: vi.fn(),
    });

    appendNoticeEntry('u1', {
      kind: 'reminder',
      title: 'Đến giờ: Nghe hiểu',
      body: '10:00 — N3',
      taskKey: 'pt:pt1',
    });
    appendNoticeEntry('u1', {
      kind: 'focus',
      title: 'Hoàn thành Lock In',
      body: '25 phút',
    });

    const loaded = loadNoticeHistory('u1');
    expect(loaded).toHaveLength(2);
    expect(loaded[0].title).toBe('Hoàn thành Lock In');
    expect(loaded.every((n) => n.read === false)).toBe(true);

    markAllNoticesRead('u1');
    expect(loadNoticeHistory('u1').every((n) => n.read === true)).toBe(true);

    clearNoticeHistory('u1');
    expect(loadNoticeHistory('u1')).toHaveLength(0);
  });
});

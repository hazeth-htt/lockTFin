import {
  isActiveProjectTask,
  toDailyTodoItem,
  toProjectTaskItem,
  type DailyTaskItem,
} from './dailyViewModel';
import { formatShortDate } from './dates';
import type { DailyTodo, Project, ProjectTask } from '../types/planner';

function toMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export type NoticeHistoryKind = 'reminder' | 'focus' | 'system';

export interface NoticeHistoryEntry {
  id: string;
  kind: NoticeHistoryKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  taskKey?: string;
}

export interface LiveNoticeItem {
  id: string;
  kind: 'due_soon' | 'overdue';
  title: string;
  subtitle: string;
  timeLabel?: string;
  isUrgent?: boolean;
  task: DailyTaskItem;
}

export interface LiveNoticesResult {
  upcomingToday: LiveNoticeItem[];
  overdue: LiveNoticeItem[];
}

export const NOTICE_UPDATED_EVENT = 'locktfin:notices-updated';

const STORAGE_PREFIX = 'locktfin.notices.v1';
const MAX_NOTICE_HISTORY = 30;

function storageKey(userId: string | null): string {
  return `${STORAGE_PREFIX}:${userId ?? 'anon'}`;
}

function dispatchNoticeEvent(): void {
  if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return;
  window.dispatchEvent(new CustomEvent(NOTICE_UPDATED_EVENT));
}

export function loadNoticeHistory(userId: string | null): NoticeHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NoticeHistoryEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.body === 'string' &&
        typeof item.createdAt === 'string'
    );
  } catch {
    return [];
  }
}

function writeNoticeHistory(userId: string | null, list: NoticeHistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(list));
    dispatchNoticeEvent();
  } catch {
    // ignore storage quota errors
  }
}

export function appendNoticeEntry(
  userId: string | null,
  entry: Omit<NoticeHistoryEntry, 'id' | 'createdAt' | 'read'>
): NoticeHistoryEntry {
  const next: NoticeHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    read: false,
  };
  const existing = loadNoticeHistory(userId);
  const trimmed = [next, ...existing].slice(0, MAX_NOTICE_HISTORY);
  writeNoticeHistory(userId, trimmed);
  return next;
}

export function markAllNoticesRead(userId: string | null): void {
  const existing = loadNoticeHistory(userId);
  if (existing.every((n) => n.read)) return;
  writeNoticeHistory(
    userId,
    existing.map((n) => (n.read ? n : { ...n, read: true }))
  );
}

export function clearNoticeHistory(userId: string | null): void {
  writeNoticeHistory(userId, []);
}

export function buildLiveNotices(params: {
  projects: Project[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  todayKey: string;
  nowMinutes: number;
}): LiveNoticesResult {
  const { projects, projectTasks, dailyTodos, todayKey, nowMinutes } = params;
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const allItems: DailyTaskItem[] = [
    ...projectTasks
      .filter((t) => t.status !== 'done' && isActiveProjectTask(t, projectMap))
      .map(toProjectTaskItem),
    ...dailyTodos.filter((d) => d.status !== 'done').map(toDailyTodoItem),
  ];

  const upcomingToday: LiveNoticeItem[] = allItems
    .filter((item) => item.dateKey === todayKey && Boolean(item.scheduledTime))
    .sort((a, b) => (a.scheduledTime ?? '').localeCompare(b.scheduledTime ?? ''))
    .map((item) => {
      const taskMinutes = toMinutesOfDay(item.scheduledTime!);
      const diff = taskMinutes - nowMinutes;
      const isUrgent = diff >= -15 && diff <= 60;
      const project =
        item.type === 'project_task' ? projectMap.get(item.task.projectId) : undefined;
      const subtitle = project ? project.title : 'Cá nhân';
      return {
        id: `upcoming:${item.key}`,
        kind: 'due_soon',
        title: item.title,
        subtitle,
        timeLabel: item.scheduledTime ?? undefined,
        isUrgent,
        task: item,
      };
    });

  const overdue: LiveNoticeItem[] = allItems
    .filter((item) => item.dateKey < todayKey)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .map((item) => {
      const project =
        item.type === 'project_task' ? projectMap.get(item.task.projectId) : undefined;
      const subtitle = project
        ? `${project.title} · ${formatShortDate(item.dateKey)}`
        : `Cá nhân · ${formatShortDate(item.dateKey)}`;
      return {
        id: `overdue:${item.key}`,
        kind: 'overdue',
        title: item.title,
        subtitle,
        timeLabel: item.scheduledTime ?? undefined,
        task: item,
      };
    });

  return { upcomingToday, overdue };
}

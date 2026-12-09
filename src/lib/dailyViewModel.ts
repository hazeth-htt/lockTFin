import { getPhaseWorkloadDensity } from './dates';
import type { DailyTodo, Phase, Project, ProjectTask } from '../types/planner';

export type TaskSourceFilter = 'all' | 'project' | 'daily';

export type DailyTaskItem =
  | {
      key: string;
      type: 'project_task';
      task: ProjectTask;
      dateKey: string;
      scheduledTime: string | null;
      title: string;
      status: 'todo' | 'done';
      createdAt: string;
    }
  | {
      key: string;
      type: 'daily_todo';
      task: DailyTodo;
      dateKey: string;
      scheduledTime: string | null;
      title: string;
      status: 'todo' | 'done';
      createdAt: string;
    };

export function toProjectTaskItem(task: ProjectTask): DailyTaskItem {
  return {
    key: `pt:${task.id}`,
    type: 'project_task',
    task,
    dateKey: task.scheduledDate,
    scheduledTime: task.scheduledTime,
    title: task.title,
    status: task.status,
    createdAt: task.createdAt,
  };
}

export function toDailyTodoItem(todo: DailyTodo): DailyTaskItem {
  return {
    key: `dt:${todo.id}`,
    type: 'daily_todo',
    task: todo,
    dateKey: todo.dateKey,
    scheduledTime: todo.scheduledTime,
    title: todo.title,
    status: todo.status,
    createdAt: todo.createdAt,
  };
}

function compareIncompleteItems(a: DailyTaskItem, b: DailyTaskItem): number {
  const timeA = a.scheduledTime || '99:99';
  const timeB = b.scheduledTime || '99:99';
  if (timeA !== timeB) return timeA.localeCompare(timeB);
  return a.createdAt.localeCompare(b.createdAt);
}

export interface DailyWorkspaceModel {
  totalDayCount: number;
  completedDayCount: number;
  overdueItems: DailyTaskItem[];
  mitItems: DailyTaskItem[];
  remainingItems: DailyTaskItem[];
  completedItems: DailyTaskItem[];
  hasAnyMatchingDayItems: boolean;
}

export interface BuildDailyWorkspaceInput {
  projects: Project[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  selectedDateKey: string;
  todayKey: string;
  sourceFilter: TaskSourceFilter;
  searchQuery: string;
}

export function isActiveProjectTask(
  task: ProjectTask,
  projectMap: Map<string, Project>
): boolean {
  const proj = projectMap.get(task.projectId);
  if (!proj) return true;
  return proj.status === 'active';
}

export function buildDayDotColorsMap(
  projects: Project[],
  projectTasks: ProjectTask[],
  dailyTodos: DailyTodo[],
  paletteLookup: Record<string, { dot: string }>
): Map<string, string[]> {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const dotMap = new Map<string, string[]>();

  for (const task of projectTasks) {
    if (!isActiveProjectTask(task, projectMap)) continue;
    const proj = projectMap.get(task.projectId);
    const dot =
      (proj && paletteLookup[proj.color]?.dot) || 'var(--ds-accent-primary)';
    let list = dotMap.get(task.scheduledDate);
    if (!list) {
      list = [];
      dotMap.set(task.scheduledDate, list);
    }
    if (list.length < 3 && !list.includes(dot)) {
      list.push(dot);
    }
  }

  for (const todo of dailyTodos) {
    let list = dotMap.get(todo.dateKey);
    if (!list) {
      list = [];
      dotMap.set(todo.dateKey, list);
    }
    if (list.length < 3 && !list.includes('var(--ds-text-muted)')) {
      list.push('var(--ds-text-muted)');
    }
  }

  return dotMap;
}

export function buildDailyWorkspaceModel({
  projects,
  projectTasks,
  dailyTodos,
  selectedDateKey,
  todayKey,
  sourceFilter,
  searchQuery,
}: BuildDailyWorkspaceInput): DailyWorkspaceModel {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const query = searchQuery.trim().toLowerCase();

  // Unfiltered selected-day items drive the daily completion summary consistently
  const allDayProjectItems = projectTasks
    .filter(
      (t) =>
        t.scheduledDate === selectedDateKey && isActiveProjectTask(t, projectMap)
    )
    .map(toProjectTaskItem);
  const allDayPersonalItems = dailyTodos
    .filter((d) => d.dateKey === selectedDateKey)
    .map(toDailyTodoItem);
  const allDayItems = [...allDayProjectItems, ...allDayPersonalItems];

  const matchesFilterAndSearch = (item: DailyTaskItem): boolean => {
    if (sourceFilter === 'project' && item.type !== 'project_task') return false;
    if (sourceFilter === 'daily' && item.type !== 'daily_todo') return false;
    if (!query) return true;
    if (item.title.toLowerCase().includes(query)) return true;
    if (item.type === 'project_task') {
      const proj = projectMap.get(item.task.projectId);
      if (proj && proj.title.toLowerCase().includes(query)) return true;
    }
    return false;
  };

  const filteredDayItems = allDayItems.filter(matchesFilterAndSearch);

  // Overdue items appear only on the Today view, never duplicated into selected day list
  const overdueItems: DailyTaskItem[] =
    selectedDateKey === todayKey
      ? [
          ...projectTasks
            .filter((t) => {
              if (t.status === 'done' || t.scheduledDate >= todayKey) return false;
              return isActiveProjectTask(t, projectMap);
            })
            .map(toProjectTaskItem),
          ...dailyTodos
            .filter((d) => d.status !== 'done' && d.dateKey < todayKey)
            .map(toDailyTodoItem),
        ]
          .filter(matchesFilterAndSearch)
          .sort((a, b) => a.dateKey.localeCompare(b.dateKey) || compareIncompleteItems(a, b))
      : [];

  const mitItems = filteredDayItems
    .filter(
      (item) =>
        item.status !== 'done' && item.type === 'project_task' && item.task.isMit
    )
    .sort(compareIncompleteItems);

  const remainingItems = filteredDayItems
    .filter(
      (item) =>
        item.status !== 'done' && !(item.type === 'project_task' && item.task.isMit)
    )
    .sort(compareIncompleteItems);

  const completedItems = filteredDayItems
    .filter((item) => item.status === 'done')
    .sort(compareIncompleteItems);

  return {
    totalDayCount: allDayItems.length,
    completedDayCount: allDayItems.filter((i) => i.status === 'done').length,
    overdueItems,
    mitItems,
    remainingItems,
    completedItems,
    hasAnyMatchingDayItems:
      mitItems.length > 0 || remainingItems.length > 0 || completedItems.length > 0,
  };
}

export interface RelevantPhaseInfo {
  phase: Phase | null;
  phaseIndex: number;
  totalPhases: number;
  relation: 'none' | 'active' | 'overdue' | 'upcoming' | 'gap' | 'completed';
}

/**
 * Identifies the most relevant phase for a ProjectCard without assuming one active phase always exists.
 * Priority: active window -> overdue phase -> nearest upcoming phase -> next phase after gap -> last completed phase.
 */
export function pickRelevantPhase(
  projectPhases: Phase[],
  projectTasks: ProjectTask[],
  todayKey: string
): RelevantPhaseInfo {
  const sorted = [...projectPhases].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate)
  );
  if (sorted.length === 0) {
    return { phase: null, phaseIndex: -1, totalPhases: 0, relation: 'none' };
  }

  const withIndex = (ph: Phase, relation: RelevantPhaseInfo['relation']): RelevantPhaseInfo => ({
    phase: ph,
    phaseIndex: sorted.findIndex((item) => item.id === ph.id),
    totalPhases: sorted.length,
    relation,
  });

  const active = sorted.find((ph) => todayKey >= ph.startDate && todayKey <= ph.endDate);
  if (active) return withIndex(active, 'active');

  const overdue = sorted.find(
    (ph) => getPhaseWorkloadDensity(ph, projectTasks, todayKey).isOverdue
  );
  if (overdue) return withIndex(overdue, 'overdue');

  const upcoming = sorted.find((ph) => ph.startDate > todayKey);
  if (upcoming) {
    const hasPast = sorted.some((ph) => ph.endDate < todayKey);
    return withIndex(upcoming, hasPast ? 'gap' : 'upcoming');
  }

  return withIndex(sorted[sorted.length - 1], 'completed');
}

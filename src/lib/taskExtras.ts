export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskExtras {
  notes: string;
  subtasks: SubtaskItem[];
}

const STORAGE_PREFIX = 'locktfin.taskExtras.v1';

function storageKey(userId: string | null): string {
  return `${STORAGE_PREFIX}:${userId ?? 'anon'}`;
}

function readAllExtras(userId: string | null): Record<string, TaskExtras> {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, TaskExtras>) : {};
  } catch {
    return {};
  }
}

export const TASK_EXTRAS_UPDATED_EVENT = 'locktfin:task-extras-updated';

function writeAllExtras(userId: string | null, map: Record<string, TaskExtras>): void {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(TASK_EXTRAS_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTaskExtras(userId: string | null, taskKey: string): TaskExtras {
  const all = readAllExtras(userId);
  const found = all[taskKey];
  if (!found) return { notes: '', subtasks: [] };
  return {
    notes: typeof found.notes === 'string' ? found.notes : '',
    subtasks: Array.isArray(found.subtasks) ? found.subtasks : [],
  };
}

export function saveTaskExtras(
  userId: string | null,
  taskKey: string,
  extras: TaskExtras
): void {
  const all = readAllExtras(userId);
  const trimmedNotes = extras.notes;
  if (!trimmedNotes.trim() && extras.subtasks.length === 0) {
    delete all[taskKey];
  } else {
    all[taskKey] = {
      notes: trimmedNotes,
      subtasks: extras.subtasks,
    };
  }
  writeAllExtras(userId, all);
}

export function deleteTaskExtras(userId: string | null, taskKey: string): void {
  const all = readAllExtras(userId);
  if (taskKey in all) {
    delete all[taskKey];
    writeAllExtras(userId, all);
  }
}

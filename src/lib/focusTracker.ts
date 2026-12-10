export interface FocusSessionRecord {
  id: string;
  dateKey: string; // 'YYYY-MM-DD'
  minutes: number;
  taskKey?: string;
  taskTitle?: string;
  completedAt: string;
}

const STORAGE_PREFIX = 'locktfin.focusSessions.v1';

function storageKey(userId: string | null): string {
  return `${STORAGE_PREFIX}:${userId ?? 'anon'}`;
}

export function loadFocusSessions(userId: string | null): FocusSessionRecord[] {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FocusSessionRecord =>
        item &&
        typeof item.id === 'string' &&
        typeof item.dateKey === 'string' &&
        typeof item.minutes === 'number' &&
        item.minutes > 0
    );
  } catch {
    return [];
  }
}

export function saveFocusSession(
  userId: string | null,
  session: Omit<FocusSessionRecord, 'id' | 'completedAt'>
): FocusSessionRecord[] {
  const minutes = Math.max(1, Math.round(session.minutes));
  const next: FocusSessionRecord = {
    ...session,
    minutes,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    completedAt: new Date().toISOString(),
  };
  const list = [...loadFocusSessions(userId), next];
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
  return list;
}

export function summarizeFocusSessions(
  sessions: FocusSessionRecord[],
  todayKey: string
): { totalMinutes: number; todayMinutes: number; sessionCount: number } {
  let totalMinutes = 0;
  let todayMinutes = 0;
  for (const s of sessions) {
    totalMinutes += s.minutes;
    if (s.dateKey === todayKey) {
      todayMinutes += s.minutes;
    }
  }
  return {
    totalMinutes,
    todayMinutes,
    sessionCount: sessions.length,
  };
}

export function formatFocusDuration(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} phút`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}g ${mins}p` : `${hours} giờ`;
}

import { useEffect, useState } from 'react';
import { formatDateKey } from '../lib/dates';

/**
 * Returns the current local YYYY-MM-DD key and updates automatically
 * when local midnight passes or when the window/tab regains visibility/focus.
 */
export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => formatDateKey(new Date()));

  useEffect(() => {
    let timerId: number | undefined;

    const syncNow = () => {
      const next = formatDateKey(new Date());
      setTodayKey((curr) => (curr === next ? curr : next));
    };

    const scheduleMidnightTick = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1
      );
      const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
      timerId = window.setTimeout(() => {
        syncNow();
        scheduleMidnightTick();
      }, delay);
    };

    scheduleMidnightTick();

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, []);

  return todayKey;
}

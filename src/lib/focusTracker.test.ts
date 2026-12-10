import { describe, expect, it } from 'vitest';
import {
  formatFocusDuration,
  summarizeFocusSessions,
  type FocusSessionRecord,
} from './focusTracker';

describe('focusTracker', () => {
  it('summarizes total and today focus minutes accurately', () => {
    const sessions: FocusSessionRecord[] = [
      { id: '1', dateKey: '2026-12-09', minutes: 25, completedAt: '' },
      { id: '2', dateKey: '2026-12-10', minutes: 50, completedAt: '' },
      { id: '3', dateKey: '2026-12-10', minutes: 15, completedAt: '' },
    ];
    const summary = summarizeFocusSessions(sessions, '2026-12-10');
    expect(summary.totalMinutes).toBe(90);
    expect(summary.todayMinutes).toBe(65);
    expect(summary.sessionCount).toBe(3);
  });

  it('formats focus durations cleanly in Vietnamese', () => {
    expect(formatFocusDuration(0)).toBe('0 phút');
    expect(formatFocusDuration(45)).toBe('45 phút');
    expect(formatFocusDuration(60)).toBe('1 giờ');
    expect(formatFocusDuration(95)).toBe('1g 35p');
  });
});

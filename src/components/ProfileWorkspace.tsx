import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Button,
  Card,
  Divider,
  Toggle,
  useTheme,
} from '../design-system';
import {
  buildActivityTrackerModel,
  type ActivityDayCell,
  type ActivityLevel,
} from '../lib/activityTracker';
import { formatDisplayDate } from '../lib/dates';
import {
  formatFocusDuration,
  loadFocusSessions,
  summarizeFocusSessions,
} from '../lib/focusTracker';
import { appendNoticeEntry } from '../lib/noticeCenter';
import {
  getNotificationsEnabled,
  isSystemNotificationSupported,
  requestNotificationPermission,
  sendDesktopNotification,
  setNotificationsEnabled,
} from '../lib/runtime';
import { getSupabaseClient } from '../lib/supabase';
import type { DailyTodo, ProjectTask } from '../types/planner';

interface ProfileWorkspaceProps {
  user: User;
  todayKey: string;
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
}

const LIGHT_LEVEL_COLORS: Record<ActivityLevel, string> = {
  0: '#f1f1f4',
  1: '#cfe3d4',
  2: '#8ec19e',
  3: '#529468',
  4: '#2d6641',
};

const DARK_LEVEL_COLORS: Record<ActivityLevel, string> = {
  0: '#2c2f29',
  1: '#203b2a',
  2: '#2e5d3f',
  3: '#47865c',
  4: '#6eb484',
};

const WEEKDAY_ROWS = ['T2', '', 'T4', '', 'T6', '', ''];

export function ProfileWorkspace({
  user,
  todayKey,
  projectTasks,
  dailyTodos,
}: ProfileWorkspaceProps) {
  const { theme, toggleTheme } = useTheme();
  const [notificationsOn, setNotificationsOn] = useState<boolean>(() =>
    getNotificationsEnabled()
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<ActivityDayCell | null>(null);
  const heatmapScrollRef = useRef<HTMLDivElement | null>(null);

  const notificationsSupported = isSystemNotificationSupported();
  const accountInitial = (user.email?.trim()[0] ?? 'U').toUpperCase();
  const palette = theme === 'dark' ? DARK_LEVEL_COLORS : LIGHT_LEVEL_COLORS;

  const activity = useMemo(
    () =>
      buildActivityTrackerModel({
        projectTasks,
        dailyTodos,
        todayKey,
        weeksCount: 52,
      }),
    [projectTasks, dailyTodos, todayKey]
  );

  const focusSummary = useMemo(
    () => summarizeFocusSessions(loadFocusSessions(user.id), todayKey),
    [user.id, todayKey]
  );

  // Auto-scroll heatmap to the latest weeks (rightmost) so today is immediately visible on narrow screens
  useEffect(() => {
    const el = heatmapScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [activity.weeks.length]);

  const monthLabelMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of activity.monthLabels) {
      map.set(m.weekIndex, m.label);
    }
    return map;
  }, [activity.monthLabels]);

  const todayCell = useMemo(
    () => activity.weeks.flat().find((c) => c.isToday) ?? null,
    [activity.weeks]
  );
  const activeCell = selectedCell ?? todayCell;

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setStatusMsg(error.message || 'Không thể đăng xuất lúc này.');
    }
  };

  const handleToggleNotifications = async (next: boolean) => {
    setStatusMsg(null);
    if (!next) {
      setNotificationsEnabled(false);
      setNotificationsOn(false);
      return;
    }
    const granted = await requestNotificationPermission();
    setNotificationsEnabled(true);
    setNotificationsOn(true);
    if (!granted) {
      setStatusMsg('Chưa được cấp quyền thông báo trên thiết bị này.');
    }
  };

  const handleTestNotification = async () => {
    setStatusMsg(null);
    const sent = await sendDesktopNotification(
      'LOCK TF IN',
      'Thông báo hệ thống đã sẵn sàng trên thiết bị này.',
      { force: true }
    );
    if (sent) {
      appendNoticeEntry(user.id, {
        kind: 'system',
        title: 'Đã thử thông báo',
        body: 'Thông báo hệ thống đang hoạt động bình thường.',
      });
      setStatusMsg('Đã gửi thông báo thử.');
    } else {
      setStatusMsg(
        'Chưa có quyền thông báo — hãy bật trong Cài đặt hệ thống (Notifications) cho LOCK TF IN.'
      );
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4 lg:h-full lg:overflow-y-auto lg:pr-1">
      {/* Desktop Page Title (hidden on mobile because MobileHeader already shows Hồ sơ) */}
      <div className="hidden shrink-0 items-baseline justify-between lg:flex">
        <h2 className="font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--ds-text-primary)]">
          Hồ sơ
        </h2>
      </div>

      {/* 1. Account Card */}
      <Card padding="md" radius="lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--ds-accent-strong)] text-[17px] font-semibold text-[var(--ds-accent-foreground)]"
            >
              {accountInitial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-[var(--ds-text-primary)]">
                {user.email}
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--ds-text-muted)]">
                Đang đồng bộ dữ liệu
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            leftIcon="sign-out"
            onClick={handleSignOut}
          >
            Đăng xuất
          </Button>
        </div>
      </Card>

      {/* 2. Quick Stats Row */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <Card padding="sm" radius="lg" className="sm:p-4">
          <p className="text-[11px] sm:text-[12px] font-medium text-[var(--ds-text-muted)]">
            Đã hoàn thành
          </p>
          <p className="mt-1 text-[20px] sm:text-[24px] font-semibold tabular-nums leading-tight text-[var(--ds-text-primary)]">
            {activity.totalCompleted}
          </p>
        </Card>

        <Card padding="sm" radius="lg" className="sm:p-4">
          <p className="text-[11px] sm:text-[12px] font-medium text-[var(--ds-text-muted)]">
            Chuỗi hiện tại
          </p>
          <p className="mt-1 text-[20px] sm:text-[24px] font-semibold tabular-nums leading-tight text-[var(--ds-text-primary)]">
            {activity.currentStreak}
            <span className="ml-1 text-[12px] font-medium text-[var(--ds-text-muted)]">
              ngày
            </span>
          </p>
        </Card>

        <Card padding="sm" radius="lg" className="sm:p-4">
          <p className="text-[11px] sm:text-[12px] font-medium text-[var(--ds-text-muted)]">
            Kỷ lục chuỗi
          </p>
          <p className="mt-1 text-[20px] sm:text-[24px] font-semibold tabular-nums leading-tight text-[var(--ds-text-primary)]">
            {activity.longestStreak}
            <span className="ml-1 text-[12px] font-medium text-[var(--ds-text-muted)]">
              ngày
            </span>
          </p>
        </Card>

        <Card padding="sm" radius="lg" className="sm:p-4">
          <p className="text-[11px] sm:text-[12px] font-medium text-[var(--ds-text-muted)]">
            Tập trung
          </p>
          <p className="mt-1 text-[20px] sm:text-[24px] font-semibold tabular-nums leading-tight text-[var(--ds-text-primary)]">
            {formatFocusDuration(focusSummary.totalMinutes)}
          </p>
        </Card>
      </div>

      {/* 3. GitHub-style Contribution Activity Tracker */}
      <Card padding="md" radius="lg">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-[17px] font-semibold text-[var(--ds-text-primary)]">
            Hoạt động
          </h3>
          <span className="text-[12px] tabular-nums text-[var(--ds-text-muted)]">
            {activity.totalCompleted} công việc trong 12 tháng qua
          </span>
        </div>

        <div
          ref={heatmapScrollRef}
          className="mt-3.5 overflow-x-auto pb-1.5"
        >
          <div className="inline-flex flex-col gap-1">
            {/* Month labels row */}
            <div className="flex items-center gap-[3px] pl-6">
              {activity.weeks.map((_, weekIdx) => {
                const label = monthLabelMap.get(weekIdx);
                return (
                  <div
                    key={weekIdx}
                    className="w-[11px] shrink-0 overflow-visible whitespace-nowrap text-[10px] font-medium text-[var(--ds-text-muted)]"
                  >
                    {label ?? ''}
                  </div>
                );
              })}
            </div>

            {/* Weekday labels + 52x7 Heatmap Grid */}
            <div className="flex gap-1.5">
              {/* Left weekday axis */}
              <div className="flex w-[18px] shrink-0 flex-col gap-[3px]">
                {WEEKDAY_ROWS.map((wd, i) => (
                  <span
                    key={i}
                    className="flex h-[11px] items-center text-[9.5px] leading-none text-[var(--ds-text-muted)]"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              {/* 52 week columns */}
              <div
                role="grid"
                aria-label="Biểu đồ hoạt động hoàn thành công việc"
                className="flex gap-[3px]"
              >
                {activity.weeks.map((week, weekIdx) => (
                  <div key={weekIdx} className="flex flex-col gap-[3px]">
                    {week.map((cell) => {
                      const isSelected = activeCell?.dateKey === cell.dateKey;
                      const tooltip = cell.isFuture
                        ? cell.dateKey
                        : cell.count > 0
                          ? `${formatDisplayDate(cell.dateKey)}: ${cell.count} công việc hoàn thành`
                          : `${formatDisplayDate(cell.dateKey)}: Chưa có công việc hoàn thành`;

                      return (
                        <button
                          key={cell.dateKey}
                          type="button"
                          disabled={cell.isFuture}
                          title={tooltip}
                          aria-label={tooltip}
                          onMouseEnter={() => {
                            if (!cell.isFuture) setSelectedCell(cell);
                          }}
                          onClick={() => {
                            if (!cell.isFuture) setSelectedCell(cell);
                          }}
                          style={{
                            backgroundColor: cell.isFuture
                              ? 'transparent'
                              : palette[cell.level],
                          }}
                          className={`h-[11px] w-[11px] rounded-[3px] transition-transform ${
                            cell.isFuture
                              ? 'pointer-events-none opacity-0'
                              : 'cursor-pointer hover:scale-125'
                          } ${
                            isSelected
                              ? 'ring-1.5 ring-[var(--ds-text-primary)] ring-offset-1 ring-offset-[var(--ds-bg-surface)]'
                              : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Selected day readout + Legend */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ds-border-subtle)] pt-2.5 text-[12px]">
          <span className="text-[var(--ds-text-secondary)]">
            {activeCell ? (
              <>
                <span className="font-medium text-[var(--ds-text-primary)]">
                  {formatDisplayDate(activeCell.dateKey)}
                </span>
                {' · '}
                {activeCell.count > 0
                  ? `${activeCell.count} công việc hoàn thành`
                  : 'Chưa có công việc hoàn thành'}
              </>
            ) : (
              'Chạm vào ô ngày để xem chi tiết'
            )}
          </span>

          <div className="flex items-center gap-1 text-[11px] text-[var(--ds-text-muted)]">
            <span>Ít</span>
            {([0, 1, 2, 3, 4] as ActivityLevel[]).map((lvl) => (
              <span
                key={lvl}
                aria-hidden="true"
                style={{ backgroundColor: palette[lvl] }}
                className="inline-block h-[10px] w-[10px] rounded-[2.5px]"
              />
            ))}
            <span>Nhiều</span>
          </div>
        </div>
      </Card>

      {/* 4. Settings Card */}
      <Card padding="none" radius="lg" className="overflow-hidden">
        <div className="border-b border-[var(--ds-border-subtle)] px-4 py-3">
          <h3 className="font-display text-[17px] font-semibold text-[var(--ds-text-primary)]">
            Cài đặt
          </h3>
        </div>

        <div className="p-4">
          <Toggle
            className="w-full"
            checked={theme === 'dark'}
            onChange={toggleTheme}
            label="Giao diện tối"
            description="Dịu mắt hơn khi làm việc buổi tối"
          />
        </div>

        <Divider />

        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0 flex-1">
            <Toggle
              className="w-full"
              checked={notificationsSupported && notificationsOn}
              disabled={!notificationsSupported}
              onChange={(next) => void handleToggleNotifications(next)}
              label="Bật thông báo"
              description={
                notificationsSupported
                  ? undefined
                  : 'Chưa hỗ trợ thông báo hệ thống trên thiết bị này'
              }
            />
          </div>
          {notificationsSupported && notificationsOn && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon="bell"
              onClick={() => void handleTestNotification()}
            >
              Gửi thử
            </Button>
          )}
        </div>
      </Card>

      {statusMsg && (
        <div
          role="status"
          className="rounded-[12px] bg-[var(--ds-accent-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--ds-accent-text)]"
        >
          {statusMsg}
        </div>
      )}
    </div>
  );
}

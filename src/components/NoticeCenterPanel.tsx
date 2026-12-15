import { useMemo } from 'react';
import { Badge, Button, Dialog, Icon } from '../design-system';
import type { DailyTaskItem } from '../lib/dailyViewModel';
import { buildLiveNotices, type NoticeHistoryEntry } from '../lib/noticeCenter';
import { getNotificationsEnabled } from '../lib/runtime';
import type { DailyTodo, Project, ProjectTask } from '../types/planner';

interface NoticeCenterPanelProps {
  open: boolean;
  onClose: () => void;
  todayKey: string;
  projects: Project[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  history: NoticeHistoryEntry[];
  onSelectTask: (item: DailyTaskItem) => void;
  onMarkAllRead: () => void;
  onClearHistory: () => void;
  onOpenSettings: () => void;
}

function formatRelativeTime(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) return '';
  const diffMin = Math.floor((Date.now() - timestamp) / 60_000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const d = new Date(timestamp);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function NoticeCenterPanel({
  open,
  onClose,
  todayKey,
  projects,
  projectTasks,
  dailyTodos,
  history,
  onSelectTask,
  onMarkAllRead,
  onClearHistory,
  onOpenSettings,
}: NoticeCenterPanelProps) {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const liveNotices = useMemo(
    () =>
      buildLiveNotices({
        projects,
        projectTasks,
        dailyTodos,
        todayKey,
        nowMinutes,
      }),
    [projects, projectTasks, dailyTodos, todayKey, nowMinutes]
  );

  const notificationsEnabled = getNotificationsEnabled();
  const hasUnread = history.some((n) => !n.read);
  const hasLive = liveNotices.upcomingToday.length > 0 || liveNotices.overdue.length > 0;
  const isEmpty = !hasLive && history.length === 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Thông báo"
      maxWidth="sm"
      mobileSheet
      footer={
        !notificationsEnabled ? (
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-[12px] text-[var(--ds-text-muted)]">
              Thông báo hệ thống đang tắt
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
            >
              Bật trong Cài đặt
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {isEmpty && (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ds-bg-surface-secondary)] text-[var(--ds-text-muted)]">
              <Icon name="bell" size="md" tone="inherit" />
            </span>
            <p className="text-[13.5px] font-medium text-[var(--ds-text-muted)]">
              Không có thông báo mới
            </p>
          </div>
        )}

        {/* Live attention items: upcoming timed today + overdue */}
        {hasLive && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold text-[var(--ds-text-secondary)]">
                Cần chú ý
              </h3>
              <span className="text-[11px] font-medium tabular-nums text-[var(--ds-text-muted)]">
                {liveNotices.upcomingToday.length + liveNotices.overdue.length} mục
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              {liveNotices.upcomingToday.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTask(item.task);
                  }}
                  className="ds-transition-fast flex w-full items-center justify-between gap-3 rounded-[12px] bg-[var(--ds-bg-surface-secondary)] px-3.5 py-2.5 text-left cursor-pointer hover:bg-[var(--ds-bg-surface-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ds-bg-surface-elevated)] text-[var(--ds-text-primary)]">
                      <Icon name="clock" size="xs" tone="inherit" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[var(--ds-text-primary)]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11.5px] text-[var(--ds-text-muted)]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.timeLabel && (
                      <Badge tone={item.isUrgent ? 'warning' : 'neutral'}>
                        {item.timeLabel}
                      </Badge>
                    )}
                    <Icon name="chevron-right" size="xs" tone="muted" />
                  </div>
                </button>
              ))}

              {liveNotices.overdue.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTask(item.task);
                  }}
                  className="ds-transition-fast flex w-full items-center justify-between gap-3 rounded-[12px] bg-[var(--ds-bg-surface-secondary)] px-3.5 py-2.5 text-left cursor-pointer hover:bg-[var(--ds-bg-surface-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ds-status-warning-soft)] text-[var(--ds-status-warning)]">
                      <Icon name="alarm" size="xs" tone="inherit" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[var(--ds-text-primary)]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11.5px] text-[var(--ds-text-muted)]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge tone="warning">Quá hạn</Badge>
                    <Icon name="chevron-right" size="xs" tone="muted" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Recent notification history */}
        {history.length > 0 && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[12px] font-semibold text-[var(--ds-text-secondary)]">
                Gần đây
              </h3>
              <div className="flex items-center gap-1">
                {hasUnread && (
                  <Button variant="ghost" size="sm" onClick={onMarkAllRead}>
                    Đánh dấu đã đọc
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={onClearHistory}>
                  Xóa
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {history.map((entry) => {
                const iconName =
                  entry.kind === 'focus'
                    ? 'lightning'
                    : entry.kind === 'system'
                      ? 'info'
                      : 'bell';
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start gap-2.5 rounded-[12px] px-3.5 py-2.5 ${
                      entry.read
                        ? 'bg-[var(--ds-bg-surface-secondary)]/60'
                        : 'bg-[var(--ds-bg-surface-secondary)]'
                    }`}
                  >
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ds-bg-surface-elevated)] text-[var(--ds-text-secondary)]">
                      <Icon name={iconName} size="xs" tone="inherit" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-semibold text-[var(--ds-text-primary)]">
                          {entry.title}
                        </p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-[11px] tabular-nums text-[var(--ds-text-muted)]">
                            {formatRelativeTime(entry.createdAt)}
                          </span>
                          {!entry.read && (
                            <span
                              aria-label="Chưa đọc"
                              className="h-1.5 w-1.5 rounded-full bg-[var(--ds-accent-strong)]"
                            />
                          )}
                        </div>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[var(--ds-text-secondary)] break-words">
                        {entry.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </Dialog>
  );
}

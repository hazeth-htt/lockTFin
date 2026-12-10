import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppShell,
  Icon,
  IconButton,
  NavigationRail,
  Toast,
  useTheme,
} from './design-system';
import { formatDateKey, formatDisplayDate, formatMonthKey, shiftMonth } from './lib/dates';
import {
  isActiveProjectTask,
  toDailyTodoItem,
  toProjectTaskItem,
  type DailyTaskItem,
} from './lib/dailyViewModel';
import { isTauriRuntime, sendDesktopNotification } from './lib/runtime';
import { saveFocusSession } from './lib/focusTracker';
import { triggerHaptic } from './lib/haptics';
import { usePlannerStore } from './hooks/usePlannerStore';
import { useTodayKey } from './hooks/useTodayKey';
import { HeaderBar } from './components/HeaderBar';
import sidebarLogo from './assets/sidebar-logo.png';
import { AuthGate } from './components/AuthGate';
import { DailyWorkspace } from './components/DailyWorkspace';
import { FocusTimerModal } from './components/FocusTimerModal';
import { ProjectsWorkspace } from './components/ProjectsWorkspace';
import { TaskDetailPanel } from './components/TaskDetailPanel';
import { QuickAddModal } from './components/QuickAddModal';

const CalendarPlannerView = lazy(() =>
  import('./components/CalendarPlannerView').then((m) => ({ default: m.CalendarPlannerView }))
);
const ProjectWorkspace = lazy(() =>
  import('./components/ProjectWorkspace').then((m) => ({ default: m.ProjectWorkspace }))
);
const ProfileWorkspace = lazy(() =>
  import('./components/ProfileWorkspace').then((m) => ({ default: m.ProfileWorkspace }))
);

function toMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

const FIRED_REMINDERS_KEY = 'locktfin.firedReminders';

function loadFiredReminders(todayKey: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(FIRED_REMINDERS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((k) => typeof k === 'string' && k.includes(`:${todayKey}:`)));
  } catch {
    return new Set();
  }
}

function saveFiredReminders(keys: Set<string>) {
  try {
    window.localStorage.setItem(FIRED_REMINDERS_KEY, JSON.stringify(Array.from(keys)));
  } catch {
    // Ignore storage quota errors
  }
}

type DesktopNavDestination = 'workspace' | 'calendar' | 'projects' | 'profile';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const todayKey = useTodayKey();
  const prevTodayKeyRef = useRef(todayKey);

  const [monthKey, setMonthKey] = useState(() => formatMonthKey(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [desktopNav, setDesktopNav] = useState<DesktopNavDestination>('workspace');
  const [mobileTab, setMobileTab] = useState<'today' | 'calendar' | 'projects' | 'profile'>('today');

  const [selectedTaskKey, setSelectedTaskKey] = useState<string | null>(null);
  const [focusTask, setFocusTask] = useState<DailyTaskItem | null>(null);
  const [activeProjectTarget, setActiveProjectTarget] = useState<{
    projectId: string;
    phaseId?: string | null;
  } | null>(null);

  const [quickAddState, setQuickAddState] = useState<{
    open: boolean;
    projectId?: string;
    phaseId?: string;
  }>({ open: false });
  const [toast, setToast] = useState<{ message: string; tone?: 'neutral' | 'danger' } | null>(null);
  const toastTimerRef = useRef<number | undefined>(undefined);
  const firedRemindersRef = useRef<Set<string>>(loadFiredReminders(todayKey));

  const store = usePlannerStore();

  // Keep refs to latest collections for stable reminder interval
  const projectsRef = useRef(store.projects);
  const projectTasksRef = useRef(store.projectTasks);
  const dailyTodosRef = useRef(store.dailyTodos);
  projectsRef.current = store.projects;
  projectTasksRef.current = store.projectTasks;
  dailyTodosRef.current = store.dailyTodos;

  // Auto-advance selectedDateKey across local midnight if user was viewing "Today"
  useEffect(() => {
    const prevToday = prevTodayKeyRef.current;
    if (prevToday !== todayKey) {
      prevTodayKeyRef.current = todayKey;
      setSelectedDateKey((curr) => (curr === prevToday ? todayKey : curr));
      setMonthKey((curr) => (curr === prevToday.slice(0, 7) ? todayKey.slice(0, 7) : curr));
    }
  }, [todayKey]);

  const showToast = useCallback((message: string, tone: 'neutral' | 'danger' = 'neutral') => {
    if (toastTimerRef.current !== undefined) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = undefined;
      setToast(null);
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== undefined) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Surface cloud sync or mutation errors clearly
  useEffect(() => {
    if (!store.syncError) return;
    showToast(`Lỗi đồng bộ: ${store.syncError}`, 'danger');
    store.clearSyncError();
  }, [store.syncError, store.clearSyncError, showToast]);

  const selectedTaskItem: DailyTaskItem | null = useMemo(() => {
    if (!selectedTaskKey) return null;
    if (selectedTaskKey.startsWith('pt:')) {
      const id = selectedTaskKey.slice(3);
      const found = store.projectTasks.find((t) => t.id === id);
      return found ? toProjectTaskItem(found) : null;
    }
    if (selectedTaskKey.startsWith('dt:')) {
      const id = selectedTaskKey.slice(3);
      const found = store.dailyTodos.find((d) => d.id === id);
      return found ? toDailyTodoItem(found) : null;
    }
    return null;
  }, [selectedTaskKey, store.projectTasks, store.dailyTodos]);

  useEffect(() => {
    if (selectedTaskKey && !selectedTaskItem) {
      setSelectedTaskKey(null);
    }
  }, [selectedTaskKey, selectedTaskItem]);

  // Global keyboard shortcuts & Tauri quick-add event (strictly gated on signed-in user)
  const isSignedIn = Boolean(store.user);
  useEffect(() => {
    if (!isSignedIn) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddState((prev) => (prev.open ? { open: false } : { open: true }));
      } else if ((e.metaKey || e.ctrlKey) && e.key === '1') {
        e.preventDefault();
        setActiveProjectTarget(null);
        setDesktopNav('workspace');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '2') {
        e.preventDefault();
        setActiveProjectTarget(null);
        setDesktopNav('calendar');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '3') {
        e.preventDefault();
        setActiveProjectTarget(null);
        setDesktopNav('projects');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '4') {
        e.preventDefault();
        setActiveProjectTarget(null);
        setDesktopNav('profile');
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let cancelled = false;
    let unlisten: (() => void) | undefined;
    if (isTauriRuntime()) {
      import('@tauri-apps/api/event')
        .then(({ listen }) =>
          listen('open-quick-add', () => {
            setQuickAddState({ open: true });
          })
        )
        .then((fn) => {
          if (cancelled) {
            fn();
          } else {
            unlisten = fn;
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
      if (unlisten) unlisten();
    };
  }, [isSignedIn]);

  // Stable reminder engine with bounded 15-min catch-up window & localStorage deduplication
  useEffect(() => {
    if (!isSignedIn) return;

    const isDueWithinCatchupWindow = (scheduledTime: string, nowMinutes: number): boolean => {
      const taskMinutes = toMinutesOfDay(scheduledTime);
      const diff = nowMinutes - taskMinutes;
      return diff >= 0 && diff <= 15;
    };

    const checkDueReminders = () => {
      const now = new Date();
      const nowDateKey = formatDateKey(now);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      // Prune stale fired reminder keys from previous dates
      let mutated = false;
      for (const existing of firedRemindersRef.current) {
        if (!existing.includes(`:${nowDateKey}:`)) {
          firedRemindersRef.current.delete(existing);
          mutated = true;
        }
      }

      const projectMap = new Map(projectsRef.current.map((p) => [p.id, p]));

      const dueProjectTasks = projectTasksRef.current.filter(
        (t) =>
          t.status !== 'done' &&
          t.scheduledDate === nowDateKey &&
          Boolean(t.scheduledTime) &&
          isDueWithinCatchupWindow(t.scheduledTime!, nowMinutes) &&
          isActiveProjectTask(t, projectMap)
      );

      for (const task of dueProjectTasks) {
        const key = `pt:${task.id}:${nowDateKey}:${task.scheduledTime}`;
        if (firedRemindersRef.current.has(key)) continue;
        firedRemindersRef.current.add(key);
        mutated = true;

        showToast(`Đến giờ: ${task.title}`);
        void sendDesktopNotification(
          task.isMit ? 'LOCK TF IN · MIT' : 'LOCK TF IN',
          `${task.scheduledTime} — ${task.title}`
        );
      }

      const dueDailyTodos = dailyTodosRef.current.filter(
        (d) =>
          d.status !== 'done' &&
          d.dateKey === nowDateKey &&
          Boolean(d.scheduledTime) &&
          isDueWithinCatchupWindow(d.scheduledTime!, nowMinutes)
      );

      for (const todo of dueDailyTodos) {
        const key = `dt:${todo.id}:${nowDateKey}:${todo.scheduledTime}`;
        if (firedRemindersRef.current.has(key)) continue;
        firedRemindersRef.current.add(key);
        mutated = true;

        showToast(`Đến giờ: ${todo.title}`);
        void sendDesktopNotification('LOCK TF IN', `${todo.scheduledTime} — ${todo.title}`);
      }

      if (mutated) {
        saveFiredReminders(firedRemindersRef.current);
      }
    };

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 20_000);
    const onResume = () => {
      if (document.visibilityState === 'visible') checkDueReminders();
    };
    window.addEventListener('focus', checkDueReminders);
    document.addEventListener('visibilitychange', onResume);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkDueReminders);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [isSignedIn, showToast]);

  const activeProject = activeProjectTarget
    ? store.projects.find((p) => p.id === activeProjectTarget.projectId) ?? null
    : null;

  useEffect(() => {
    if (activeProjectTarget && !activeProject) {
      setActiveProjectTarget(null);
    }
  }, [activeProjectTarget, activeProject]);

  const selectedTaskProject =
    selectedTaskItem?.type === 'project_task'
      ? store.projects.find((p) => p.id === selectedTaskItem.task.projectId)
      : undefined;
  const selectedTaskPhase =
    selectedTaskItem?.type === 'project_task'
      ? store.phases.find((ph) => ph.id === selectedTaskItem.task.phaseId)
      : undefined;

  if (!store.authReady) {
    return (
      <div className="ds-workspace-bg flex h-dvh items-center justify-center text-[13px] text-[var(--ds-text-muted)]">
        Đang kết nối LOCK TF IN...
      </div>
    );
  }

  if (!store.user) {
    return <AuthGate />;
  }

  const mobileHeaderConfig = (() => {
    if (mobileTab === 'today') {
      const isToday = selectedDateKey === todayKey;
      return {
        title: isToday ? 'Hôm nay' : formatDisplayDate(selectedDateKey),
        subtitle: isToday ? formatDisplayDate(selectedDateKey) : undefined,
        action: null,
      };
    }
    if (mobileTab === 'calendar') {
      return {
        title: 'Lịch',
        subtitle: undefined,
        action: null,
      };
    }
    if (mobileTab === 'profile') {
      return {
        title: 'Hồ sơ',
        subtitle: undefined,
        action: null,
      };
    }
    return {
      title: 'Dự án',
      subtitle: undefined,
      action: null,
    };
  })();

  return (
    <AppShell
      header={
        <HeaderBar
          mobileTitle={mobileHeaderConfig.title}
          mobileSubtitle={mobileHeaderConfig.subtitle}
          mobileAction={mobileHeaderConfig.action}
          hideOnMobile={Boolean(activeProject)}
        />
      }
      rail={
        <NavigationRail<DesktopNavDestination>
          activeId={activeProject ? 'projects' : desktopNav}
          onSelect={(next) => {
            setActiveProjectTarget(null);
            setDesktopNav(next);
          }}
          topSlot={
            <button
              type="button"
              onClick={() => {
                setActiveProjectTarget(null);
                setDesktopNav('workspace');
              }}
              aria-label="LOCK TF IN"
              title="LOCK TF IN"
              className="ds-transition-fast flex h-8 w-8 items-center justify-center cursor-pointer hover:opacity-80"
            >
              <img
                src={sidebarLogo}
                alt="LOCK TF IN"
                className="h-full w-full object-contain dark:invert dark:opacity-90"
              />
            </button>
          }
          items={[
            { id: 'workspace', label: 'Không gian làm việc', icon: 'home', shortcut: '⌘1' },
            { id: 'calendar', label: 'Lịch', icon: 'calendar-range', shortcut: '⌘2' },
            { id: 'projects', label: 'Dự án', icon: 'folder', shortcut: '⌘3' },
          ]}
          bottomSlot={
            <>
              <IconButton
                icon={theme === 'light' ? 'moon' : 'sun'}
                label={theme === 'light' ? 'Bật Dark mode' : 'Bật Light mode'}
                variant="ghost"
                size="md"
                onClick={toggleTheme}
              />
              <IconButton
                icon="settings"
                label="Hồ sơ & Cài đặt (⌘4)"
                variant="ghost"
                size="md"
                active={!activeProject && desktopNav === 'profile'}
                onClick={() => {
                  setActiveProjectTarget(null);
                  setDesktopNav('profile');
                }}
              />
            </>
          }
        />
      }
      bottomBar={
        <nav
          aria-label="Điều hướng di động"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)]/96 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveProjectTarget(null);
                setMobileTab('today');
              }}
              aria-label="Hôm nay"
              aria-current={!activeProject && mobileTab === 'today' ? 'page' : undefined}
              className={`ds-transition-fast flex h-10 w-10 items-center justify-center rounded-[12px] cursor-pointer active:scale-95 ${
                !activeProject && mobileTab === 'today'
                  ? 'bg-[var(--ds-bg-selected)] text-[var(--ds-text-primary)]'
                  : 'text-[var(--ds-text-muted)]'
              }`}
            >
              <Icon name="home" size="md" />
            </button>
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveProjectTarget(null);
                setMobileTab('calendar');
              }}
              aria-label="Lịch"
              aria-current={!activeProject && mobileTab === 'calendar' ? 'page' : undefined}
              className={`ds-transition-fast flex h-10 w-10 items-center justify-center rounded-[12px] cursor-pointer active:scale-95 ${
                !activeProject && mobileTab === 'calendar'
                  ? 'bg-[var(--ds-bg-selected)] text-[var(--ds-text-primary)]'
                  : 'text-[var(--ds-text-muted)]'
              }`}
            >
              <Icon name="calendar-range" size="md" />
            </button>
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setQuickAddState({
                  open: true,
                  projectId: activeProjectTarget?.projectId,
                  phaseId: activeProjectTarget?.phaseId ?? undefined,
                });
              }}
              aria-label="Thêm công việc mới"
              className="ds-transition-fast flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ds-accent-strong)] text-[var(--ds-accent-foreground)] cursor-pointer active:scale-95"
            >
              <Icon name="add" size="md" />
            </button>
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveProjectTarget(null);
                setMobileTab('projects');
              }}
              aria-label="Dự án"
              aria-current={activeProject || mobileTab === 'projects' ? 'page' : undefined}
              className={`ds-transition-fast flex h-10 w-10 items-center justify-center rounded-[12px] cursor-pointer active:scale-95 ${
                activeProject || mobileTab === 'projects'
                  ? 'bg-[var(--ds-bg-selected)] text-[var(--ds-text-primary)]'
                  : 'text-[var(--ds-text-muted)]'
              }`}
            >
              <Icon name="folder" size="md" />
            </button>
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setActiveProjectTarget(null);
                setMobileTab('profile');
              }}
              aria-label="Hồ sơ & Cài đặt"
              aria-current={!activeProject && mobileTab === 'profile' ? 'page' : undefined}
              className={`ds-transition-fast flex h-10 w-10 items-center justify-center rounded-[12px] cursor-pointer active:scale-95 ${
                !activeProject && mobileTab === 'profile'
                  ? 'bg-[var(--ds-bg-selected)] text-[var(--ds-text-primary)]'
                  : 'text-[var(--ds-text-muted)]'
              }`}
            >
              <Icon name="settings" size="md" />
            </button>
          </div>
        </nav>
      }
    >
      {/* Primary 2-Column Compact Desktop Workspace (preserved in DOM so DailyWorkspace drafts/scroll survive Project navigation) */}
      <main
        className={`grid grid-cols-1 gap-5 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] ${
          activeProject
            ? 'hidden'
            : desktopNav === 'workspace'
              ? mobileTab === 'calendar' || mobileTab === 'profile'
                ? 'hidden lg:grid'
                : ''
              : mobileTab === 'calendar' || mobileTab === 'profile'
                ? 'hidden'
                : 'lg:hidden'
        }`}
      >
        <div
          className={
            mobileTab === 'today'
              ? 'flex min-w-0 flex-col lg:h-full lg:min-h-0'
              : 'hidden min-w-0 flex-col lg:flex lg:h-full lg:min-h-0'
          }
        >
          <DailyWorkspace
            monthKey={monthKey}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            projects={store.projects}
            phases={store.phases}
            projectTasks={store.projectTasks}
            dailyTodos={store.dailyTodos}
            searchQuery=""
            onSearchChange={() => {}}
            userId={store.user.id}
            selectedTaskKey={selectedTaskKey}
            onSelectTask={(item) => setSelectedTaskKey(item.key)}
            onStartFocus={(item) => setFocusTask(item)}
            onPrevMonth={() => setMonthKey((m) => shiftMonth(m, -1))}
            onNextMonth={() => setMonthKey((m) => shiftMonth(m, 1))}
            onSelectDate={(dateKey) => {
              setSelectedDateKey(dateKey);
              setMonthKey(dateKey.slice(0, 7));
            }}
            onOpenQuickAdd={() => setQuickAddState({ open: true })}
            onToggleProjectTask={store.toggleProjectTask}
            onToggleProjectTaskMit={store.toggleProjectTaskMit}
            onRescheduleProjectTask={async (taskId, newDate) => {
              const res = await store.rescheduleProjectTask(taskId, newDate);
              if (res.ok) showToast(`Đã chuyển sang ${newDate}`);
              return res;
            }}
            onDeleteProjectTask={store.deleteProjectTask}
            onToggleDailyTodo={store.toggleDailyTodo}
            onRescheduleDailyTodo={async (todoId, newDateKey) => {
              const res = await store.rescheduleDailyTodo(todoId, newDateKey);
              if (res.ok) showToast(`Đã chuyển sang ${newDateKey}`);
              return res;
            }}
            onRescheduleBatch={async (items) => {
              const res = await store.rescheduleTaskBatch(items);
              if (res.ok && res.updatedCount > 0) {
                showToast(`Đã cập nhật lịch cho ${res.updatedCount} công việc`);
              }
              return res;
            }}
            onDeleteDailyTodo={store.deleteDailyTodo}
          />
        </div>

        <div
          className={
            mobileTab === 'projects'
              ? 'flex min-w-0 flex-col lg:h-full lg:min-h-0'
              : 'hidden min-w-0 flex-col lg:flex lg:h-full lg:min-h-0'
          }
        >
          <ProjectsWorkspace
            todayKey={todayKey}
            layoutMode="rail"
            projects={store.projects}
            phases={store.phases}
            projectTasks={store.projectTasks}
            onAddProject={store.addProject}
            onUpdateProject={store.updateProject}
            onDeleteProject={store.deleteProject}
            onOpenProject={(projectId, phaseId) =>
              setActiveProjectTarget({ projectId, phaseId })
            }
          />
        </div>
      </main>

      {/* Calendar Destination (Desktop nav OR Mobile calendar tab, lazy-loaded) */}
      {!activeProject && (desktopNav === 'calendar' || mobileTab === 'calendar') && (
        <div
          className={`h-full min-h-0 ${
            desktopNav === 'calendar' && mobileTab === 'calendar'
              ? 'block'
              : desktopNav === 'calendar'
                ? 'hidden lg:block'
                : 'block lg:hidden'
          }`}
        >
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-[13px] text-[var(--ds-text-muted)]">
                Đang tải lịch...
              </div>
            }
          >
            <CalendarPlannerView
              monthKey={monthKey}
              selectedDateKey={selectedDateKey}
              todayKey={todayKey}
              projects={store.projects}
              projectTasks={store.projectTasks}
              dailyTodos={store.dailyTodos}
              searchQuery=""
              userId={store.user.id}
              selectedTaskKey={selectedTaskKey}
              onSelectTask={(item) => setSelectedTaskKey(item.key)}
              onStartFocus={(item) => setFocusTask(item)}
              onPrevMonth={() => setMonthKey((m) => shiftMonth(m, -1))}
              onNextMonth={() => setMonthKey((m) => shiftMonth(m, 1))}
              onSelectDate={(dateKey) => {
                setSelectedDateKey(dateKey);
                setMonthKey(dateKey.slice(0, 7));
              }}
              onOpenQuickAdd={() => setQuickAddState({ open: true })}
              onToggleProjectTask={store.toggleProjectTask}
              onToggleProjectTaskMit={store.toggleProjectTaskMit}
              onDeleteProjectTask={store.deleteProjectTask}
              onToggleDailyTodo={store.toggleDailyTodo}
              onDeleteDailyTodo={store.deleteDailyTodo}
            />
          </Suspense>
        </div>
      )}

      {/* Desktop Dedicated Projects Destination (conditionally mounted) */}
      {!activeProject && desktopNav === 'projects' && (
        <div className="hidden h-full min-h-0 lg:block">
          <ProjectsWorkspace
            todayKey={todayKey}
            layoutMode="full"
            projects={store.projects}
            phases={store.phases}
            projectTasks={store.projectTasks}
            onAddProject={store.addProject}
            onUpdateProject={store.updateProject}
            onDeleteProject={store.deleteProject}
            onOpenProject={(projectId, phaseId) =>
              setActiveProjectTarget({ projectId, phaseId })
            }
          />
        </div>
      )}

      {/* Dedicated In-Window Project Management Workspace (lazy-loaded) */}
      {activeProject && (
        <div className="h-full min-h-0 pt-[env(safe-area-inset-top)] lg:pt-0">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-[13px] text-[var(--ds-text-muted)]">
                Đang mở dự án...
              </div>
            }
          >
            <ProjectWorkspace
              project={activeProject}
              initialPhaseId={activeProjectTarget?.phaseId}
              allProjects={store.projects}
              phases={store.phases}
              projectTasks={store.projectTasks}
              dailyTodos={store.dailyTodos}
              todayKey={todayKey}
              selectedTaskKey={selectedTaskKey}
              userId={store.user.id}
              onStartFocus={(item) => setFocusTask(item)}
              onBack={() => setActiveProjectTarget(null)}
              onActivePhaseChange={(phaseId) =>
                setActiveProjectTarget((curr) =>
                  curr && curr.phaseId !== phaseId ? { ...curr, phaseId } : curr
                )
              }
              onSelectTask={(item) => setSelectedTaskKey(item.key)}
              onUpdateProject={store.updateProject}
              onDeleteProject={store.deleteProject}
              onAddPhase={store.addPhase}
              onUpdatePhaseTitle={store.updatePhaseTitle}
              onUpdatePhaseDates={store.updatePhaseDates}
              onDeletePhase={store.deletePhase}
              onOpenQuickAdd={(projectId, phaseId) =>
                setQuickAddState({ open: true, projectId, phaseId })
              }
              onToggleProjectTask={store.toggleProjectTask}
              onToggleProjectTaskMit={store.toggleProjectTaskMit}
              onDeleteProjectTask={store.deleteProjectTask}
              onRescheduleBatch={async (items) => {
                const res = await store.rescheduleTaskBatch(items);
                if (res.ok && res.updatedCount > 0) {
                  showToast(`Đã cập nhật lịch cho ${res.updatedCount} công việc`);
                }
                return res;
              }}
            />
          </Suspense>
        </div>
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} />}

      {/* Pop-up: Contextual Task Detail */}
      <TaskDetailPanel
        open={Boolean(selectedTaskItem)}
        userId={store.user.id}
        item={selectedTaskItem}
        project={selectedTaskProject}
        phase={selectedTaskPhase}
        todayKey={todayKey}
        onClose={() => setSelectedTaskKey(null)}
        onOpenProject={(projectId, phaseId) => {
          setSelectedTaskKey(null);
          setActiveProjectTarget({ projectId, phaseId });
        }}
        onToggleProjectTask={store.toggleProjectTask}
        onRenameProjectTask={store.updateProjectTaskTitle}
        onToggleProjectTaskMit={store.toggleProjectTaskMit}
        onUpdateProjectTaskTime={store.updateProjectTaskTime}
        onRescheduleProjectTask={async (taskId, newDate) => {
          const res = await store.rescheduleProjectTask(taskId, newDate);
          if (res.ok) showToast(`Đã dời task sang ${newDate}`);
          return res;
        }}
        onDeleteProjectTask={store.deleteProjectTask}
        onToggleDailyTodo={store.toggleDailyTodo}
        onRenameDailyTodo={store.updateDailyTodoTitle}
        onUpdateDailyTodoTime={store.updateDailyTodoTime}
        onRescheduleDailyTodo={async (todoId, newDateKey) => {
          const res = await store.rescheduleDailyTodo(todoId, newDateKey);
          if (res.ok) showToast(`Đã dời công việc sang ${newDateKey}`);
          return res;
        }}
        onDeleteDailyTodo={store.deleteDailyTodo}
      />

      {/* Pop-up: Quick Add Task (global ⌘K or mobile FAB) */}
      <QuickAddModal
        open={quickAddState.open}
        defaultDateKey={selectedDateKey}
        initialProjectId={quickAddState.projectId}
        initialPhaseId={quickAddState.phaseId}
        projects={store.projects}
        phases={store.phases}
        onClose={() => setQuickAddState({ open: false })}
        onAddDailyTodo={store.addDailyTodo}
        onAddProjectTask={store.addProjectTask}
      />

      {/* Pop-up: Lock In Focus Timer */}
      <FocusTimerModal
        open={Boolean(focusTask)}
        task={focusTask}
        onClose={() => setFocusTask(null)}
        onCompleteSession={(minutes, markTaskDone) => {
          saveFocusSession(store.user?.id ?? null, {
            dateKey: todayKey,
            minutes,
            taskKey: focusTask?.key,
            taskTitle: focusTask?.title,
          });
          if (markTaskDone && focusTask && focusTask.status !== 'done') {
            if (focusTask.type === 'project_task') {
              store.toggleProjectTask(focusTask.task.id);
            } else {
              store.toggleDailyTodo(focusTask.task.id);
            }
          }
          showToast(
            markTaskDone
              ? `Hoàn thành & lưu ${minutes} phút Lock In!`
              : `Đã lưu ${minutes} phút tập trung!`
          );
        }}
      />

      {/* Profile & Settings Destination (Desktop nav OR Mobile profile tab, lazy-loaded) */}
      {!activeProject && (desktopNav === 'profile' || mobileTab === 'profile') && (
        <div
          className={`h-full min-h-0 ${
            desktopNav === 'profile' && mobileTab === 'profile'
              ? 'block'
              : desktopNav === 'profile'
                ? 'hidden lg:block'
                : 'block lg:hidden'
          }`}
        >
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-[13px] text-[var(--ds-text-muted)]">
                Đang tải hồ sơ...
              </div>
            }
          >
            <ProfileWorkspace
              user={store.user}
              todayKey={todayKey}
              projectTasks={store.projectTasks}
              dailyTodos={store.dailyTodos}
            />
          </Suspense>
        </div>
      )}
    </AppShell>
  );
}

export default App;

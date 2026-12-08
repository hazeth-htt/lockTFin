import { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell, Icon, Toast } from './design-system';
import { formatDateKey, formatMonthKey, shiftMonth } from './lib/dates';
import { toDailyTodoItem, toProjectTaskItem, type DailyTaskItem } from './lib/dailyViewModel';
import { isTauriRuntime, sendDesktopNotification } from './lib/runtime';
import { usePlannerStore } from './hooks/usePlannerStore';
import { HeaderBar } from './components/HeaderBar';
import { AuthGate } from './components/AuthGate';
import { DailyWorkspace } from './components/DailyWorkspace';
import { ProjectsWorkspace } from './components/ProjectsWorkspace';
import { TaskDetailPanel } from './components/TaskDetailPanel';
import { ProjectRoadmapModal } from './components/ProjectRoadmapModal';
import { PhaseRebalanceModal } from './components/PhaseRebalanceModal';
import { QuickAddModal } from './components/QuickAddModal';
import { SettingsModal } from './components/SettingsModal';
import type { RebalanceMode } from './types/planner';

function getCurrentHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function App() {
  const todayKey = formatDateKey(new Date());
  const [monthKey, setMonthKey] = useState(() => formatMonthKey(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileTab, setMobileTab] = useState<'today' | 'projects'>('today');

  const [selectedTaskKey, setSelectedTaskKey] = useState<string | null>(null);
  const [roadmapTarget, setRoadmapTarget] = useState<{
    projectId: string;
    phaseId?: string | null;
  } | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickAddState, setQuickAddState] = useState<{
    open: boolean;
    projectId?: string;
    phaseId?: string;
  }>({ open: false });
  const [rebalanceTarget, setRebalanceTarget] = useState<{
    projectId: string;
    phaseId: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const firedRemindersRef = useRef<Set<string>>(new Set());

  const store = usePlannerStore();

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((curr) => (curr === message ? null : curr)), 3400);
  };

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddState((prev) =>
          prev.open ? { open: false } : { open: true }
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let unlisten: (() => void) | undefined;
    if (isTauriRuntime()) {
      import('@tauri-apps/api/event')
        .then(({ listen }) =>
          listen('open-quick-add', () => {
            setQuickAddState({ open: true });
          })
        )
        .then((fn) => {
          unlisten = fn;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (unlisten) unlisten();
    };
  }, []);

  useEffect(() => {
    const checkDueReminders = () => {
      const now = new Date();
      const nowDateKey = formatDateKey(now);
      const nowHHMM = getCurrentHHMM(now);

      const dueProjectTasks = store.projectTasks.filter(
        (t) =>
          t.status !== 'done' &&
          t.scheduledDate === nowDateKey &&
          t.scheduledTime === nowHHMM
      );

      for (const task of dueProjectTasks) {
        const key = `pt:${task.id}:${nowDateKey}:${nowHHMM}`;
        if (firedRemindersRef.current.has(key)) continue;
        firedRemindersRef.current.add(key);

        showToast(`Đến giờ: ${task.title}`);
        void sendDesktopNotification(
          task.isMit ? 'LOCK TF IN · MIT' : 'LOCK TF IN',
          `${nowHHMM} — ${task.title}`
        );
      }

      const dueDailyTodos = store.dailyTodos.filter(
        (d) =>
          d.status !== 'done' &&
          d.dateKey === nowDateKey &&
          d.scheduledTime === nowHHMM
      );

      for (const todo of dueDailyTodos) {
        const key = `dt:${todo.id}:${nowDateKey}:${nowHHMM}`;
        if (firedRemindersRef.current.has(key)) continue;
        firedRemindersRef.current.add(key);

        showToast(`Đến giờ: ${todo.title}`);
        void sendDesktopNotification('LOCK TF IN', `${nowHHMM} — ${todo.title}`);
      }
    };

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 20_000);
    return () => window.clearInterval(timer);
  }, [store.projectTasks, store.dailyTodos]);

  const handleSelectDateOnCalendar = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setMonthKey(dateKey.slice(0, 7));
    setMobileTab('today');
  };

  const handleConfirmRebalance = async (
    targetPhaseId: string,
    extendDays: number,
    mode: RebalanceMode
  ) => {
    const res = await store.rebalanceProjectPhases(targetPhaseId, extendDays, mode);
    if (!res.ok) {
      showToast(res.error || 'Không thể cân chỉnh giai đoạn');
      return;
    }
    showToast(`Đã cân chỉnh lại thời gian (${res.shiftedCount} giai đoạn cập nhật)`);
  };

  const roadmapProject = roadmapTarget
    ? store.projects.find((p) => p.id === roadmapTarget.projectId) ?? null
    : null;
  const rebalanceProject = rebalanceTarget
    ? store.projects.find((p) => p.id === rebalanceTarget.projectId) ?? null
    : null;
  const rebalancePhase = rebalanceTarget
    ? store.phases.find((ph) => ph.id === rebalanceTarget.phaseId) ?? null
    : null;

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
      <div className="flex h-dvh items-center justify-center bg-[var(--ds-bg-canvas)] text-[13px] text-[var(--ds-text-muted)]">
        Đang kết nối LOCK TF IN...
      </div>
    );
  }

  if (!store.user) {
    return <AuthGate />;
  }

  return (
    <AppShell
      header={
        <HeaderBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          userEmail={store.user.email}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      }
      bottomBar={
        <nav
          aria-label="Điều hướng di động"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)]/95 px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          <button
            type="button"
            onClick={() => setMobileTab('today')}
            className={`flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-medium cursor-pointer ${
              mobileTab === 'today'
                ? 'text-[var(--ds-accent-text)]'
                : 'text-[var(--ds-text-muted)]'
            }`}
          >
            <Icon name="calendar" size="sm" />
            <span>Hôm nay</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickAddState({ open: true })}
            aria-label="Thêm công việc mới"
            className="flex h-11 w-11 -translate-y-2 items-center justify-center rounded-full bg-[var(--ds-accent-strong)] text-white shadow-[var(--ds-shadow-floating)] cursor-pointer"
          >
            <Icon name="add" size="md" />
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('projects')}
            className={`flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-medium cursor-pointer ${
              mobileTab === 'projects'
                ? 'text-[var(--ds-accent-text)]'
                : 'text-[var(--ds-text-muted)]'
            }`}
          >
            <Icon name="folder" size="sm" />
            <span>Dự án</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-medium text-[var(--ds-text-muted)] cursor-pointer"
          >
            <Icon name="settings" size="sm" />
            <span>Tài khoản</span>
          </button>
        </nav>
      }
    >
      {/* Fixed Top-aligned 2-Column Desktop Workspace (detail & add actions open as Pop-ups) */}
      <main className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
        <div className={mobileTab === 'today' ? 'block min-w-0' : 'hidden min-w-0 lg:block'}>
          <DailyWorkspace
            monthKey={monthKey}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            projects={store.projects}
            projectTasks={store.projectTasks}
            dailyTodos={store.dailyTodos}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedTaskKey={selectedTaskKey}
            onSelectTask={(item) => setSelectedTaskKey(item.key)}
            onOpenQuickAdd={() => setQuickAddState({ open: true })}
            onPrevMonth={() => setMonthKey((m) => shiftMonth(m, -1))}
            onNextMonth={() => setMonthKey((m) => shiftMonth(m, 1))}
            onSelectDate={(dateKey) => {
              setSelectedDateKey(dateKey);
              setMonthKey(dateKey.slice(0, 7));
            }}
            onToggleProjectTask={store.toggleProjectTask}
            onToggleProjectTaskMit={store.toggleProjectTaskMit}
            onDeleteProjectTask={store.deleteProjectTask}
            onToggleDailyTodo={store.toggleDailyTodo}
            onDeleteDailyTodo={store.deleteDailyTodo}
          />
        </div>

        <div className={mobileTab === 'projects' ? 'block min-w-0' : 'hidden min-w-0 lg:block'}>
          <ProjectsWorkspace
            todayKey={todayKey}
            projects={store.projects}
            phases={store.phases}
            projectTasks={store.projectTasks}
            onAddProject={store.addProject}
            onUpdateProject={store.updateProject}
            onDeleteProject={store.deleteProject}
            onOpenProjectRoadmap={(projectId, phaseId) =>
              setRoadmapTarget({ projectId, phaseId })
            }
          />
        </div>
      </main>

      {toast && <Toast message={toast} />}

      {/* Pop-up: Project Roadmap */}
      <ProjectRoadmapModal
        open={Boolean(roadmapProject)}
        project={roadmapProject}
        initialPhaseId={roadmapTarget?.phaseId}
        phases={store.phases}
        projectTasks={store.projectTasks}
        todayKey={todayKey}
        onClose={() => setRoadmapTarget(null)}
        onUpdateProject={store.updateProject}
        onDeleteProject={store.deleteProject}
        onAddPhase={store.addPhase}
        onUpdatePhaseTitle={store.updatePhaseTitle}
        onUpdatePhaseDates={store.updatePhaseDates}
        onDeletePhase={store.deletePhase}
        onOpenAddPhaseTask={(projectId, phaseId) =>
          setQuickAddState({ open: true, projectId, phaseId })
        }
        onToggleProjectTask={store.toggleProjectTask}
        onDeleteProjectTask={store.deleteProjectTask}
        onSelectDateOnCalendar={handleSelectDateOnCalendar}
        onOpenRebalance={(projectId, phaseId) =>
          setRebalanceTarget({ projectId, phaseId })
        }
      />

      {/* Pop-up: Contextual Task Detail */}
      <TaskDetailPanel
        open={Boolean(selectedTaskItem)}
        item={selectedTaskItem}
        project={selectedTaskProject}
        phase={selectedTaskPhase}
        todayKey={todayKey}
        onClose={() => setSelectedTaskKey(null)}
        onOpenProjectRoadmap={(projectId, phaseId) => {
          setSelectedTaskKey(null);
          setRoadmapTarget({ projectId, phaseId });
        }}
        onOpenRebalance={(projectId, phaseId) =>
          setRebalanceTarget({ projectId, phaseId })
        }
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
        onRescheduleDailyTodo={(todoId, newDateKey) => {
          void store.rescheduleDailyTodo(todoId, newDateKey);
          showToast(`Đã dời công việc sang ${newDateKey}`);
        }}
        onDeleteDailyTodo={store.deleteDailyTodo}
      />

      {/* Pop-up: Quick Add Task (global ⌘K, Daily list trigger, or Project Roadmap trigger) */}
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

      {/* Pop-up: Phase Rebalance */}
      <PhaseRebalanceModal
        open={Boolean(rebalanceTarget)}
        project={rebalanceProject}
        targetPhase={rebalancePhase}
        allPhases={store.phases}
        allTasks={store.projectTasks}
        todayKey={todayKey}
        onClose={() => setRebalanceTarget(null)}
        onConfirm={handleConfirmRebalance}
      />

      {/* Pop-up: Account & Settings */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={store.user}
        onExportBackup={store.exportBackupJson}
      />
    </AppShell>
  );
}

export default App;

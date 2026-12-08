import { useEffect, useRef, useState } from 'react';
import { CalendarDays, FolderKanban } from 'lucide-react';
import { formatDateKey, formatMonthKey, shiftMonth } from './lib/dates';
import { isTauriRuntime, triggerIphonePush } from './lib/push';
import { usePlannerStore } from './hooks/usePlannerStore';
import { HeaderBar } from './components/HeaderBar';
import { AuthGate } from './components/AuthGate';
import { CalendarTodoPanel } from './components/CalendarTodoPanel';
import { ProjectsPanel } from './components/ProjectsPanel';
import { PhaseRebalanceModal } from './components/PhaseRebalanceModal';
import { QuickAddModal } from './components/QuickAddModal';
import { SettingsModal } from './components/SettingsModal';
import type { MobileTab, ProjectTask, RebalanceMode } from './types/planner';

function getCurrentHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function App() {
  const todayKey = formatDateKey(new Date());
  const [monthKey, setMonthKey] = useState(() => formatMonthKey(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [mobileTab, setMobileTab] = useState<MobileTab>('today');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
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

  // Global Cmd+K / Ctrl+K shortcut & Tauri tray "open-quick-add" listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let unlisten: (() => void) | undefined;
    if (isTauriRuntime()) {
      import('@tauri-apps/api/event')
        .then(({ listen }) =>
          listen('open-quick-add', () => {
            setQuickAddOpen(true);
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

  // Local 20s ticker to notify on scheduledTime for today's open items while Mac app is open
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
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(task.isMit ? 'LOCK TF IN · MIT' : 'LOCK TF IN', {
            body: `${nowHHMM} — ${task.title}`,
          });
        }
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
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification('LOCK TF IN · Việc ngày', {
            body: `${nowHHMM} — ${todo.title}`,
          });
        }
      }
    };

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 20_000);
    return () => window.clearInterval(timer);
  }, [store.projectTasks, store.dailyTodos]);

  const handleJumpToday = () => {
    const now = new Date();
    const nowKey = formatDateKey(now);
    setMonthKey(formatMonthKey(now));
    setSelectedDateKey(nowKey);
    setMobileTab('today');
  };

  const handleSelectDateOnCalendar = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setMonthKey(dateKey.slice(0, 7));
    setMobileTab('today');
  };

  const handleSendPush = async (task: ProjectTask) => {
    try {
      const res = await triggerIphonePush({
        title: task.isMit ? 'LOCK TF IN · MIT' : 'LOCK TF IN · Nhắc việc dự án',
        body: task.scheduledTime ? `${task.scheduledTime} — ${task.title}` : task.title,
        url: '/',
      });
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không gửi được thông báo');
    }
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

  const rebalanceProject = rebalanceTarget
    ? store.projects.find((p) => p.id === rebalanceTarget.projectId) ?? null
    : null;
  const rebalancePhase = rebalanceTarget
    ? store.phases.find((ph) => ph.id === rebalanceTarget.phaseId) ?? null
    : null;

  if (!store.authReady) {
    return (
      <div className="flex h-dvh items-center justify-center bg-zinc-950 text-xs text-zinc-400">
        Đang kết nối LOCK TF IN...
      </div>
    );
  }

  if (!store.user) {
    return <AuthGate />;
  }

  return (
    <div className="flex h-dvh flex-col bg-zinc-950 text-zinc-100">
      <HeaderBar
        syncing={store.loading}
        userEmail={store.user.email}
        pushDeviceCount={store.pushDevices.length}
        onJumpToday={handleJumpToday}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-3 sm:p-4 lg:grid-cols-12">
        <div
          className={`${
            mobileTab === 'today' ? 'flex' : 'hidden'
          } min-h-0 flex-col lg:col-span-7 lg:flex`}
        >
          <CalendarTodoPanel
            monthKey={monthKey}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            projects={store.projects}
            phases={store.phases}
            projectTasks={store.projectTasks}
            dailyTodos={store.dailyTodos}
            onPrevMonth={() => setMonthKey((m) => shiftMonth(m, -1))}
            onNextMonth={() => setMonthKey((m) => shiftMonth(m, 1))}
            onSelectDate={(dateKey) => {
              setSelectedDateKey(dateKey);
              setMonthKey(dateKey.slice(0, 7));
            }}
            onToggleProjectTask={store.toggleProjectTask}
            onToggleProjectTaskMit={store.toggleProjectTaskMit}
            onUpdateProjectTaskTime={store.updateProjectTaskTime}
            onRescheduleTask={async (taskId, newDate) => {
              const res = await store.rescheduleProjectTask(taskId, newDate);
              if (res.ok) showToast(`Đã dời task sang ${newDate}`);
              return res;
            }}
            onRenameProjectTask={store.updateProjectTaskTitle}
            onDeleteProjectTask={store.deleteProjectTask}
            onOpenRebalance={(projectId, phaseId) =>
              setRebalanceTarget({ projectId, phaseId })
            }
            onSendPush={handleSendPush}
            onAddDailyTodo={store.addDailyTodo}
            onToggleDailyTodo={store.toggleDailyTodo}
            onRenameDailyTodo={store.updateDailyTodoTitle}
            onDeleteDailyTodo={store.deleteDailyTodo}
          />
        </div>

        <div
          className={`${
            mobileTab === 'projects' ? 'flex' : 'hidden'
          } min-h-0 flex-col lg:col-span-5 lg:flex`}
        >
          <ProjectsPanel
            todayKey={todayKey}
            projects={store.projects}
            phases={store.phases}
            projectTasks={store.projectTasks}
            onAddProject={store.addProject}
            onUpdateProject={store.updateProject}
            onDeleteProject={store.deleteProject}
            onAddPhase={store.addPhase}
            onUpdatePhaseTitle={store.updatePhaseTitle}
            onUpdatePhaseDates={store.updatePhaseDates}
            onDeletePhase={store.deletePhase}
            onAddProjectTask={store.addProjectTask}
            onToggleProjectTask={store.toggleProjectTask}
            onDeleteProjectTask={store.deleteProjectTask}
            onSelectDateOnCalendar={handleSelectDateOnCalendar}
            onOpenRebalance={(projectId, phaseId) =>
              setRebalanceTarget({ projectId, phaseId })
            }
          />
        </div>
      </main>

      <nav className="grid grid-cols-2 border-t border-zinc-800/80 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('today')}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
            mobileTab === 'today' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <CalendarDays className="h-4 w-4" />
          Lịch & Today
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('projects')}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
            mobileTab === 'projects' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <FolderKanban className="h-4 w-4" />
          Dự án
        </button>
      </nav>

      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-zinc-700 bg-zinc-900/95 px-4 py-2 text-xs font-medium text-zinc-100 shadow-lg lg:bottom-6">
          {toast}
        </div>
      )}

      <QuickAddModal
        open={quickAddOpen}
        defaultDateKey={selectedDateKey}
        projects={store.projects}
        phases={store.phases}
        onClose={() => setQuickAddOpen(false)}
        onAddDailyTodo={store.addDailyTodo}
        onAddProjectTask={store.addProjectTask}
      />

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

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={store.user}
        pushDevices={store.pushDevices}
        onSaveSubscription={store.savePushSubscription}
        onExportBackup={store.exportBackupJson}
      />
    </div>
  );
}

export default App;

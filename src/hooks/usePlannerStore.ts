import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { clampDateKey, rebalancePhases } from '../lib/dates';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  DailyTodo,
  GoalColor,
  Phase,
  Project,
  ProjectStatus,
  ProjectTask,
  PushSubscriptionRecord,
  RebalanceMode,
} from '../types/planner';

export const GOAL_COLOR_CLASSES: Record<
  GoalColor,
  { dot: string; badge: string; bar: string; border: string }
> = {
  amber: {
    dot: 'bg-amber-400',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    bar: 'bg-amber-400',
    border: 'border-amber-500/40',
  },
  emerald: {
    dot: 'bg-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    bar: 'bg-emerald-400',
    border: 'border-emerald-500/40',
  },
  sky: {
    dot: 'bg-sky-400',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    bar: 'bg-sky-400',
    border: 'border-sky-500/40',
  },
  rose: {
    dot: 'bg-rose-400',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    bar: 'bg-rose-400',
    border: 'border-rose-500/40',
  },
  violet: {
    dot: 'bg-violet-400',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    bar: 'bg-violet-400',
    border: 'border-violet-500/40',
  },
};

export function usePlannerStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [loading, setLoading] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>([]);
  const [dailyTodos, setDailyTodos] = useState<DailyTodo[]>([]);
  const [pushDevices, setPushDevices] = useState<PushSubscriptionRecord[]>([]);

  const fetchCloudData = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const [projRes, phaseRes, taskRes, todoRes, psRes] = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: true }),
        supabase.from('phases').select('*').order('sort_order', { ascending: true }),
        supabase.from('project_tasks').select('*').order('scheduled_date', { ascending: true }),
        supabase.from('daily_todos').select('*').order('created_at', { ascending: true }),
        supabase.from('push_subscriptions').select('id, endpoint, device_label, created_at'),
      ]);

      if (projRes.data) {
        setProjects(
          projRes.data.map((r) => ({
            id: String(r.id),
            title: r.title,
            description: r.description ?? '',
            color: (r.color as GoalColor) || 'amber',
            status: (r.status as ProjectStatus) || 'active',
            createdAt: r.created_at,
          }))
        );
      }
      if (phaseRes.data) {
        setPhases(
          phaseRes.data.map((r) => ({
            id: String(r.id),
            projectId: String(r.project_id),
            title: r.title,
            startDate: r.start_date,
            endDate: r.end_date,
            sortOrder: r.sort_order ?? 0,
            slipCount: r.slip_count ?? 0,
            createdAt: r.created_at,
          }))
        );
      }
      if (taskRes.data) {
        setProjectTasks(
          taskRes.data.map((r) => ({
            id: String(r.id),
            projectId: String(r.project_id),
            phaseId: String(r.phase_id),
            title: r.title,
            scheduledDate: r.scheduled_date,
            scheduledTime: r.scheduled_time ?? null,
            isMit: Boolean(r.is_mit),
            status: r.status === 'done' ? 'done' : 'todo',
            slipCount: r.slip_count ?? 0,
            createdAt: r.created_at,
          }))
        );
      }
      if (todoRes.data) {
        setDailyTodos(
          todoRes.data.map((r) => ({
            id: String(r.id),
            dateKey: r.date_key,
            title: r.title,
            scheduledTime: r.scheduled_time ?? null,
            status: r.status === 'done' ? 'done' : 'todo',
            createdAt: r.created_at,
          }))
        );
      }
      if (psRes.data) {
        setPushDevices(
          psRes.data.map((r) => ({
            id: String(r.id),
            endpoint: r.endpoint,
            deviceLabel: r.device_label || 'iPhone PWA',
            createdAt: r.created_at,
          }))
        );
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProjects([]);
        setPhases([]);
        setProjectTasks([]);
        setDailyTodos([]);
        setPushDevices([]);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchCloudData();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel('lock_tf_in_projects_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => {
        fetchCloudData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'phases' }, () => {
        fetchCloudData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_tasks' }, () => {
        fetchCloudData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_todos' }, () => {
        fetchCloudData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchCloudData]);

  // Projects
  const addProject = async (title: string, description: string, color: GoalColor): Promise<Project | null> => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return null;

    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: user.id,
        title: trimmed,
        description: description.trim(),
        color,
        status: 'active',
      })
      .select()
      .single();

    if (error || !data) return null;

    const created: Project = {
      id: String(data.id),
      title: data.title,
      description: data.description ?? '',
      color: data.color as GoalColor,
      status: data.status as ProjectStatus,
      createdAt: data.created_at,
    };
    setProjects((prev) => [...prev, created]);
    return created;
  };

  const updateProject = async (
    projectId: string,
    patch: Partial<Pick<Project, 'title' | 'description' | 'color' | 'status'>>
  ) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const cleanPatch = {
      ...patch,
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
    };
    if (cleanPatch.title !== undefined && !cleanPatch.title) return;

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...cleanPatch } : p))
    );
    await supabase.from('projects').update(cleanPatch).eq('id', Number(projectId));
  };

  const deleteProject = async (projectId: string) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setPhases((prev) => prev.filter((ph) => ph.projectId !== projectId));
    setProjectTasks((prev) => prev.filter((t) => t.projectId !== projectId));
    await supabase.from('projects').delete().eq('id', Number(projectId));
  };

  // Phases
  const addPhase = async (
    projectId: string,
    title: string,
    startDate: string,
    endDate: string
  ): Promise<Phase | null> => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || endDate < startDate || !supabase || !user) return null;

    const sortOrder = phases.filter((p) => p.projectId === projectId).length + 1;
    const { data, error } = await supabase
      .from('phases')
      .insert({
        user_id: user.id,
        project_id: Number(projectId),
        title: trimmed,
        start_date: startDate,
        end_date: endDate,
        sort_order: sortOrder,
        slip_count: 0,
      })
      .select()
      .single();

    if (error || !data) return null;

    const created: Phase = {
      id: String(data.id),
      projectId: String(data.project_id),
      title: data.title,
      startDate: data.start_date,
      endDate: data.end_date,
      sortOrder: data.sort_order,
      slipCount: data.slip_count,
      createdAt: data.created_at,
    };
    setPhases((prev) => [...prev, created]);
    return created;
  };

  const updatePhaseTitle = async (phaseId: string, title: string) => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return;

    setPhases((prev) => prev.map((p) => (p.id === phaseId ? { ...p, title: trimmed } : p)));
    await supabase.from('phases').update({ title: trimmed }).eq('id', Number(phaseId));
  };

  const updatePhaseDates = async (phaseId: string, startDate: string, endDate: string) => {
    const supabase = getSupabaseClient();
    if (endDate < startDate || !supabase || !user) return;

    setPhases((prev) =>
      prev.map((p) => (p.id === phaseId ? { ...p, startDate, endDate } : p))
    );
    const affectedTasks = projectTasks.filter((t) => t.phaseId === phaseId);
    const clampedTasks = affectedTasks
      .map((t) => ({
        ...t,
        scheduledDate: clampDateKey(t.scheduledDate, startDate, endDate),
      }))
      .filter((t, idx) => t.scheduledDate !== affectedTasks[idx].scheduledDate);

    if (clampedTasks.length > 0) {
      const clampedMap = new Map(clampedTasks.map((t) => [t.id, t.scheduledDate]));
      setProjectTasks((prev) =>
        prev.map((t) =>
          clampedMap.has(t.id) ? { ...t, scheduledDate: clampedMap.get(t.id)! } : t
        )
      );
    }

    await supabase
      .from('phases')
      .update({ start_date: startDate, end_date: endDate })
      .eq('id', Number(phaseId));

    await Promise.all(
      clampedTasks.map((t) =>
        supabase
          .from('project_tasks')
          .update({ scheduled_date: t.scheduledDate })
          .eq('id', Number(t.id))
      )
    );
  };

  const rebalanceProjectPhases = async (
    targetPhaseId: string,
    extendDays: number,
    mode: RebalanceMode
  ): Promise<{ ok: boolean; error?: string; shiftedCount: number }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) {
      return { ok: false, error: 'Chưa kết nối máy chủ.', shiftedCount: 0 };
    }

    const result = rebalancePhases(phases, projectTasks, targetPhaseId, extendDays, mode);
    if (!result.ok) {
      return { ok: false, error: result.error, shiftedCount: 0 };
    }

    setPhases(result.phases);
    setProjectTasks(result.tasks);

    const changedPhases = result.phases.filter((p) => result.shiftedPhaseIds.includes(p.id));
    const changedTasks = result.tasks.filter((t) => result.clampedTaskIds.includes(t.id));

    await Promise.all([
      ...changedPhases.map((p) =>
        supabase
          .from('phases')
          .update({
            start_date: p.startDate,
            end_date: p.endDate,
            slip_count: p.slipCount,
          })
          .eq('id', Number(p.id))
      ),
      ...changedTasks.map((t) =>
        supabase
          .from('project_tasks')
          .update({ scheduled_date: t.scheduledDate })
          .eq('id', Number(t.id))
      ),
    ]);

    return { ok: true, shiftedCount: result.shiftedPhaseIds.length };
  };

  const deletePhase = async (phaseId: string) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    setPhases((prev) => prev.filter((p) => p.id !== phaseId));
    setProjectTasks((prev) => prev.filter((t) => t.phaseId !== phaseId));
    await supabase.from('phases').delete().eq('id', Number(phaseId));
  };

  // Project tasks
  const addProjectTask = async (
    projectId: string,
    phaseId: string,
    title: string,
    scheduledDate: string,
    options?: { scheduledTime?: string | null; isMit?: boolean }
  ) => {
    const trimmed = title.trim();
    const phase = phases.find((p) => p.id === phaseId);
    const supabase = getSupabaseClient();
    if (!trimmed || !phase || !supabase || !user) return;

    const validDate = clampDateKey(scheduledDate, phase.startDate, phase.endDate);
    const scheduledTime = options?.scheduledTime ?? null;
    const isMit = options?.isMit ?? false;

    const { data } = await supabase
      .from('project_tasks')
      .insert({
        user_id: user.id,
        project_id: Number(projectId),
        phase_id: Number(phaseId),
        title: trimmed,
        scheduled_date: validDate,
        scheduled_time: scheduledTime,
        is_mit: isMit,
        status: 'todo',
        slip_count: 0,
      })
      .select()
      .single();

    if (data) {
      setProjectTasks((prev) => [
        ...prev,
        {
          id: String(data.id),
          projectId: String(data.project_id),
          phaseId: String(data.phase_id),
          title: data.title,
          scheduledDate: data.scheduled_date,
          scheduledTime: data.scheduled_time ?? null,
          isMit: Boolean(data.is_mit),
          status: data.status === 'done' ? 'done' : 'todo',
          slipCount: data.slip_count ?? 0,
          createdAt: data.created_at,
        },
      ]);
    }
  };

  const toggleProjectTask = async (taskId: string) => {
    const target = projectTasks.find((t) => t.id === taskId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return;

    const nextStatus = target.status === 'done' ? 'todo' : 'done';
    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t))
    );
    await supabase.from('project_tasks').update({ status: nextStatus }).eq('id', Number(taskId));
  };

  const toggleProjectTaskMit = async (taskId: string) => {
    const target = projectTasks.find((t) => t.id === taskId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return;

    const nextMit = !target.isMit;
    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, isMit: nextMit } : t))
    );
    await supabase.from('project_tasks').update({ is_mit: nextMit }).eq('id', Number(taskId));
  };

  const rescheduleProjectTask = async (
    taskId: string,
    newDate: string
  ): Promise<{ ok: boolean; reason?: 'outside_phase' }> => {
    const target = projectTasks.find((t) => t.id === taskId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return { ok: false };

    const phase = phases.find((p) => p.id === target.phaseId);
    if (!phase) return { ok: false };

    if (newDate < phase.startDate || newDate > phase.endDate) {
      return { ok: false, reason: 'outside_phase' };
    }

    const nextSlip = target.slipCount + (newDate > target.scheduledDate ? 1 : 0);
    setProjectTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, scheduledDate: newDate, slipCount: nextSlip } : t
      )
    );

    await supabase
      .from('project_tasks')
      .update({ scheduled_date: newDate, slip_count: nextSlip, last_reminded_at: null })
      .eq('id', Number(taskId));

    return { ok: true };
  };

  const updateProjectTaskTitle = async (taskId: string, title: string) => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return;

    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, title: trimmed } : t))
    );
    await supabase.from('project_tasks').update({ title: trimmed }).eq('id', Number(taskId));
  };

  const updateProjectTaskTime = async (taskId: string, scheduledTime: string | null) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, scheduledTime } : t))
    );
    await supabase
      .from('project_tasks')
      .update({ scheduled_time: scheduledTime, last_reminded_at: null })
      .eq('id', Number(taskId));
  };

  const deleteProjectTask = async (taskId: string) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    setProjectTasks((prev) => prev.filter((t) => t.id !== taskId));
    await supabase.from('project_tasks').delete().eq('id', Number(taskId));
  };

  // Daily-only todos
  const addDailyTodo = async (
    dateKey: string,
    title: string,
    scheduledTime: string | null = null
  ) => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return;

    const { data } = await supabase
      .from('daily_todos')
      .insert({
        user_id: user.id,
        date_key: dateKey,
        title: trimmed,
        scheduled_time: scheduledTime,
        status: 'todo',
      })
      .select()
      .single();

    if (data) {
      setDailyTodos((prev) => [
        ...prev,
        {
          id: String(data.id),
          dateKey: data.date_key,
          title: data.title,
          scheduledTime: data.scheduled_time ?? null,
          status: data.status === 'done' ? 'done' : 'todo',
          createdAt: data.created_at,
        },
      ]);
    }
  };

  const toggleDailyTodo = async (todoId: string) => {
    const target = dailyTodos.find((d) => d.id === todoId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return;

    const nextStatus = target.status === 'done' ? 'todo' : 'done';
    setDailyTodos((prev) =>
      prev.map((d) => (d.id === todoId ? { ...d, status: nextStatus } : d))
    );
    await supabase.from('daily_todos').update({ status: nextStatus }).eq('id', Number(todoId));
  };

  const updateDailyTodoTitle = async (todoId: string, title: string) => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return;

    setDailyTodos((prev) =>
      prev.map((d) => (d.id === todoId ? { ...d, title: trimmed } : d))
    );
    await supabase.from('daily_todos').update({ title: trimmed }).eq('id', Number(todoId));
  };

  const deleteDailyTodo = async (todoId: string) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    setDailyTodos((prev) => prev.filter((d) => d.id !== todoId));
    await supabase.from('daily_todos').delete().eq('id', Number(todoId));
  };

  const savePushSubscription = async (sub: {
    endpoint: string;
    p256dh: string;
    auth: string;
    deviceLabel: string;
  }) => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) {
      throw new Error('Cần đăng nhập để lưu thiết bị nhận thông báo');
    }
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: user.id,
        endpoint: sub.endpoint,
        p256dh: sub.p256dh,
        auth: sub.auth,
        device_label: sub.deviceLabel,
      },
      { onConflict: 'user_id,endpoint' }
    );
    if (error) throw new Error(error.message);
    await fetchCloudData();
  };

  const exportBackupJson = (): string => {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        projects,
        phases,
        projectTasks,
        dailyTodos,
      },
      null,
      2
    );
  };

  return {
    user,
    authReady,
    loading,
    projects,
    phases,
    projectTasks,
    dailyTodos,
    pushDevices,
    addProject,
    updateProject,
    deleteProject,
    addPhase,
    updatePhaseTitle,
    updatePhaseDates,
    rebalanceProjectPhases,
    deletePhase,
    addProjectTask,
    toggleProjectTask,
    toggleProjectTaskMit,
    rescheduleProjectTask,
    updateProjectTaskTitle,
    updateProjectTaskTime,
    deleteProjectTask,
    addDailyTodo,
    toggleDailyTodo,
    updateDailyTodoTitle,
    deleteDailyTodo,
    exportBackupJson,
    savePushSubscription,
    refresh: fetchCloudData,
  };
}

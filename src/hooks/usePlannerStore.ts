import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { rebalancePhases } from '../lib/dates';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  DailyTodo,
  GoalColor,
  Phase,
  Project,
  ProjectStatus,
  ProjectTask,
  RebalanceMode,
} from '../types/planner';

export function usePlannerStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>([]);
  const [dailyTodos, setDailyTodos] = useState<DailyTodo[]>([]);

  const userId = user?.id ?? null;
  const fetchSeqRef = useRef(0);

  const fetchCloudData = useCallback(
    async (options?: { background?: boolean }) => {
      const supabase = getSupabaseClient();
      if (!supabase || !userId) return;
      const reqSeq = ++fetchSeqRef.current;
      if (!options?.background) {
        setLoading(true);
      }
      try {
        const [projRes, phaseRes, taskRes, todoRes] = await Promise.all([
          supabase.from('projects').select('*').order('created_at', { ascending: true }),
          supabase.from('phases').select('*').order('sort_order', { ascending: true }),
          supabase.from('project_tasks').select('*').order('scheduled_date', { ascending: true }),
          supabase.from('daily_todos').select('*').order('created_at', { ascending: true }),
        ]);

        // Discard stale responses if a newer fetch has already started
        if (reqSeq !== fetchSeqRef.current) return;

        const firstError = projRes.error || phaseRes.error || taskRes.error || todoRes.error;
        if (firstError) {
          setSyncError(firstError.message || 'Không thể đồng bộ dữ liệu từ máy chủ.');
          return;
        }
        setSyncError(null);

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
      } catch (err) {
        if (reqSeq === fetchSeqRef.current) {
          setSyncError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
        }
      } finally {
        if (reqSeq === fetchSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [userId]
  );

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          setSyncError(error.message);
        }
        setUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => {
        setAuthReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
      if (!nextUser) {
        setProjects([]);
        setPhases([]);
        setProjectTasks([]);
        setDailyTodos([]);
        setSyncError(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    void fetchCloudData();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    let debounceTimer: number | undefined;
    const scheduleBackgroundSync = () => {
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        debounceTimer = undefined;
        void fetchCloudData({ background: true });
      }, 300);
    };

    const userFilter = `user_id=eq.${userId}`;
    const channel = supabase
      .channel(`lock_tf_in_sync_${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects', filter: userFilter },
        scheduleBackgroundSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'phases', filter: userFilter },
        scheduleBackgroundSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'project_tasks', filter: userFilter },
        scheduleBackgroundSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_todos', filter: userFilter },
        scheduleBackgroundSync
      )
      .subscribe();

    return () => {
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [userId, fetchCloudData]);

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
  ): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const cleanPatch = {
      ...patch,
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
    };
    if (cleanPatch.title !== undefined && !cleanPatch.title) {
      return { ok: false, error: 'Tên dự án không được để trống.' };
    }

    const prevTarget = projects.find((p) => p.id === projectId);
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...cleanPatch } : p))
    );
    const { error } = await supabase
      .from('projects')
      .update(cleanPatch)
      .eq('id', Number(projectId));
    if (error) {
      if (prevTarget) {
        setProjects((prev) => prev.map((p) => (p.id === projectId ? prevTarget : p)));
      }
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const deleteProject = async (projectId: string): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const prevProjects = projects;
    const prevPhases = phases;
    const prevTasks = projectTasks;

    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setPhases((prev) => prev.filter((ph) => ph.projectId !== projectId));
    setProjectTasks((prev) => prev.filter((t) => t.projectId !== projectId));

    const { error } = await supabase.from('projects').delete().eq('id', Number(projectId));
    if (error) {
      setProjects(prevProjects);
      setPhases(prevPhases);
      setProjectTasks(prevTasks);
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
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

  const updatePhaseTitle = async (
    phaseId: string,
    title: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return { ok: false, error: 'Tên giai đoạn không hợp lệ.' };

    const prevTarget = phases.find((p) => p.id === phaseId);
    setPhases((prev) => prev.map((p) => (p.id === phaseId ? { ...p, title: trimmed } : p)));
    const { error } = await supabase
      .from('phases')
      .update({ title: trimmed })
      .eq('id', Number(phaseId));
    if (error) {
      if (prevTarget) {
        setPhases((prev) => prev.map((p) => (p.id === phaseId ? prevTarget : p)));
      }
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const updatePhaseDates = async (
    phaseId: string,
    startDate: string,
    endDate: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (endDate < startDate) {
      return { ok: false, error: 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.' };
    }
    if (!supabase || !user) {
      return { ok: false, error: 'Chưa kết nối tài khoản.' };
    }

    const prevPhase = phases.find((p) => p.id === phaseId);
    setPhases((prev) =>
      prev.map((p) => (p.id === phaseId ? { ...p, startDate, endDate } : p))
    );

    const { error } = await supabase
      .from('phases')
      .update({ start_date: startDate, end_date: endDate })
      .eq('id', Number(phaseId));

    if (error) {
      if (prevPhase) {
        setPhases((prev) => prev.map((p) => (p.id === phaseId ? prevPhase : p)));
      }
      return { ok: false, error: error.message };
    }

    return { ok: true };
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

    const prevPhases = phases;
    const prevTasks = projectTasks;
    setPhases(result.phases);
    setProjectTasks(result.tasks);

    const changedPhases = result.phases.filter((p) => result.shiftedPhaseIds.includes(p.id));
    const changedTasks = result.tasks.filter((t) => result.clampedTaskIds.includes(t.id));

    const results = await Promise.all([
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

    const failed = results.find((r) => Boolean(r.error));
    if (failed?.error) {
      // Some updates may have been saved, so roll back locally and resync from the server
      setPhases(prevPhases);
      setProjectTasks(prevTasks);
      setSyncError(failed.error.message);
      void fetchCloudData({ background: true });
      return { ok: false, error: failed.error.message, shiftedCount: 0 };
    }

    return { ok: true, shiftedCount: result.shiftedPhaseIds.length };
  };

  const deletePhase = async (phaseId: string): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const prevPhases = phases;
    const prevTasks = projectTasks;
    setPhases((prev) => prev.filter((p) => p.id !== phaseId));
    setProjectTasks((prev) => prev.filter((t) => t.phaseId !== phaseId));
    const { error } = await supabase.from('phases').delete().eq('id', Number(phaseId));
    if (error) {
      setPhases(prevPhases);
      setProjectTasks(prevTasks);
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  // Project tasks
  const addProjectTask = async (
    projectId: string,
    phaseId: string,
    title: string,
    scheduledDate: string,
    options?: { scheduledTime?: string | null; isMit?: boolean }
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = title.trim();
    const phase = phases.find((p) => p.id === phaseId);
    const supabase = getSupabaseClient();
    if (!trimmed) return { ok: false, error: 'Nội dung công việc trống.' };
    if (!phase) return { ok: false, error: 'Không tìm thấy giai đoạn hợp lệ.' };
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const scheduledTime = options?.scheduledTime ?? null;
    const isMit = options?.isMit ?? false;

    const { data, error } = await supabase
      .from('project_tasks')
      .insert({
        user_id: user.id,
        project_id: Number(projectId),
        phase_id: Number(phaseId),
        title: trimmed,
        scheduled_date: scheduledDate,
        scheduled_time: scheduledTime,
        is_mit: isMit,
        status: 'todo',
        slip_count: 0,
      })
      .select()
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Không thể lưu công việc.' };
    }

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
    return { ok: true };
  };

  const toggleProjectTask = async (taskId: string): Promise<{ ok: boolean; error?: string }> => {
    const target = projectTasks.find((t) => t.id === taskId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return { ok: false, error: 'Không tìm thấy công việc.' };

    const nextStatus = target.status === 'done' ? 'todo' : 'done';
    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t))
    );
    const { error } = await supabase
      .from('project_tasks')
      .update({ status: nextStatus })
      .eq('id', Number(taskId));
    if (error) {
      setProjectTasks((prev) => prev.map((t) => (t.id === taskId ? target : t)));
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const toggleProjectTaskMit = async (taskId: string): Promise<{ ok: boolean; error?: string }> => {
    const target = projectTasks.find((t) => t.id === taskId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return { ok: false, error: 'Không tìm thấy công việc.' };

    const nextMit = !target.isMit;
    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, isMit: nextMit } : t))
    );
    const { error } = await supabase
      .from('project_tasks')
      .update({ is_mit: nextMit })
      .eq('id', Number(taskId));
    if (error) {
      setProjectTasks((prev) => prev.map((t) => (t.id === taskId ? target : t)));
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const rescheduleProjectTask = async (
    taskId: string,
    newDate: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = projectTasks.find((t) => t.id === taskId);
    const supabase = getSupabaseClient();
    if (!target || !newDate) return { ok: false, error: 'Không tìm thấy công việc.' };
    if (target.status === 'done') {
      return { ok: false, error: 'Không đổi ngày của công việc đã hoàn thành.' };
    }
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const nextSlip = target.slipCount + (newDate > target.scheduledDate ? 1 : 0);
    setProjectTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, scheduledDate: newDate, slipCount: nextSlip } : t
      )
    );

    const { error } = await supabase
      .from('project_tasks')
      .update({ scheduled_date: newDate, slip_count: nextSlip, last_reminded_at: null })
      .eq('id', Number(taskId));

    if (error) {
      setProjectTasks((prev) => prev.map((t) => (t.id === taskId ? target : t)));
      return { ok: false, error: error.message };
    }

    return { ok: true };
  };

  const updateProjectTaskTitle = async (
    taskId: string,
    title: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return { ok: false, error: 'Tên công việc không hợp lệ.' };

    const prevTarget = projectTasks.find((t) => t.id === taskId);
    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, title: trimmed } : t))
    );
    const { error } = await supabase
      .from('project_tasks')
      .update({ title: trimmed })
      .eq('id', Number(taskId));
    if (error) {
      if (prevTarget) {
        setProjectTasks((prev) => prev.map((t) => (t.id === taskId ? prevTarget : t)));
      }
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const updateProjectTaskTime = async (
    taskId: string,
    scheduledTime: string | null
  ): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const prevTarget = projectTasks.find((t) => t.id === taskId);
    setProjectTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, scheduledTime } : t))
    );
    const { error } = await supabase
      .from('project_tasks')
      .update({ scheduled_time: scheduledTime, last_reminded_at: null })
      .eq('id', Number(taskId));
    if (error) {
      if (prevTarget) {
        setProjectTasks((prev) => prev.map((t) => (t.id === taskId ? prevTarget : t)));
      }
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const deleteProjectTask = async (taskId: string): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const prevTasks = projectTasks;
    setProjectTasks((prev) => prev.filter((t) => t.id !== taskId));
    const { error } = await supabase.from('project_tasks').delete().eq('id', Number(taskId));
    if (error) {
      setProjectTasks(prevTasks);
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  // Daily-only todos
  const addDailyTodo = async (
    dateKey: string,
    title: string,
    scheduledTime: string | null = null
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed) return { ok: false, error: 'Nội dung công việc trống.' };
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const { data, error } = await supabase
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

    if (error || !data) {
      return { ok: false, error: error?.message || 'Không thể lưu công việc.' };
    }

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
    return { ok: true };
  };

  const toggleDailyTodo = async (todoId: string): Promise<{ ok: boolean; error?: string }> => {
    const target = dailyTodos.find((d) => d.id === todoId);
    const supabase = getSupabaseClient();
    if (!target || !supabase || !user) return { ok: false, error: 'Không tìm thấy công việc.' };

    const nextStatus = target.status === 'done' ? 'todo' : 'done';
    setDailyTodos((prev) =>
      prev.map((d) => (d.id === todoId ? { ...d, status: nextStatus } : d))
    );
    const { error } = await supabase
      .from('daily_todos')
      .update({ status: nextStatus })
      .eq('id', Number(todoId));
    if (error) {
      setDailyTodos((prev) => prev.map((d) => (d.id === todoId ? target : d)));
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const updateDailyTodoTitle = async (
    todoId: string,
    title: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = title.trim();
    const supabase = getSupabaseClient();
    if (!trimmed || !supabase || !user) return { ok: false, error: 'Tên công việc không hợp lệ.' };

    const prevTarget = dailyTodos.find((d) => d.id === todoId);
    setDailyTodos((prev) =>
      prev.map((d) => (d.id === todoId ? { ...d, title: trimmed } : d))
    );
    const { error } = await supabase
      .from('daily_todos')
      .update({ title: trimmed })
      .eq('id', Number(todoId));
    if (error) {
      if (prevTarget) {
        setDailyTodos((prev) => prev.map((d) => (d.id === todoId ? prevTarget : d)));
      }
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const rescheduleDailyTodo = async (
    todoId: string,
    newDateKey: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = dailyTodos.find((d) => d.id === todoId);
    const supabase = getSupabaseClient();
    if (!target || !newDateKey) return { ok: false, error: 'Không tìm thấy công việc.' };
    if (target.status === 'done') {
      return { ok: false, error: 'Không đổi ngày của công việc đã hoàn thành.' };
    }
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    setDailyTodos((prev) =>
      prev.map((d) => (d.id === todoId ? { ...d, dateKey: newDateKey } : d))
    );
    const { error } = await supabase
      .from('daily_todos')
      .update({ date_key: newDateKey, last_reminded_at: null })
      .eq('id', Number(todoId));
    if (error) {
      setDailyTodos((prev) => prev.map((d) => (d.id === todoId ? target : d)));
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const updateDailyTodoTime = async (
    todoId: string,
    scheduledTime: string | null
  ): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const prevTarget = dailyTodos.find((d) => d.id === todoId);
    setDailyTodos((prev) =>
      prev.map((d) => (d.id === todoId ? { ...d, scheduledTime } : d))
    );
    const { error } = await supabase
      .from('daily_todos')
      .update({ scheduled_time: scheduledTime, last_reminded_at: null })
      .eq('id', Number(todoId));
    if (error) {
      if (prevTarget) {
        setDailyTodos((prev) => prev.map((d) => (d.id === todoId ? prevTarget : d)));
      }
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  const deleteDailyTodo = async (todoId: string): Promise<{ ok: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return { ok: false, error: 'Chưa kết nối tài khoản.' };

    const prevTodos = dailyTodos;
    setDailyTodos((prev) => prev.filter((d) => d.id !== todoId));
    const { error } = await supabase.from('daily_todos').delete().eq('id', Number(todoId));
    if (error) {
      setDailyTodos(prevTodos);
      setSyncError(error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  /**
   * Batch rescheduling guarded against stale/completed items and partial save failures.
   */
  const rescheduleTaskBatch = async (
    items: Array<{ type: 'project_task' | 'daily_todo'; id: string; newDate: string }>
  ): Promise<{ ok: boolean; updatedCount: number; skippedCount: number; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) {
      return { ok: false, updatedCount: 0, skippedCount: items.length, error: 'Chưa kết nối tài khoản.' };
    }

    const ptSnapshot = projectTasks;
    const dtSnapshot = dailyTodos;

    const ptUpdates: Array<{ prev: ProjectTask; nextDate: string; nextSlip: number }> = [];
    const dtUpdates: Array<{ prev: DailyTodo; nextDate: string }> = [];
    let skippedCount = 0;

    for (const entry of items) {
      if (!entry.newDate) {
        skippedCount += 1;
        continue;
      }
      if (entry.type === 'project_task') {
        const current = ptSnapshot.find((t) => t.id === entry.id);
        if (!current || current.status === 'done') {
          skippedCount += 1;
          continue;
        }
        const nextSlip = current.slipCount + (entry.newDate > current.scheduledDate ? 1 : 0);
        ptUpdates.push({ prev: current, nextDate: entry.newDate, nextSlip });
      } else {
        const current = dtSnapshot.find((d) => d.id === entry.id);
        if (!current || current.status === 'done') {
          skippedCount += 1;
          continue;
        }
        dtUpdates.push({ prev: current, nextDate: entry.newDate });
      }
    }

    if (ptUpdates.length === 0 && dtUpdates.length === 0) {
      return { ok: true, updatedCount: 0, skippedCount };
    }

    // Optimistic local state update
    if (ptUpdates.length > 0) {
      const ptMap = new Map(ptUpdates.map((u) => [u.prev.id, u]));
      setProjectTasks((prev) =>
        prev.map((t) => {
          const u = ptMap.get(t.id);
          return u ? { ...t, scheduledDate: u.nextDate, slipCount: u.nextSlip } : t;
        })
      );
    }
    if (dtUpdates.length > 0) {
      const dtMap = new Map(dtUpdates.map((u) => [u.prev.id, u]));
      setDailyTodos((prev) =>
        prev.map((d) => {
          const u = dtMap.get(d.id);
          return u ? { ...d, dateKey: u.nextDate } : d;
        })
      );
    }

    const results = await Promise.all([
      ...ptUpdates.map((u) =>
        supabase
          .from('project_tasks')
          .update({
            scheduled_date: u.nextDate,
            slip_count: u.nextSlip,
            last_reminded_at: null,
          })
          .eq('id', Number(u.prev.id))
      ),
      ...dtUpdates.map((u) =>
        supabase
          .from('daily_todos')
          .update({ date_key: u.nextDate, last_reminded_at: null })
          .eq('id', Number(u.prev.id))
      ),
    ]);

    const failed = results.find((r) => Boolean(r.error));
    if (failed) {
      // Refresh authoritative state from cloud on partial failure
      await fetchCloudData();
      return {
        ok: false,
        updatedCount: 0,
        skippedCount,
        error: failed.error?.message || 'Một số công việc không thể cập nhật.',
      };
    }

    return {
      ok: true,
      updatedCount: ptUpdates.length + dtUpdates.length,
      skippedCount,
    };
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

  const clearSyncError = useCallback(() => setSyncError(null), []);
  const clearPasswordRecovery = useCallback(() => setIsPasswordRecovery(false), []);

  return {
    user,
    authReady,
    isPasswordRecovery,
    clearPasswordRecovery,
    loading,
    syncError,
    clearSyncError,
    projects,
    phases,
    projectTasks,
    dailyTodos,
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
    rescheduleDailyTodo,
    updateDailyTodoTime,
    deleteDailyTodo,
    rescheduleTaskBatch,
    exportBackupJson,
    refresh: fetchCloudData,
  };
}

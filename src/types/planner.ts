export type GoalColor = 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';

export type ProjectStatus = 'active' | 'completed' | 'archived';

export type TaskStatus = 'todo' | 'done';

export type RebalanceMode = 'ripple' | 'absorb';

export type MobileTab = 'today' | 'projects';

export interface Project {
  id: string;
  title: string;
  description: string;
  color: GoalColor;
  status: ProjectStatus;
  createdAt: string;
}

export interface Phase {
  id: string;
  projectId: string;
  title: string;
  startDate: string; // 'YYYY-MM-DD'
  endDate: string; // 'YYYY-MM-DD'
  sortOrder: number;
  slipCount: number;
  createdAt: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  phaseId: string;
  title: string;
  scheduledDate: string; // 'YYYY-MM-DD', constrained within [phase.startDate, phase.endDate]
  scheduledTime: string | null; // 'HH:mm'
  isMit: boolean;
  status: TaskStatus;
  slipCount: number;
  createdAt: string;
}

export interface DailyTodo {
  id: string;
  dateKey: string; // 'YYYY-MM-DD' — lives strictly on this date
  title: string;
  scheduledTime: string | null;
  status: TaskStatus;
  createdAt: string;
}

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  deviceLabel: string;
  createdAt: string;
}

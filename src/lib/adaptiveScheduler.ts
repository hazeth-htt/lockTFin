import { formatShortDate, getPhaseWorkloadDensity, shiftDay } from './dates';
import type { DailyTodo, Phase, Project, ProjectTask } from '../types/planner';

export interface AdaptiveProposalItem {
  key: string;
  type: 'project_task' | 'daily_todo';
  id: string;
  title: string;
  previousDate: string;
  proposedDate: string | null;
  feasible: boolean;
  reason: string;
  isMit: boolean;
  projectId?: string;
  phaseId?: string;
}

export interface AdaptiveScheduleSummary {
  proposals: AdaptiveProposalItem[];
  summarySentence: string;
  unfeasibleCount: number;
}

export interface GenerateAdaptiveScheduleInput {
  projects: Project[];
  phases: Phase[];
  projectTasks: ProjectTask[];
  dailyTodos: DailyTodo[];
  todayKey: string;
  targetProjectId?: string;
  targetPhaseId?: string;
  horizonDays?: number;
  dailySoftCap?: number;
}

function summarizeDistribution(
  proposals: AdaptiveProposalItem[],
  todayKey: string
): string {
  const feasible = proposals.filter((p) => p.feasible && p.proposedDate);
  if (feasible.length === 0) {
    return 'Các ngày sắp tới đang kín lịch, bạn có thể chọn ngày thủ công.';
  }

  const tomorrowKey = shiftDay(todayKey, 1);
  let todayCount = 0;
  let tomorrowCount = 0;
  let laterCount = 0;

  for (const p of feasible) {
    if (p.proposedDate === todayKey) todayCount += 1;
    else if (p.proposedDate === tomorrowKey) tomorrowCount += 1;
    else laterCount += 1;
  }

  const parts: string[] = [];
  if (todayCount > 0) parts.push(`${todayCount} việc hôm nay`);
  if (tomorrowCount > 0) parts.push(`${tomorrowCount} việc ngày mai`);
  if (laterCount > 0) parts.push(`${laterCount} việc vào các ngày nhẹ hơn`);

  return `Hệ thống đề xuất thực hiện ${parts.join(', ')}.`;
}

export function generateAdaptiveSchedule({
  projects,
  phases,
  projectTasks,
  dailyTodos,
  todayKey,
  targetProjectId,
  targetPhaseId,
  horizonDays = 14,
  dailySoftCap = 4,
}: GenerateAdaptiveScheduleInput): AdaptiveScheduleSummary {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const phaseMap = new Map(phases.map((ph) => [ph.id, ph]));

  // Compute project completion horizons (latest phase endDate per project)
  const projectHorizonMap = new Map<string, string>();
  for (const ph of phases) {
    const curr = projectHorizonMap.get(ph.projectId);
    if (!curr || ph.endDate > curr) {
      projectHorizonMap.set(ph.projectId, ph.endDate);
    }
  }

  // Baseline load per date from already-scheduled active tasks across ALL projects + DailyTodos
  const loadMap = new Map<string, number>();
  const addLoad = (dateKey: string) => {
    if (dateKey < todayKey) return;
    loadMap.set(dateKey, (loadMap.get(dateKey) ?? 0) + 1);
  };

  for (const t of projectTasks) {
    if (t.status === 'done') continue;
    const proj = projectMap.get(t.projectId);
    if (proj && proj.status !== 'active') continue;
    addLoad(t.scheduledDate);
  }
  for (const d of dailyTodos) {
    if (d.status === 'done') continue;
    addLoad(d.dateKey);
  }

  type BacklogEntry = {
    key: string;
    type: 'project_task' | 'daily_todo';
    id: string;
    title: string;
    previousDate: string;
    isMit: boolean;
    phaseOrder: number;
    projectHorizon: string;
    createdAt: string;
    projectId?: string;
    phaseId?: string;
    phaseEndDate?: string;
  };

  const backlog: BacklogEntry[] = [];

  for (const t of projectTasks) {
    if (t.status === 'done' || t.scheduledDate >= todayKey) continue;
    const proj = projectMap.get(t.projectId);
    if (proj && proj.status !== 'active') continue;
    if (targetProjectId && t.projectId !== targetProjectId) continue;
    if (targetPhaseId && t.phaseId !== targetPhaseId) continue;

    const ph = phaseMap.get(t.phaseId);
    backlog.push({
      key: `pt:${t.id}`,
      type: 'project_task',
      id: t.id,
      title: t.title,
      previousDate: t.scheduledDate,
      isMit: t.isMit,
      phaseOrder: ph?.sortOrder ?? 999,
      projectHorizon: projectHorizonMap.get(t.projectId) ?? '9999-12-31',
      createdAt: t.createdAt,
      projectId: t.projectId,
      phaseId: t.phaseId,
      phaseEndDate: ph?.endDate,
    });
  }

  if (!targetProjectId && !targetPhaseId) {
    for (const d of dailyTodos) {
      if (d.status === 'done' || d.dateKey >= todayKey) continue;
      backlog.push({
        key: `dt:${d.id}`,
        type: 'daily_todo',
        id: d.id,
        title: d.title,
        previousDate: d.dateKey,
        isMit: false,
        phaseOrder: 1000,
        projectHorizon: '9999-12-31',
        createdAt: d.createdAt,
      });
    }
  }

  backlog.sort((a, b) => {
    if (a.isMit !== b.isMit) return a.isMit ? -1 : 1;
    if (a.phaseOrder !== b.phaseOrder) return a.phaseOrder - b.phaseOrder;
    if (a.projectHorizon !== b.projectHorizon) return a.projectHorizon.localeCompare(b.projectHorizon);
    if (a.previousDate !== b.previousDate) return a.previousDate.localeCompare(b.previousDate);
    return a.createdAt.localeCompare(b.createdAt);
  });

  const candidateDates = Array.from({ length: horizonDays }, (_, i) => shiftDay(todayKey, i));
  const tomorrowKey = shiftDay(todayKey, 1);

  const proposals: AdaptiveProposalItem[] = backlog.map((item) => {
    const maxAcceptableLoad = item.isMit ? dailySoftCap + 1 : dailySoftCap;
    const searchWindow = item.isMit ? candidateDates.slice(0, 4) : candidateDates;

    // Find candidate day under cap: MIT tasks prefer earliest low-load day (<= 1), others pick minimum load
    let bestDate: string | null = null;
    let bestLoad = Number.POSITIVE_INFINITY;

    if (item.isMit) {
      for (const dateKey of searchWindow) {
        const currLoad = loadMap.get(dateKey) ?? 0;
        if (currLoad < maxAcceptableLoad && currLoad <= 1) {
          bestDate = dateKey;
          bestLoad = currLoad;
          break;
        }
      }
    }

    if (!bestDate) {
      for (const dateKey of searchWindow) {
        const currLoad = loadMap.get(dateKey) ?? 0;
        if (currLoad < maxAcceptableLoad && currLoad < bestLoad) {
          bestLoad = currLoad;
          bestDate = dateKey;
          if (currLoad === 0) break;
        }
      }
    }

    // Fallback: if MIT didn't find slot in 4 days, check full horizon up to softCap + 2
    if (!bestDate && item.isMit) {
      for (const dateKey of candidateDates) {
        const currLoad = loadMap.get(dateKey) ?? 0;
        if (currLoad < dailySoftCap + 2 && currLoad < bestLoad) {
          bestLoad = currLoad;
          bestDate = dateKey;
        }
      }
    }

    if (!bestDate) {
      return {
        key: item.key,
        type: item.type,
        id: item.id,
        title: item.title,
        previousDate: item.previousDate,
        proposedDate: null,
        feasible: false,
        reason: 'Các ngày tới đều đã nhiều việc, hãy chọn ngày thủ công.',
        isMit: item.isMit,
        projectId: item.projectId,
        phaseId: item.phaseId,
      };
    }

    loadMap.set(bestDate, (loadMap.get(bestDate) ?? 0) + 1);

    const isPastPhase = Boolean(item.phaseEndDate && bestDate > item.phaseEndDate);
    let reason: string;
    if (item.isMit) {
      reason = bestDate === todayKey ? 'Ưu tiên thực hiện hôm nay' : 'Ưu tiên làm sớm';
    } else if (bestDate === todayKey) {
      reason = 'Hôm nay còn nhẹ';
    } else if (bestDate === tomorrowKey) {
      reason = 'Ngày mai ít việc hơn';
    } else if (isPastPhase) {
      reason = `Ngày ${formatShortDate(bestDate)} ít việc, tiếp tục sau mốc dự kiến`;
    } else {
      reason = `Ngày ${formatShortDate(bestDate)} ít việc hơn`;
    }

    return {
      key: item.key,
      type: item.type,
      id: item.id,
      title: item.title,
      previousDate: item.previousDate,
      proposedDate: bestDate,
      feasible: true,
      reason,
      isMit: item.isMit,
      projectId: item.projectId,
      phaseId: item.phaseId,
    };
  });

  return {
    proposals,
    summarySentence: summarizeDistribution(proposals, todayKey),
    unfeasibleCount: proposals.filter((p) => !p.feasible).length,
  };
}

export interface PhaseContinuationNotice {
  hasNotice: boolean;
  tone: 'warning' | 'danger' | 'neutral';
  headline: string;
  detail: string | null;
  affectsNextPhase: boolean;
}

export function getPhaseContinuationNotice(
  phase: Phase,
  allPhases: Phase[],
  projectTasks: ProjectTask[],
  dailyTodos: DailyTodo[],
  projects: Project[],
  todayKey: string
): PhaseContinuationNotice {
  const density = getPhaseWorkloadDensity(phase, projectTasks, todayKey);
  if (density.remainingTasks === 0) {
    return {
      hasNotice: false,
      tone: 'neutral',
      headline: '',
      detail: null,
      affectsNextPhase: false,
    };
  }

  const sortedPhases = [...allPhases]
    .filter((p) => p.projectId === phase.projectId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.startDate.localeCompare(b.startDate));
  const idx = sortedPhases.findIndex((p) => p.id === phase.id);
  const nextPhase = idx >= 0 ? sortedPhases[idx + 1] : undefined;

  const phaseOpenTasks = projectTasks.filter(
    (t) => t.phaseId === phase.id && t.status !== 'done'
  );
  const latestScheduled = phaseOpenTasks.reduce(
    (acc, t) => (t.scheduledDate > acc ? t.scheduledDate : acc),
    todayKey
  );
  const affectsNextPhase = Boolean(
    nextPhase && (density.isOverdue || latestScheduled >= nextPhase.startDate)
  );

  if (density.isOverdue) {
    const schedule = generateAdaptiveSchedule({
      projects,
      phases: allPhases,
      projectTasks,
      dailyTodos,
      todayKey,
      targetProjectId: phase.projectId,
      targetPhaseId: phase.id,
    });

    const delayPart = `Chậm hơn kế hoạch dự kiến ${density.overdueDays} ngày.`;
    const impactPart = affectsNextPhase && nextPhase
      ? ` Có thể ảnh hưởng đến "${nextPhase.title}".`
      : '';

    return {
      hasNotice: true,
      tone: 'danger',
      headline: `Còn ${density.remainingTasks} công việc chưa hoàn thành. ${delayPart}`,
      detail: `${schedule.proposals.length > 0 ? schedule.summarySentence : ''}${impactPart}`.trim() || null,
      affectsNextPhase,
    };
  }

  if (density.isCompressed) {
    return {
      hasNotice: true,
      tone: 'warning',
      headline: `Tuần này có nhiều công việc cần thực hiện (${density.remainingTasks} việc còn lại).`,
      detail: affectsNextPhase && nextPhase ? `Có thể ảnh hưởng đến "${nextPhase.title}".` : null,
      affectsNextPhase,
    };
  }

  return {
    hasNotice: false,
    tone: 'neutral',
    headline: '',
    detail: null,
    affectsNextPhase: false,
  };
}

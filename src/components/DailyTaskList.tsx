import { useState, type ReactNode } from 'react';
import { CollectionAddButton, Icon, Select } from '../design-system';
import type { DailyTaskItem, DailyWorkspaceModel, TaskSourceFilter } from '../lib/dailyViewModel';
import type { Project } from '../types/planner';
import { TodoItem } from './TodoItem';

export const TASK_FILTER_OPTIONS: Array<{ value: TaskSourceFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'project', label: 'Dự án' },
  { value: 'daily', label: 'Cá nhân' },
];

export function MobileTaskFilterControl({
  value,
  onChange,
}: {
  value: TaskSourceFilter;
  onChange: (next: TaskSourceFilter) => void;
}) {
  return (
    <div className="w-[104px] shrink-0 lg:hidden">
      <Select
        aria-label="Lọc nguồn công việc"
        value={value}
        onChange={(e) => onChange(e.target.value as TaskSourceFilter)}
        options={TASK_FILTER_OPTIONS}
        className="!h-7 !rounded-full !border-transparent !bg-[var(--ds-bg-surface)]/80 !pl-2.5 !pr-2 !text-[12px] font-medium"
      />
    </div>
  );
}

interface DailyTaskListProps {
  model: DailyWorkspaceModel;
  userId?: string | null;
  projectMap: Map<string, Project>;
  selectedTaskKey: string | null;
  sourceFilter: TaskSourceFilter;
  searchQuery: string;
  topSlot?: ReactNode;
  showEmptyMessage?: boolean;
  onAddTask?: () => void;
  addLabel?: string;
  onSelectTask: (item: DailyTaskItem) => void;
  onStartFocus?: (item: DailyTaskItem) => void;
  onToggleProjectTask: (taskId: string) => void;
  onToggleProjectTaskMit: (taskId: string) => void;
  onDeleteProjectTask: (taskId: string) => void;
  onToggleDailyTodo: (todoId: string) => void;
  onDeleteDailyTodo: (todoId: string) => void;
}

export function DailyTaskList({
  model,
  userId = null,
  projectMap,
  selectedTaskKey,
  sourceFilter,
  searchQuery,
  topSlot,
  showEmptyMessage = true,
  onAddTask,
  addLabel = 'Thêm công việc',
  onSelectTask,
  onStartFocus,
  onToggleProjectTask,
  onToggleProjectTaskMit,
  onDeleteProjectTask,
  onToggleDailyTodo,
  onDeleteDailyTodo,
}: DailyTaskListProps) {
  const [completedOpen, setCompletedOpen] = useState(false);

  const renderRow = (item: DailyTaskItem) => {
    const project =
      item.type === 'project_task' ? projectMap.get(item.task.projectId) : undefined;
    return (
      <TodoItem
        key={item.key}
        item={item}
        userId={userId}
        project={project}
        selected={selectedTaskKey === item.key}
        overdue={false}
        onToggleDone={() =>
          item.type === 'project_task'
            ? onToggleProjectTask(item.task.id)
            : onToggleDailyTodo(item.task.id)
        }
        onOpenDetail={() => onSelectTask(item)}
        onStartFocus={onStartFocus ? () => onStartFocus(item) : undefined}
        onToggleMit={
          item.type === 'project_task'
            ? () => onToggleProjectTaskMit(item.task.id)
            : undefined
        }
        onDelete={() =>
          item.type === 'project_task'
            ? onDeleteProjectTask(item.task.id)
            : onDeleteDailyTodo(item.task.id)
        }
      />
    );
  };

  const hasDayIncomplete = model.mitItems.length > 0 || model.remainingItems.length > 0;
  const hasQuery = Boolean(searchQuery.trim());
  const isFiltered = sourceFilter !== 'all';
  const isGenuinelyEmpty =
    !hasDayIncomplete && model.completedItems.length === 0 && !hasQuery && !isFiltered;

  const emptyMessage = hasQuery
    ? 'Không có công việc phù hợp từ khóa.'
    : model.completedItems.length > 0
      ? 'Đã hoàn thành tất cả công việc trong ngày.'
      : isFiltered
        ? 'Không có công việc trong mục này.'
        : showEmptyMessage
          ? 'Không có công việc'
          : null;

  return (
    <>
      {topSlot}

      {model.mitItems.length > 0 && (
        <div>
          <div className="bg-[var(--ds-bg-surface-secondary)]/70 px-3.5 py-1 text-[11px] font-semibold text-[var(--ds-accent-text)]">
            Quan trọng nhất
          </div>
          {model.mitItems.map(renderRow)}
        </div>
      )}

      {model.remainingItems.length > 0 && (
        <div>{model.remainingItems.map(renderRow)}</div>
      )}

      {!hasDayIncomplete && emptyMessage && (
        <div className="px-4 py-6 text-center">
          <p className="text-[13px] text-[var(--ds-text-muted)]">{emptyMessage}</p>
          {isGenuinelyEmpty && onAddTask && (
            <div className="lg:hidden">
              <CollectionAddButton
                placement="empty"
                label={addLabel}
                onClick={onAddTask}
              />
            </div>
          )}
        </div>
      )}

      {model.completedItems.length > 0 && (
        <div className="border-t border-[var(--ds-border-subtle)]">
          <button
            type="button"
            aria-expanded={completedOpen}
            onClick={() => setCompletedOpen((v) => !v)}
            className="ds-transition-fast flex w-full items-center gap-1.5 px-3.5 py-2.5 text-left text-[12px] font-medium text-[var(--ds-text-secondary)] cursor-pointer hover:bg-[var(--ds-bg-surface-secondary)]/60 hover:text-[var(--ds-text-primary)]"
          >
            <Icon
              name={completedOpen ? 'chevron-down' : 'chevron-right'}
              size="xs"
              tone="muted"
            />
            <span>Đã hoàn thành ({model.completedItems.length})</span>
          </button>

          {completedOpen && (
            <div className="opacity-80">{model.completedItems.map(renderRow)}</div>
          )}
        </div>
      )}
    </>
  );
}

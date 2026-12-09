import { useRef, type ReactNode } from 'react';
import { Icon, type IconName } from '../icons';

export interface NavigationRailItem<T extends string> {
  id: T;
  label: string;
  icon: IconName;
  shortcut?: string;
}

export interface NavigationRailProps<T extends string> {
  items: NavigationRailItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  topSlot?: ReactNode;
  bottomSlot?: ReactNode;
  ariaLabel?: string;
}

export function NavigationRail<T extends string>({
  items,
  activeId,
  onSelect,
  topSlot,
  bottomSlot,
  ariaLabel = 'Điều hướng chính',
}: NavigationRailProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (index + 1) % items.length;
      buttonRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (index - 1 + items.length) % items.length;
      buttonRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      buttonRefs.current[items.length - 1]?.focus();
    }
  };

  return (
    <aside
      aria-label={ariaLabel}
      className="hidden w-[54px] shrink-0 flex-col items-center justify-between border-r border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] py-3 lg:flex"
    >
      <div className="flex flex-col items-center gap-3">
        {topSlot && <div className="flex items-center justify-center">{topSlot}</div>}

        <nav className="flex flex-col items-center gap-2" aria-label={ariaLabel}>
        {items.map((item, index) => {
          const isActive = item.id === activeId;
          const tooltip = item.shortcut ? `${item.label} (${item.shortcut})` : item.label;
          return (
            <button
              key={item.id}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              title={tooltip}
              className={`ds-transition-fast flex h-9 w-9 items-center justify-center rounded-[12px] cursor-pointer ${
                isActive
                  ? 'bg-[var(--ds-bg-selected)] text-[var(--ds-text-primary)]'
                  : 'text-[var(--ds-text-muted)] hover:bg-[var(--ds-bg-selected)]/60 hover:text-[var(--ds-text-primary)]'
              }`}
            >
              <Icon name={item.icon} size="md" tone="inherit" />
            </button>
          );
        })}
        </nav>
      </div>

      {bottomSlot && (
        <div className="flex flex-col items-center gap-1.5 pt-2">{bottomSlot}</div>
      )}
    </aside>
  );
}

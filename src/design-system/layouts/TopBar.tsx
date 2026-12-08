import type { ReactNode } from 'react';

export interface TopBarProps {
  left: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  macosTrafficLightInset?: boolean;
}

export function TopBar({
  left,
  center,
  right,
  macosTrafficLightInset = true,
}: TopBarProps) {
  return (
    <header
      data-tauri-drag-region
      className={`flex shrink-0 items-center justify-between gap-3 border-b border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] py-3 pr-4 sm:pr-6 ${
        macosTrafficLightInset ? 'pl-22' : 'pl-4 sm:pl-6'
      }`}
    >
      <div data-tauri-drag-region className="flex min-w-0 items-center gap-3">
        {left}
      </div>
      {center && <div className="hidden md:flex items-center">{center}</div>}
      <div className="flex shrink-0 items-center gap-2">{right}</div>
    </header>
  );
}

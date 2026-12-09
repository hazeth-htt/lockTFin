import type { ReactNode } from 'react';

export interface AppShellProps {
  header: ReactNode;
  rail?: ReactNode;
  children: ReactNode;
  bottomBar?: ReactNode;
}

export function AppShell({ header, rail, children, bottomBar }: AppShellProps) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--ds-bg-canvas)] text-[var(--ds-text-primary)]">
      {header}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {rail}
        <div className="ds-workspace-bg min-w-0 flex-1 overflow-y-auto lg:overflow-hidden">
          <div
            className={`mx-auto w-full max-w-[1440px] px-4 py-3.5 sm:px-5 lg:h-full lg:min-h-0 lg:py-4 ${
              bottomBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-4' : ''
            }`}
          >
            {children}
          </div>
        </div>
      </div>
      {bottomBar}
    </div>
  );
}

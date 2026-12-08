import type { ReactNode } from 'react';

export interface AppShellProps {
  header: ReactNode;
  children: ReactNode;
  bottomBar?: ReactNode;
}

export function AppShell({ header, children, bottomBar }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--ds-bg-canvas)] text-[var(--ds-text-primary)] lg:h-dvh lg:overflow-hidden">
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div
          className={`mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 sm:py-5 ${
            bottomBar ? 'pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-6' : ''
          }`}
        >
          {children}
        </div>
      </div>
      {bottomBar}
    </div>
  );
}

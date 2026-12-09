import type { ReactNode } from 'react';
import { TopBar } from '../design-system';
import { isMacDesktopRuntime } from '../lib/runtime';

interface HeaderBarProps {
  mobileTitle?: string;
  mobileSubtitle?: string;
  mobileAction?: ReactNode;
  hideOnMobile?: boolean;
}

export function HeaderBar({
  mobileTitle,
  mobileSubtitle,
  mobileAction,
  hideOnMobile = false,
}: HeaderBarProps) {
  const isMacDesktop = isMacDesktopRuntime();

  return (
    <div className={hideOnMobile ? 'hidden lg:block' : ''}>
      {/* Mobile contextual header (< lg) */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-4 pt-[calc(0.875rem+env(safe-area-inset-top))] pb-3 lg:hidden">
        <div className="min-w-0 flex-1">
          {mobileTitle && (
            <h1 className="truncate text-[20px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--ds-text-primary)]">
              {mobileTitle}
            </h1>
          )}
          {mobileSubtitle && (
            <p className="mt-0.5 truncate text-[12px] font-medium text-[var(--ds-text-muted)]">
              {mobileSubtitle}
            </p>
          )}
        </div>

        {mobileAction && (
          <div className="flex shrink-0 items-center gap-1">{mobileAction}</div>
        )}
      </header>

      {/* Desktop TopBar (>= lg) — clean draggable window chrome */}
      <div className="hidden lg:block">
        <TopBar macosTrafficLightInset={isMacDesktop} />
      </div>
    </div>
  );
}

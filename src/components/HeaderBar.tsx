import { Icon, IconButton, SearchInput, TopBar, useTheme } from '../design-system';
import { isTauriRuntime } from '../lib/runtime';

interface HeaderBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  userEmail?: string | null;
  onOpenSettings: () => void;
}

export function HeaderBar({
  searchQuery,
  onSearchChange,
  userEmail,
  onOpenSettings,
}: HeaderBarProps) {
  const isTauri = isTauriRuntime();
  const { theme, toggleTheme } = useTheme();
  const initial = userEmail?.trim()?.[0]?.toUpperCase() ?? 'L';

  return (
    <TopBar
      macosTrafficLightInset={isTauri}
      left={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ds-accent-soft)] text-[var(--ds-accent-primary)]">
            <Icon name="lightning" size="sm" />
          </span>
          <h1 className="text-[14px] font-semibold tracking-tight text-[var(--ds-text-primary)]">
            LOCK TF IN
          </h1>
        </div>
      }
      right={
        <>
          <div className="hidden w-56 sm:block lg:w-64">
            <SearchInput
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Tìm công việc..."
              aria-label="Tìm công việc"
            />
          </div>

          <IconButton
            icon={theme === 'light' ? 'moon' : 'sun'}
            label={theme === 'light' ? 'Bật Dark mode' : 'Bật Light mode'}
            variant="ghost"
            onClick={toggleTheme}
          />

          <button
            type="button"
            onClick={onOpenSettings}
            title="Tài khoản & Cài đặt"
            aria-label="Mở cài đặt tài khoản"
            className="ds-transition-fast inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--ds-border-default)] bg-[var(--ds-bg-surface-secondary)] text-[13px] font-semibold text-[var(--ds-text-primary)] cursor-pointer hover:border-[var(--ds-border-strong)] hover:bg-[var(--ds-bg-surface-hover)]"
          >
            {initial}
          </button>
        </>
      }
    />
  );
}

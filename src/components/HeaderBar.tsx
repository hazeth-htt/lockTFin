import { Bell, CalendarDays, Cloud, HardDrive, Plus, Settings2 } from 'lucide-react';
import { isTauriRuntime } from '../lib/push';

interface HeaderBarProps {
  isCloudMode: boolean;
  userEmail?: string | null;
  pushDeviceCount: number;
  onJumpToday: () => void;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
}

export function HeaderBar({
  isCloudMode,
  userEmail,
  pushDeviceCount,
  onJumpToday,
  onOpenQuickAdd,
  onOpenSettings,
}: HeaderBarProps) {
  const isTauri = isTauriRuntime();

  return (
    <header
      data-tauri-drag-region={isTauri ? true : undefined}
      className={`sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur-md ${
        isTauri ? 'pl-22 pt-3' : 'pt-[max(0.75rem,env(safe-area-inset-top))]'
      }`}
    >
      <div className="flex items-center gap-3" data-tauri-drag-region={isTauri ? true : undefined}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <CalendarDays className="h-4 w-4" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wider text-zinc-100">LOCK TF IN</h1>
          <p className="hidden text-[11px] text-zinc-500 sm:block">
            Lịch ngày <span className="text-zinc-600">·</span> Dự án{' '}
            <span className="text-zinc-600">→</span> Giai đoạn
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenQuickAdd}
          title="Thêm nhanh (⌘K)"
          className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Thêm</span>
          <kbd className="hidden rounded bg-zinc-200 px-1 text-[10px] font-medium text-zinc-700 md:inline">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onJumpToday}
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
        >
          Today
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title={
            isCloudMode
              ? `Đã đồng bộ (${userEmail})`
              : 'Chế độ Local — bấm để cấu hình Sync & iPhone Push'
          }
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            isCloudMode
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
        >
          {isCloudMode ? <Cloud className="h-3.5 w-3.5" /> : <HardDrive className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{isCloudMode ? 'Synced' : 'Local'}</span>
          {pushDeviceCount > 0 && (
            <span className="ml-0.5 inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1 py-0.5 text-[10px] text-amber-300">
              <Bell className="h-2.5 w-2.5" />
              {pushDeviceCount}
            </span>
          )}
          <Settings2 className="h-3.5 w-3.5 opacity-70" />
        </button>
      </div>
    </header>
  );
}

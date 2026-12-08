import { CalendarDays, Cloud, Plus, Settings2 } from 'lucide-react';
import { isTauriRuntime } from '../lib/runtime';

interface HeaderBarProps {
  syncing: boolean;
  userEmail?: string | null;
  onJumpToday: () => void;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
}

export function HeaderBar({
  syncing,
  userEmail,
  onJumpToday,
  onOpenQuickAdd,
  onOpenSettings,
}: HeaderBarProps) {
  const isTauri = isTauriRuntime();

  return (
    <header
      data-tauri-drag-region={isTauri ? true : undefined}
      className={`sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur-md ${
        isTauri ? 'pl-22 pt-3' : ''
      }`}
    >
      <div className="flex items-center gap-3" data-tauri-drag-region={isTauri ? true : undefined}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <CalendarDays className="h-4 w-4" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wider text-zinc-100">LOCK TF IN</h1>
          <p className="text-[11px] text-zinc-500">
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
          <span>Thêm</span>
          <kbd className="rounded bg-zinc-200 px-1 text-[10px] font-medium text-zinc-700">⌘K</kbd>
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
          title={`Tài khoản: ${userEmail ?? ''}`}
          className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
        >
          <Cloud className={`h-3.5 w-3.5 ${syncing ? 'animate-pulse' : ''}`} />
          <span>{syncing ? 'Syncing' : 'Online'}</span>
          <Settings2 className="h-3.5 w-3.5 opacity-70" />
        </button>
      </div>
    </header>
  );
}

import { Cloud, Plus, Settings2 } from 'lucide-react';
import { isTauriRuntime } from '../lib/runtime';
import { DayFaceToken } from './CandyVisuals';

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
      className={`sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-[#151414]/90 px-4 py-3 backdrop-blur-xl ${
        isTauri ? 'pl-22 pt-3' : ''
      }`}
    >
      <div className="flex items-center gap-3" data-tauri-drag-region={isTauri ? true : undefined}>
        <DayFaceToken mood="active" color="violet" size={30} />
        <div>
          <h1 className="text-sm font-bold tracking-wider text-zinc-100">LOCK TF IN</h1>
          <p className="text-[11px] text-zinc-500">macOS Planner · Online Sync</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenQuickAdd}
          title="Thêm nhanh (⌘K)"
          className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow-sm transition hover:bg-zinc-200"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Thêm</span>
          <kbd className="rounded-full bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onJumpToday}
          className="rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/15"
        >
          Today
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title={`Tài khoản: ${userEmail ?? ''}`}
          className="flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
        >
          <Cloud className={`h-3.5 w-3.5 ${syncing ? 'animate-pulse' : ''}`} />
          <span>{syncing ? 'Syncing' : 'Online'}</span>
          <Settings2 className="h-3.5 w-3.5 opacity-75" />
        </button>
      </div>
    </header>
  );
}

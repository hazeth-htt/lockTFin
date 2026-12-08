import { useState } from 'react';
import { Bell, Check, Download, Laptop, LogOut, X } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';
import { isTauriRuntime, sendDesktopNotification } from '../lib/runtime';
import type { User } from '@supabase/supabase-js';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  onExportBackup: () => string;
}

export function SettingsModal({ open, onClose, user, onExportBackup }: SettingsModalProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const isTauri = isTauriRuntime();

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    onClose();
  };

  const handleTestNotification = async () => {
    const ok = await sendDesktopNotification(
      'LOCK TF IN',
      'Thông báo nhắc việc trên macOS đang hoạt động tốt!'
    );
    setStatusMsg(
      ok
        ? 'Đã gửi thông báo thử trên macOS!'
        : 'Trình duyệt/WebView chưa được cấp quyền thông báo.'
    );
  };

  const handleExport = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lock-tf-in-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Đã tải file sao lưu JSON.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">Tài khoản & Cài đặt Mac</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs">
            <Laptop className="h-4 w-4 text-amber-400" />
            <div>
              <p className="font-semibold text-zinc-200">
                {isTauri ? 'macOS Desktop App (Tauri v2)' : 'Desktop Dev Mode'}
              </p>
              <p className="text-zinc-500">Dữ liệu đồng bộ 100% Online với Supabase Cloud</p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Tài khoản đang đồng bộ
            </h3>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <Check className="h-4 w-4 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={handleTestNotification}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 font-medium text-amber-300 hover:bg-amber-500/20"
            >
              <Bell className="h-3.5 w-3.5" />
              Test thông báo Mac
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/60 py-2 font-medium text-zinc-300 hover:bg-zinc-900"
            >
              <Download className="h-3.5 w-3.5" />
              Sao lưu (.json)
            </button>
          </div>

          {statusMsg && (
            <p className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-amber-300">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

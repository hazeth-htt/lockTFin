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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[28px] bg-white p-5 text-zinc-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-editorial text-2xl text-zinc-950">Tài khoản & Cài đặt</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="flex items-center gap-2.5 rounded-2xl bg-zinc-100 p-3 text-xs">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-700">
              <Laptop className="h-4 w-4" />
            </span>
            <div>
              <p className="font-bold text-zinc-900">
                {isTauri ? 'macOS Desktop App (Tauri v2)' : 'Desktop Dev Mode'}
              </p>
              <p className="text-zinc-500">Dữ liệu đồng bộ 100% Online với Supabase Cloud</p>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Tài khoản đang đồng bộ
            </h3>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <Check className="h-4 w-4 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex shrink-0 items-center gap-1 rounded-full bg-zinc-950 px-3 py-1 text-xs font-semibold text-white hover:bg-zinc-800"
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
              className="flex items-center justify-center gap-1.5 rounded-full bg-orange-100 py-2.5 font-bold text-orange-800 hover:bg-orange-200"
            >
              <Bell className="h-3.5 w-3.5" />
              Test thông báo Mac
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-1.5 rounded-full bg-zinc-100 py-2.5 font-bold text-zinc-800 hover:bg-zinc-200"
            >
              <Download className="h-3.5 w-3.5" />
              Sao lưu (.json)
            </button>
          </div>

          {statusMsg && (
            <p className="rounded-xl bg-zinc-950 px-3 py-2 text-xs font-medium text-white">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

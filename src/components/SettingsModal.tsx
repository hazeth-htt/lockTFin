import { useRef, useState } from 'react';
import { Bell, Check, Download, Laptop, LogOut, Smartphone, Upload, X } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  isStandalonePwa,
  isTauriRuntime,
  isWebPushSupported,
  subscribeIphoneWebPush,
  triggerIphonePush,
} from '../lib/push';
import type { PushSubscriptionRecord } from '../types/planner';
import type { User } from '@supabase/supabase-js';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  pushDevices: PushSubscriptionRecord[];
  onSaveSubscription: (sub: {
    endpoint: string;
    p256dh: string;
    auth: string;
    deviceLabel: string;
  }) => Promise<void>;
  onExportBackup: () => string;
  onImportBackup: (rawText: string) => { ok: boolean; error?: string };
}

export function SettingsModal({
  open,
  onClose,
  user,
  pushDevices,
  onSaveSubscription,
  onExportBackup,
  onImportBackup,
}: SettingsModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [deviceLabel, setDeviceLabel] = useState('iPhone cá nhân');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const isTauri = isTauriRuntime();
  const isPwa = isStandalonePwa();
  const pushSupported = isWebPushSupported();

  const handleSignIn = async (mode: 'signin' | 'signup') => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const fn =
        mode === 'signin'
          ? supabase.auth.signInWithPassword({ email, password })
          : supabase.auth.signUp({ email, password });
      const { error } = await fn;
      if (error) throw error;
      setStatusMsg(
        mode === 'signup'
          ? 'Đã tạo tài khoản! Kiểm tra email xác nhận (nếu project bật Confirm Email).'
          : 'Đăng nhập thành công!'
      );
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Lỗi xác thực');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setStatusMsg('Đã đăng xuất.');
  };

  const handleEnablePush = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const sub = await subscribeIphoneWebPush();
      await onSaveSubscription({ ...sub, deviceLabel });
      setStatusMsg('Đã bật Web Push và lưu thiết bị thành công!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Không thể bật thông báo');
    } finally {
      setBusy(false);
    }
  };

  const handleTestPush = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await triggerIphonePush({
        title: 'LOCK TF IN · Test',
        body: 'Thông báo từ Mac đã sang tới iPhone!',
        url: '/',
      });
      setStatusMsg(res.message);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gửi test thất bại');
    } finally {
      setBusy(false);
    }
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
    setStatusMsg('Đã xuất file backup JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportBackup(text);
    setStatusMsg(res.ok ? 'Đã khôi phục dữ liệu từ file JSON!' : res.error || 'Import thất bại.');
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">Đồng bộ, Thông báo & Sao lưu</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          {/* Runtime status */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
              <Laptop className="h-4 w-4 text-amber-400" />
              <div>
                <p className="font-semibold text-zinc-200">
                  {isTauri ? 'Mac Desktop (Tauri)' : 'Web Browser'}
                </p>
                <p className="text-zinc-500">{isPwa ? 'PWA Standalone' : 'Tab / Desktop'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
              <Smartphone className="h-4 w-4 text-sky-400" />
              <div>
                <p className="font-semibold text-zinc-200">Web Push</p>
                <p className="text-zinc-500">
                  {pushSupported ? 'Trình duyệt hỗ trợ' : 'Cần PWA iOS 16.4+'}
                </p>
              </div>
            </div>
          </div>

          {/* Supabase Auth */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              1. Tài khoản Supabase Sync
            </h3>
            {!isSupabaseConfigured ? (
              <p className="text-xs leading-relaxed text-zinc-400">
                Hiện app đang chạy <strong>Local Mode</strong> (lưu trên máy). Để đồng bộ Mac ↔
                iPhone và bắn thông báo sang iPhone, điền{' '}
                <code className="rounded bg-zinc-800 px-1 py-0.5 text-amber-300">
                  VITE_SUPABASE_URL
                </code>{' '}
                và{' '}
                <code className="rounded bg-zinc-800 px-1 py-0.5 text-amber-300">
                  VITE_SUPABASE_PUBLISHABLE_KEY
                </code>{' '}
                vào file <code className="rounded bg-zinc-800 px-1 py-0.5">.env</code>.
              </p>
            ) : user ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <Check className="h-4 w-4" />
                  <span>Đang đăng nhập: {user.email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Thoát
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email cá nhân"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-amber-500/50 focus:outline-none"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 focus:border-amber-500/50 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSignIn('signin')}
                    className="flex-1 rounded-lg bg-amber-500 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSignIn('signup')}
                    className="flex-1 rounded-lg border border-zinc-700 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
                  >
                    Đăng ký
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Web Push Setup */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              2. Nhận Push trên iPhone (PWA) & Gửi Test từ Mac
            </h3>
            <div className="space-y-2.5">
              {!isTauri && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={deviceLabel}
                    onChange={(e) => setDeviceLabel(e.target.value)}
                    placeholder="Tên thiết bị (VD: iPhone 15)"
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busy || !user}
                    onClick={handleEnablePush}
                    className="flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-sky-400 disabled:opacity-40"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Bật Push máy này
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Thiết bị đã đăng ký: {pushDevices.length}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTestPush}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                >
                  Gửi thông báo test sang iPhone
                </button>
              </div>
            </div>
          </div>

          {/* Backup JSON */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              3. Sao lưu dữ liệu (JSON)
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={handleExport}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <Download className="h-3.5 w-3.5" />
                Xuất JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <Upload className="h-3.5 w-3.5" />
                Nhập JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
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

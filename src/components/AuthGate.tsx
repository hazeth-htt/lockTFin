import { useState } from 'react';
import { CalendarDays, Lock, Mail } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { isTauriRuntime } from '../lib/runtime';

export function AuthGate() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const isTauri = isTauriRuntime();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage({
          type: 'info',
          text: 'Đã tạo tài khoản! Kiểm tra email để xác nhận (nếu project bật Confirm Email), sau đó đăng nhập.',
        });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xác thực tài khoản.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-tauri-drag-region={isTauri ? true : undefined}
      className="flex min-h-dvh items-center justify-center bg-zinc-950 p-4 text-zinc-100"
    >
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-wider text-zinc-100">LOCK TF IN</h1>
            <p className="text-xs text-zinc-400">Đăng nhập để đồng bộ dữ liệu Online</p>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-200">
            Bản build này thiếu cấu hình kết nối máy chủ (`VITE_SUPABASE_URL` /
            `VITE_SUPABASE_PUBLISHABLE_KEY`). Hãy kiểm tra Environment Variables và Redeploy lại.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="flex rounded-xl bg-zinc-950 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setMessage(null);
                }}
                className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                  mode === 'signin'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setMessage(null);
                }}
                className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                  mode === 'signup'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Đăng ký
              </button>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] text-zinc-400">Email</span>
              <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 focus-within:border-amber-500/60">
                <Mail className="h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] text-zinc-400">Mật khẩu</span>
              <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 focus-within:border-amber-500/60">
                <Lock className="h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />
              </div>
            </label>

            {message && (
              <p
                className={`rounded-lg border px-3 py-2 text-[11px] ${
                  message.type === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {busy
                ? 'Đang xử lý...'
                : mode === 'signin'
                  ? 'Đăng nhập'
                  : 'Tạo tài khoản'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

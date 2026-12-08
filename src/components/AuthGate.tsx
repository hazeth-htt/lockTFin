import { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { isTauriRuntime } from '../lib/runtime';
import { BlobMascot } from './CandyVisuals';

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
      className="flex min-h-dvh items-center justify-center bg-[#151414] p-4 text-zinc-100"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-[28px] bg-[#1F1E1E] p-1.5 shadow-2xl ring-1 ring-white/10">
        {/* Candy Bento Welcome Banner */}
        <div className="relative overflow-hidden rounded-[24px] bento-violet p-5 text-white">
          <BlobMascot
            variant="heart"
            className="absolute -bottom-3 -right-2 h-24 w-28 opacity-85"
          />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
            LOCK TF IN
          </p>
          <h1 className="font-editorial mt-1 text-3xl leading-tight text-white">
            Sẵn sàng vào guồng?
          </h1>
          <p className="relative z-10 mt-1 text-xs text-white/85">
            Đồng bộ 100% Online với Supabase Cloud
          </p>
        </div>

        {/* Tactile White Auth Card */}
        <div className="mt-1.5 rounded-[22px] bg-white p-5 text-zinc-900">
          {!isSupabaseConfigured ? (
            <div className="rounded-xl bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-700">
              Bản build này thiếu cấu hình kết nối máy chủ (`VITE_SUPABASE_URL` /
              `VITE_SUPABASE_PUBLISHABLE_KEY`).
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="flex rounded-full bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setMessage(null);
                  }}
                  className={`flex-1 rounded-full py-1.5 font-bold transition ${
                    mode === 'signin'
                      ? 'bg-zinc-950 text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900'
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
                  className={`flex-1 rounded-full py-1.5 font-bold transition ${
                    mode === 'signup'
                      ? 'bg-zinc-950 text-white shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Đăng ký
                </button>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-zinc-500">Email</span>
                <div className="flex items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-zinc-400">
                  <Mail className="h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-zinc-500">Mật khẩu</span>
                <div className="flex items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-zinc-400">
                  <Lock className="h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full bg-transparent text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
              </label>

              {message && (
                <p
                  className={`rounded-xl px-3 py-2 text-[11px] font-medium ${
                    message.type === 'error'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {message.text}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-zinc-950 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800 disabled:opacity-50"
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
    </div>
  );
}

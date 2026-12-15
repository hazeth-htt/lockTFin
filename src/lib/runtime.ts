const NOTIFICATIONS_ENABLED_KEY = 'lock-tf-in:notifications-enabled';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function isIOSRuntime(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isMacDesktopRuntime(): boolean {
  return isTauriRuntime() && !isIOSRuntime();
}

export function getNotificationsEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setNotificationsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(NOTIFICATIONS_ENABLED_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

export function isSystemNotificationSupported(): boolean {
  return isTauriRuntime() || (typeof window !== 'undefined' && 'Notification' in window);
}

export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle chime

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.11;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio errors when autoplay/audio hardware is blocked
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (isTauriRuntime()) {
    try {
      const plugin = await import('@tauri-apps/plugin-notification');
      let granted = await plugin.isPermissionGranted();
      if (!granted) {
        const permission = await plugin.requestPermission();
        granted = permission === 'granted';
      }
      return granted;
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
  return Notification.permission === 'granted';
}

export async function sendDesktopNotification(
  title: string,
  body: string,
  options?: { force?: boolean }
): Promise<boolean> {
  if (!options?.force && !getNotificationsEnabled()) {
    return false;
  }

  const granted = await requestNotificationPermission();
  if (!granted) {
    return false;
  }

  if (isTauriRuntime()) {
    try {
      const { sendNotification } = await import('@tauri-apps/plugin-notification');
      sendNotification({ title, body });
      playNotificationChime();
      return true;
    } catch {
      return false;
    }
  }

  try {
    new Notification(title, { body });
    playNotificationChime();
    return true;
  } catch {
    return false;
  }
}

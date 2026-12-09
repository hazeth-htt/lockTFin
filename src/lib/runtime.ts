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

/** False in webviews without the web Notification API (e.g. the iOS Tauri webview). */
export function isSystemNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isSystemNotificationSupported()) {
    return false;
  }
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
  return Notification.permission === 'granted';
}

export async function sendDesktopNotification(title: string, body: string): Promise<boolean> {
  if (!getNotificationsEnabled()) {
    return false;
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    return false;
  }
  new Notification(title, { body });
  return true;
}

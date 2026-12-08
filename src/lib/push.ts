import { getSupabaseClient } from './supabase';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (isTauriRuntime() || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  } catch {
    return null;
  }
}

export async function subscribeIphoneWebPush(): Promise<{
  endpoint: string;
  p256dh: string;
  auth: string;
}> {
  const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  if (!vapidPublicKey || vapidPublicKey.includes('YOUR_VAPID_PUBLIC_KEY_HERE')) {
    throw new Error('Chưa cấu hình VITE_VAPID_PUBLIC_KEY trong .env');
  }
  if (!isWebPushSupported()) {
    throw new Error('Trình duyệt hiện tại không hỗ trợ Web Push (trên iPhone cần mở từ Home Screen PWA iOS 16.4+)');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Bạn chưa cấp quyền Thông báo cho ứng dụng');
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('Không đọc được thông tin Push Subscription từ trình duyệt');
  }

  return {
    endpoint: json.endpoint,
    p256dh: json.keys.p256dh,
    auth: json.keys.auth,
  };
}

export async function triggerIphonePush(payload: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<{ delivered: boolean; mode: 'edge' | 'local'; message: string }> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      const { data, error } = await supabase.functions.invoke('send-push', {
        body: payload,
      });
      if (error) {
        throw new Error(error.message || 'Gọi Edge Function send-push thất bại');
      }
      return {
        delivered: true,
        mode: 'edge',
        message: `Đã gửi thông báo tới ${data?.sent ?? 0} thiết bị iPhone/PWA`,
      };
    }
  }

  // Fallback preview notification when running locally without Supabase
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    if (Notification.permission === 'granted') {
      new Notification(payload.title, { body: payload.body });
    }
  }

  return {
    delivered: false,
    mode: 'local',
    message: 'Đang chạy chế độ Local: hãy kết nối Supabase + đăng nhập để đẩy thông báo sang iPhone',
  };
}

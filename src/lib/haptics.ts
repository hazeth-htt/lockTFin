/**
 * Lightweight tactile haptic feedback helper.
 * Gracefully uses Web Vibration API when supported and never throws on iOS/macOS WebViews.
 */
export function triggerHaptic(style: 'light' | 'success' | 'medium' = 'light'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    if (style === 'success') {
      navigator.vibrate([12, 40, 18]);
    } else if (style === 'medium') {
      navigator.vibrate(18);
    } else {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore unsupported platform errors
  }
}

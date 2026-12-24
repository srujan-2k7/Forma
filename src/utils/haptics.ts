// Small tactile feedback. Uses the Android bridge inside the APK,
// falls back to navigator.vibrate in a browser/PWA.
export function haptic(pattern: number | number[]) {
  try {
    const bridge = (window as any).FormaAndroid;
    if (bridge?.vibrate) {
      bridge.vibrate(Array.isArray(pattern) ? pattern.join(',') : String(pattern));
      return;
    }
    navigator.vibrate?.(pattern);
  } catch {
    // haptics are best-effort
  }
}

export const hapticSetComplete = () => haptic(18);
export const hapticPR = () => haptic([0, 35, 60, 55]);
export const hapticRestDone = () => haptic([0, 30, 70, 30]);
export const hapticSuccess = () => haptic([0, 25, 60, 25, 60, 45]);
export const hapticTap = () => haptic(10);

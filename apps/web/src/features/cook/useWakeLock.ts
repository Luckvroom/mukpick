import { useEffect, useState } from 'react';

/**
 * 켜져 있는 동안 화면이 꺼지지 않게 한다(Screen Wake Lock). 요리하며 손이 젖어 있어도 화면을 다시 켤 필요가 없게.
 * 다른 앱에 다녀오면 브라우저가 잠금을 풀어서, 화면으로 돌아올 때 다시 건다. 지원하지 않는 브라우저에서는 아무것도 하지 않는다.
 * 돌려주는 값: 지금 잠금이 걸려 있는지
 */
export function useWakeLock(active: boolean): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const acquire = async () => {
      try {
        const next = await navigator.wakeLock.request('screen');
        if (stopped) { void next.release(); return; }
        lock = next;
        setOn(true);
        next.addEventListener('release', () => setOn(false));
      } catch {
        setOn(false); // 배터리 절약 모드 등으로 거절될 수 있다
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void acquire(); };
    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
      setOn(false);
    };
  }, [active]);
  return on;
}

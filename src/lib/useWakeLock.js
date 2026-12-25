import { useEffect } from 'react';

// Evita que la pantalla se apague mientras se reza o se canta
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return undefined;
    let lock = null;
    let released = false;

    const request = async () => {
      if (document.hidden || released) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (released) lock.release();
      } catch {
        // Con batería baja el sistema puede negarlo; no pasa nada
      }
    };

    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release().catch(() => {});
    };
  }, []);
}

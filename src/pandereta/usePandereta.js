import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { panderetaAudio } from './audio';
import { listenToMotion, requestMotion } from './motion';
import { createShakeDetector } from './shakeDetector';

// Estado compartido entre páginas, para pedir los permisos una sola vez.
// motion: 'idle' | 'granted' | 'denied' | 'unsupported'
let session = { sound: false, motion: 'idle' };
const listeners = new Set();
const getSession = () => session;
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const updateSession = (change) => {
  session = { ...session, ...change };
  listeners.forEach((listener) => listener());
};

// Enciende sonido y sensor. Hay que llamarla directamente desde un toque: los
// navegadores no dan ninguno de los dos permisos de otra forma.
export async function startPandereta() {
  const sound = panderetaAudio.unlock().catch(() => false);
  const motion = session.motion === 'granted' ? 'granted' : requestMotion();
  updateSession({ motion: await motion });
  updateSession({ sound: await sound });
}

// Al salir de los gozos el audio se suspende; si ya estaba encendida, este toque
// la despierta sin volver a preguntar nada
export const wakePandereta = () => panderetaAudio.resume();

const CENTER = { zone: 'head', x: 0, y: 0 };
const limit = (value, max) => Math.max(-max, Math.min(max, value));

export function usePandereta({ canvasRef, padRef, solo }) {
  const status = useSyncExternalStore(subscribe, getSession);
  const sceneRef = useRef(null);
  const soloRef = useRef(solo);
  const strikes = useRef(0);
  const last = useRef({ strike: -Infinity, shake: -Infinity });
  const [view, setView] = useState('loading'); // loading | ready | flat (sin WebGL)
  const [played, setPlayed] = useState(false);

  const countStrike = useCallback(() => {
    strikes.current += 1;
    if (strikes.current === 5) setPlayed(true);
  }, []);

  // Sin escena 3D (cargando, o equipos sin WebGL) se mueve la imagen fija
  const nudge = useCallback(() => {
    if (sceneRef.current) return;
    padRef.current
      ?.querySelector('img')
      ?.animate(
        [{ transform: 'rotate(-5deg) scale(0.97)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }],
        180,
      );
  }, [padRef]);

  const layout = useCallback(() => {
    if (!sceneRef.current || !padRef.current) return;
    const pad = padRef.current.getBoundingClientRect();
    sceneRef.current.place({
      x: pad.left + pad.width / 2,
      y: pad.top + pad.height / 2,
      size: Math.min(pad.width / 1.2, pad.height),
    });
  }, [padRef]);

  useEffect(() => {
    soloRef.current = solo;
    layout();
  }, [solo, layout]);

  useEffect(() => {
    let cancelled = false;
    let observer;
    panderetaAudio.load();
    panderetaAudio.resume();

    const resize = () => {
      sceneRef.current?.resize(window.innerWidth, window.innerHeight);
      layout();
    };

    const mount = async () => {
      const [{ PanderetaScene }] = await Promise.all([
        import('./PanderetaScene'),
        document.fonts.load('800 60px "Alegreya Variable"').catch(() => {}),
      ]);
      if (cancelled) return;
      sceneRef.current = new PanderetaScene(canvasRef.current);
      resize();
      observer = new ResizeObserver(layout);
      observer.observe(padRef.current);
      window.addEventListener('resize', resize);
      setView('ready');
    };
    mount().catch(() => !cancelled && setView('flat'));

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      panderetaAudio.stop();
    };
  }, [canvasRef, padRef, layout]);

  // Una llamada, bloquear la pantalla o cambiar de app suspenden el audio
  useEffect(() => {
    const wake = () => !document.hidden && panderetaAudio.resume();
    document.addEventListener('visibilitychange', wake);
    return () => document.removeEventListener('visibilitychange', wake);
  }, []);

  // Lo que se ve en cada sacudida. El sonido va aparte, con el movimiento completo.
  const shake = useCallback(
    (force) => {
      last.current.shake = performance.now();
      sceneRef.current?.shake(force);
      nudge();
      countStrike();
    },
    [countStrike, nudge],
  );

  // Agitar el celular. Se sigue escuchando aunque parezca no haber sensor: en un
  // equipo lento la primera lectura puede llegar después del aviso.
  const listening = status.sound && (status.motion === 'granted' || status.motion === 'unsupported');
  useEffect(() => {
    if (!listening) return undefined;
    const detect = createShakeDetector();
    // Los computadores dicen tener sensor, pero nunca entregan lecturas
    const timer = setTimeout(() => updateSession({ motion: 'unsupported' }), 1500);

    const stop = listenToMotion(({ linear, down, time }) => {
      clearTimeout(timer);
      if (getSession().motion !== 'granted') updateSession({ motion: 'granted' });
      // El dedo y la vibración también mueven el celular, pero eso no es agitarlo
      const now = performance.now();
      if (now - last.current.strike < 80 && now - last.current.shake > 400) return;
      panderetaAudio.move('phone', linear, time);
      sceneRef.current?.accelerate(linear);
      sceneRef.current?.lean(down);
      const force = detect(linear.x, linear.y, linear.z, time);
      if (force) shake(force);
    });

    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [listening, shake]);

  const strike = useCallback(
    (spot, force) => {
      last.current.strike = performance.now();
      panderetaAudio.strike(spot, force);
      sceneRef.current?.hit(spot, force);
      nudge();
      navigator.vibrate?.(12);
      countStrike();
    },
    [countStrike, nudge],
  );

  // El primer toque enciende todo y suena de una vez
  const start = useCallback(
    async (spot = CENTER) => {
      await startPandereta();
      if (getSession().sound) strike({ ...spot, zone: 'head' }, 0.9);
    },
    [strike],
  );

  // Tocarla con el dedo, o frotarla de lado a lado para agitarla
  const drags = useRef(new Map());
  const pad = {
    onPointerDown: (event) => {
      panderetaAudio.resume();
      const spot = sceneRef.current?.locate(event.clientX, event.clientY) ?? CENTER;
      if (spot.zone === 'outside' && !soloRef.current) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      drags.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
        vx: 0,
        vy: 0,
        peak: 0,
        last: 0,
      });
      if (getSession().sound) strike(spot, 0.75 + Math.random() * 0.25);
    },
    onPointerMove: (event) => {
      const drag = drags.current.get(event.pointerId);
      const elapsed = drag && event.timeStamp - drag.time;
      if (!drag || elapsed < 6) return;
      const vx = ((event.clientX - drag.x) / elapsed) * 1000;
      const vy = ((event.clientY - drag.y) / elapsed) * 1000;
      const speed = Math.hypot(vx, vy);
      const push = { x: limit(-vx / 60, 26), y: limit(vy / 60, 26), z: 0 };
      panderetaAudio.move('finger', push, event.timeStamp);
      sceneRef.current?.accelerate(push);

      // Se sacude al cambiar de dirección, igual que con el celular en la mano
      const turned = vx * drag.vx + vy * drag.vy < 0;
      if (turned && drag.peak > 380 && event.timeStamp - drag.last > 80) {
        if (getSession().sound) shake(Math.min(1, drag.peak / 2400));
        drag.last = event.timeStamp;
        drag.peak = 0;
      }
      if (speed > drag.peak || turned) Object.assign(drag, { peak: speed, vx, vy });
      Object.assign(drag, { x: event.clientX, y: event.clientY, time: event.timeStamp });
    },
    onPointerUp: (event) => drags.current.delete(event.pointerId),
    onPointerCancel: (event) => drags.current.delete(event.pointerId),
    onClick: (event) => {
      if (getSession().sound) panderetaAudio.resume();
      else start(sceneRef.current?.locate(event.clientX, event.clientY));
    },
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.code !== 'Space' || event.repeat || event.target.closest('button, a, [role="dialog"]')) return;
      event.preventDefault();
      const spot = { zone: 'head', x: (Math.random() - 0.5) * 0.6, y: (Math.random() - 0.5) * 0.6 };
      if (getSession().sound) strike(spot, 0.9);
      else start(spot);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [strike, start]);

  return { status, view, played, pad, start };
}

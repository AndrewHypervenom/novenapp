import { isIOS } from './platform';

const hasMotion = () => 'DeviceMotionEvent' in window && window.isSecureContext;

// En iPhone hay que pedir permiso, y solo se puede desde un toque del usuario
export async function requestMotion() {
  if (!hasMotion()) return 'unsupported';
  if (typeof DeviceMotionEvent.requestPermission !== 'function') return 'granted';
  try {
    return (await DeviceMotionEvent.requestPermission()) === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

// Entrega cada lectura en ejes de la pantalla (x a la derecha, y hacia arriba,
// z hacia quien mira) y en m/s²: la aceleración propia del celular por un lado
// y hacia dónde queda el suelo por el otro.
export function listenToMotion(onSample) {
  // iOS reporta los ejes con el signo contrario al resto
  const sign = isIOS ? -1 : 1;
  let gravity = null;

  const handle = (event) => {
    const total = event.accelerationIncludingGravity;
    if (!total || total.x === null) return;
    const raw = [total.x * sign, total.y * sign, total.z * sign];

    let linear;
    if (event.acceleration && event.acceleration.x !== null) {
      const { x, y, z } = event.acceleration;
      linear = [x * sign, y * sign, z * sign];
      gravity = raw.map((value, axis) => value - linear[axis]);
    } else {
      // Celulares sin giroscopio: se separa la gravedad con un filtro lento
      gravity = gravity ? gravity.map((value, axis) => value + (raw[axis] - value) * 0.08) : raw;
      linear = raw.map((value, axis) => value - gravity[axis]);
    }

    const angle = ((window.screen.orientation?.angle ?? 0) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const toScreen = ([x, y, z]) => ({ x: x * cos - y * sin, y: x * sin + y * cos, z });

    const up = toScreen(gravity);
    onSample({
      linear: toScreen(linear),
      down: { x: -up.x, y: -up.y, z: -up.z },
      time: event.timeStamp,
    });
  };

  window.addEventListener('devicemotion', handle);
  return () => window.removeEventListener('devicemotion', handle);
}

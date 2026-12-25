// Detecta cada sacudida del celular (m/s², sin gravedad) para mover la imagen al
// mismo tiempo. El sonido no pasa por aquí: lo simula jingles.js con el movimiento
// completo.
//
// En una pandereta real las sonajas suenan cuando la mano frena o cambia de
// dirección, es decir, en cada pico de aceleración: un ida y vuelta da dos
// golpes. No se espera a que el pico termine, porque ese retraso se nota.

const THRESHOLD = 5.2; // por debajo de esto es solo sostener o caminar
const FULL_FORCE = 30; // aceleración que ya se considera agitar con todo
const MIN_GAP = 72; // ms mínimos entre golpes
const MAX_RISE = 42; // ms máximos de espera desde que se cruza el umbral

export function createShakeDetector() {
  let previous = 0;
  let rising = false;
  let armed = true;
  let riseStart = 0;
  let peak = 0;
  let peakVector = [0, 0, 0];
  let lastPeak = 0;
  let lastVector = [0, 0, 0];
  let lastHit = -Infinity;

  // Devuelve la fuerza de la sacudida, de 0 a 1, o null si no hubo
  return function push(x, y, z, time) {
    const magnitude = Math.hypot(x, y, z);
    let force = null;

    if (!rising && !armed) {
      const reversed = x * lastVector[0] + y * lastVector[1] + z * lastVector[2] < 0;
      if (reversed || magnitude < lastPeak * 0.5) armed = true;
    }

    if (!rising && armed && magnitude > THRESHOLD && magnitude > previous) {
      rising = true;
      riseStart = time;
      peak = magnitude;
      peakVector = [x, y, z];
    } else if (rising) {
      if (magnitude > peak) {
        peak = magnitude;
        peakVector = [x, y, z];
      }
      const slowing = magnitude < peak * 0.96;
      if (slowing || time - riseStart >= MAX_RISE) {
        rising = false;
        armed = false;
        lastPeak = peak;
        lastVector = peakVector;
        if (time - lastHit >= MIN_GAP) {
          lastHit = time;
          const reach = Math.min(1, (peak - THRESHOLD) / (FULL_FORCE - THRESHOLD));
          force = Math.max(0.08, Math.pow(reach, 0.72));
        }
      }
    }

    previous = magnitude;
    return force;
  };
}

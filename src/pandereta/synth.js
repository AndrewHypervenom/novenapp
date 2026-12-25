// Síntesis del sonido de la pandereta. No usa grabaciones: cada par de sonajas
// se modela como un conjunto de modos metálicos inarmónicos, y cada agite es una
// ráfaga de choques y rebotes entre los siete pares.

import { createRandom } from '../lib/random';

const TAU = Math.PI * 2;
const JINGLES = 7;
const MODES = 20;
const GRAIN_SECONDS = 0.24;

const times = (count, make) => Array.from({ length: count }, (_, index) => make(index));

const spread = (random, center, width) => center + (random() + random() - 1) * width;

function createJingle(random) {
  const base = 2900 + random() * 900;
  return times(MODES, (k) => {
    const frequency = base * Math.pow(15800 / base, (k + random() * 0.85) / MODES);
    // La energía de unas sonajas de latón se concentra alrededor de los 7-8 kHz
    const presence = Math.exp(-((Math.log2(frequency / 7800) / 0.8) ** 2));
    return {
      frequency,
      gain: presence * (0.45 + random() * 0.9),
      decay: 0.052 * Math.pow(5000 / frequency, 0.7) * (0.6 + random() * 0.9),
    };
  });
}

// Un solo choque entre las dos sonajas de un par
function renderGrain(jingle, brightness, sampleRate, random) {
  const samples = new Float32Array(Math.floor(GRAIN_SECONDS * sampleRate));

  for (const mode of jingle) {
    const omega = (TAU * mode.frequency) / sampleRate;
    if (omega >= Math.PI * 0.96) continue;
    const radius = Math.exp(-1 / (mode.decay * sampleRate));
    const tilt = Math.pow(mode.frequency / 7000, brightness);
    const amplitude = mode.gain * tilt * (0.4 + random() * 1.1) * (random() < 0.5 ? -1 : 1);
    const a1 = 2 * radius * Math.cos(omega);
    const a2 = -radius * radius;
    let y1 = amplitude * Math.sin(omega);
    let y2 = 0;
    for (let n = 0; n < samples.length; n++) {
      const y = a1 * y1 + a2 * y2;
      samples[n] += y;
      y2 = y1;
      y1 = y;
    }
  }

  // Chasquido del contacto entre los platillos
  const click = Math.floor(0.004 * sampleRate);
  let previous = 0;
  for (let n = 0; n < click; n++) {
    const noise = random() * 2 - 1;
    samples[n] += (noise - previous) * 1.6 * Math.exp(-n / (click * 0.28));
    previous = noise;
  }

  return normalize(samples, 1);
}

function normalize(samples, peak) {
  let max = 0;
  for (let n = 0; n < samples.length; n++) max = Math.max(max, Math.abs(samples[n]));
  const scale = max > 0 ? peak / max : 0;
  for (let n = 0; n < samples.length; n++) samples[n] *= scale;
  return samples;
}

// Satura con suavidad para que se oiga fuerte en un parlante de celular
function master(samples, sampleRate, { drive, peak }) {
  normalize(samples, 1);
  const ceiling = Math.tanh(drive);
  for (let n = 0; n < samples.length; n++) samples[n] = Math.tanh(samples[n] * drive) / ceiling;
  normalize(samples, peak);

  let end = samples.length;
  while (end > 1 && Math.abs(samples[end - 1]) < 0.0012) end--;
  const trimmed = samples.slice(0, end);
  const fade = Math.min(end, Math.floor(0.012 * sampleRate));
  for (let n = 0; n < fade; n++) trimmed[end - 1 - n] *= n / fade;
  return trimmed;
}

function mix(target, source, seconds, gain, sampleRate) {
  const offset = Math.max(0, Math.floor(seconds * sampleRate));
  const length = Math.min(source.length, target.length - offset);
  for (let n = 0; n < length; n++) target[offset + n] += source[n] * gain;
}

function addJingles(target, kit, { force, delay = 0, gain = 1 }) {
  const { grains, random, sampleRate } = kit;
  grains.forEach((grain) => {
    if (force < 0.5 && random() > 0.45 + force) return;
    let time = delay + Math.max(0, spread(random, 0.007 + (1 - force) * 0.014, 0.006 + (1 - force) * 0.014));
    let amplitude = 0.55 + random() * 0.7;
    let gap = 0.018 + random() * 0.02;
    const bounces = 2 + Math.round(force * 2.4 + random());
    for (let bounce = 0; bounce < bounces; bounce++) {
      const bank = amplitude * force > 0.32 ? grain.bright : grain.warm;
      mix(target, bank[Math.floor(random() * bank.length)], time, amplitude * gain, sampleRate);
      time += gap * (0.75 + random() * 0.5);
      gap *= 0.74;
      amplitude *= 0.34 + random() * 0.22;
    }
  });
}

// Parche: modos de una membrana circular con una caída de tono muy corta
function addMembrane(target, kit, { frequency, gain }) {
  const { random, sampleRate } = kit;
  [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5].forEach((ratio, k) => {
    const decay = 0.085 / (1 + k * 0.35);
    const amplitude = (gain / (1 + k * 0.28)) * (0.75 + random() * 0.5);
    let phase = 0;
    for (let n = 0; n < target.length; n++) {
      const t = n / sampleRate;
      phase += (TAU * frequency * ratio * (1 + 0.14 * Math.exp(-t / 0.016))) / sampleRate;
      target[n] += Math.sin(phase) * amplitude * Math.exp(-t / decay);
    }
  });

  // Palmada
  let low = 0;
  let band = 0;
  const slap = Math.floor(0.05 * sampleRate);
  for (let n = 0; n < slap; n++) {
    const noise = random() * 2 - 1;
    low += 0.32 * (noise - low);
    band += 0.09 * (low - band);
    target[n] += (low - band) * gain * 2.6 * Math.exp(-n / (0.0085 * sampleRate));
  }
}

function addWoodClick(target, kit, gain) {
  const { random, sampleRate } = kit;
  [920, 1480, 2350].forEach((frequency, k) => {
    const omega = (TAU * frequency * (0.98 + random() * 0.04)) / sampleRate;
    for (let n = 0; n < 0.06 * sampleRate; n++) {
      target[n] += (Math.sin(omega * n) * gain * Math.exp(-n / (0.011 * sampleRate))) / (1 + k * 0.4);
    }
  });
}

export function renderPandereta(sampleRate = 44100, seed = 1624) {
  const random = createRandom(seed);
  const grains = times(JINGLES, () => {
    const jingle = createJingle(random);
    return {
      bright: times(3, () => renderGrain(jingle, 0.55, sampleRate, random)),
      warm: times(2, () => renderGrain(jingle, -0.7, sampleRate, random)),
    };
  });
  const kit = { grains, random, sampleRate };
  const blank = (seconds) => new Float32Array(Math.floor(seconds * sampleRate));

  const shake = (force) => {
    const samples = blank(0.4);
    addJingles(samples, kit, { force });
    return master(samples, sampleRate, { drive: 1.25 + force * 0.6, peak: 0.94 });
  };

  return {
    soft: times(5, () => shake(0.28)),
    medium: times(6, () => shake(0.62)),
    hard: times(6, () => shake(1)),
    // Tintineo suelto, para los movimientos que no llegan a ser un agite
    rattle: times(8, (index) => {
      const samples = blank(0.3);
      const { warm } = grains[index % JINGLES];
      mix(samples, warm[index % warm.length], 0, 1, sampleRate);
      mix(samples, warm[(index + 1) % warm.length], 0.018 + random() * 0.02, 0.45, sampleRate);
      return master(samples, sampleRate, { drive: 1.2, peak: 0.8 });
    }),
    hit: times(5, () => {
      const samples = blank(0.55);
      addMembrane(samples, kit, { frequency: 305 + random() * 18, gain: 0.62 });
      addJingles(samples, kit, { force: 0.95, delay: 0.002, gain: 0.95 });
      return master(samples, sampleRate, { drive: 1.9, peak: 0.96 });
    }),
    rim: times(4, () => {
      const samples = blank(0.48);
      addWoodClick(samples, kit, 0.9);
      addJingles(samples, kit, { force: 0.7, delay: 0.002, gain: 0.8 });
      return master(samples, sampleRate, { drive: 1.8, peak: 0.94 });
    }),
  };
}

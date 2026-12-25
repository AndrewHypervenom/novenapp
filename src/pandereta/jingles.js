// El sonido de la pandereta. No usa grabaciones: simula las sonajas.
//
// Cada sonaja es un disco suelto entre dos topes. Al agitar, la inercia lo lanza
// de un lado a otro, y cada choque hace vibrar las notas de su metal. Por eso no
// hay dos sacudidas iguales y, al agitar rápido, los choques se funden en un
// brillo continuo que late con la mano en vez de sonar como golpes sueltos.
//
// Las notas, su nivel y lo que tardan en apagarse se midieron en las panderetas
// reales que grabó la Universidad de Iowa (theremin.music.uiowa.edu).

import { createRandom } from '../lib/random';

const TAU = Math.PI * 2;
export const BLOCK = 128; // muestras por bloque: lo que pide el navegador cada vez
const STEP = 16; // muestras entre cálculos del movimiento (un tercio de milisegundo)
const TAIL = 0.006; // segundos que alcanza a durar un golpe que empieza en este bloque
const NAP = 2.4; // segundos sin movimiento para dejar de calcular y ahorrar batería

// Notas: frecuencia, volumen y segundos que tardan en apagarse
const METAL = [
  { hz: 4260, level: 0.72, ring: 0.5 },
  { hz: 4760, level: 0.9, ring: 0.6 },
  { hz: 6030, level: 1, ring: 0.66 },
  { hz: 7720, level: 0.8, ring: 0.58 },
  { hz: 8800, level: 0.86, ring: 0.7 },
  { hz: 10470, level: 0.86, ring: 0.6 },
  { hz: 14750, level: 0.5, ring: 0.6 },
];
// Notas débiles y sueltas entre los grupos: sin ellas suena a campanita, no a metal
const STRAY = { count: 8, from: 2300, to: 16500, level: 0.62, ring: 0.12 };
const WOOD = [
  { hz: 830, level: 0.7, ring: 0.14 },
  { hz: 1180, level: 0.45, ring: 0.1 },
  { hz: 1590, level: 0.85, ring: 0.13 },
  { hz: 2320, level: 0.5, ring: 0.1 },
];
const SKIN = [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.5].map((ratio, index) => ({
  hz: 296 * ratio,
  level: 1 / (1 + index * 0.16),
  ring: 0.36 / (1 + index * 0.22),
  spot: index * 0.24, // la nota principal manda en el centro; las otras, hacia el borde
}));

// Las sonajas
const DISCS = 14; // siete pares, los mismos que se ven en la pandereta
const GAP = { from: 0.0005, to: 0.002 }; // metros libres entre topes
const BOUNCE = { from: 0.35, to: 0.65 }; // velocidad que conserva al rebotar
const STICK = 6; // m/s² que hacen falta, como mucho, para despegar una sonaja quieta
const GRIP = 0.15; // cuánto apaga el metal estar apretado contra el tope

// La mano
const QUIET = 3; // m/s² que no alcanzan a mover las sonajas: sostener, caminar
const HARD = 48; // m/s² desde los que agitar más duro ya no cambia nada
const LEAD = 0.012; // segundos que se adelanta el movimiento, para sonar a tiempo
const STALE = 0.06; // segundos sin lecturas para dar por quieta la mano

// La mezcla
const DRIVE = 0.58; // fuerza con que un choque hace vibrar el metal
const RUB = 0.7; // roce de los bordes en cada choque
const AIR = 0.1; // lo que queda sonando entre las notas
const THUMP = 1.4; // parche
const PEAKS = 1.8; // cuánto se dejan pasar los picos antes de redondearlos
const RELEASE = 0.02; // qué tan rápido se recupera el volumen después de un pico
const CEILING = 0.94;

const still = () => ({ x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, age: 1 });
const between = ({ from, to }, random) => from + random() * (to - from);

// Notas que vibran y se apagan solas (resonadores de dos polos). Se empujan con
// dos señales, para que cada choque despierte unas notas más que otras según el
// punto donde cae.
class Notes {
  constructor(notes, sampleRate, random) {
    const audible = notes.filter(({ hz }) => hz < sampleRate * 0.46);
    while (audible.length % 4) audible.push({ hz: 1000, level: 0, ring: 0.1 });
    const list = (read) => Float64Array.from(audible, read);
    const angle = ({ hz }) => (TAU * hz) / sampleRate;
    const fade = ({ ring }) => Math.exp(-6.908 / (ring * sampleRate));
    const spot = list((note) => note.spot ?? random() * TAU);

    this.count = audible.length;
    this.a1 = list((note) => 2 * fade(note) * Math.cos(angle(note)));
    this.a2 = list((note) => -(fade(note) ** 2));
    this.gainU = list((note, i) => note.level * Math.sin(angle(note)) * Math.cos(spot[i]));
    this.gainV = list((note, i) => note.level * Math.sin(angle(note)) * Math.sin(spot[i]));
    this.y1 = new Float64Array(this.count);
    this.y2 = new Float64Array(this.count);
    this.tail = Math.ceil(TAIL * sampleRate);
    this.u = new Float64Array(BLOCK + this.tail);
    this.v = new Float64Array(BLOCK + this.tail);
    this.first = BLOCK; // entre qué muestras hay choques pendientes
    this.last = 0;
    const longest = Math.max(...audible.map(({ ring }) => ring));
    this.life = Math.ceil((1.6 * longest * sampleRate) / BLOCK);
    this.alive = 0; // bloques que les quedan antes de apagarse del todo
  }

  // Un contacto de `width` muestras: entre más corto, más brillante
  push(at, amount, width, spot) {
    const first = Math.ceil(at);
    const last = Math.min(BLOCK + this.tail - 1, Math.floor(at + width));
    const u = (Math.cos(spot) * 2 * amount) / width;
    const v = (Math.sin(spot) * 2 * amount) / width;
    for (let n = first; n <= last; n++) {
      const shape = Math.sin((Math.PI * (n - at)) / width) ** 2;
      this.u[n] += u * shape;
      this.v[n] += v * shape;
    }
    this.first = Math.min(this.first, first);
    this.last = Math.max(this.last, last + 1);
    this.alive = this.life;
  }

  silence() {
    [this.y1, this.y2, this.u, this.v].forEach((list) => list.fill(0));
    this.first = BLOCK;
    this.last = 0;
    this.alive = 0;
  }

  damp(factor) {
    for (let m = 0; m < this.count; m++) {
      this.y1[m] *= factor;
      this.y2[m] *= factor;
    }
  }

  // Suma sus notas a `out`
  render(out) {
    this.alive -= 1;
    if (this.alive === 0) this.silence();
    const { u, v } = this;
    const first = Math.min(BLOCK, this.first - (this.first % 2));
    const last = Math.min(BLOCK, this.last + (this.last % 2));
    if (last === 0 || first === BLOCK) {
      this.ring(out, 0, BLOCK);
    } else {
      this.ring(out, 0, first);
      this.excite(out, first, last);
      this.ring(out, last, BLOCK);
    }

    if (this.last === 0) return;
    u.copyWithin(0, BLOCK).fill(0, this.tail);
    v.copyWithin(0, BLOCK).fill(0, this.tail);
    this.last = Math.max(0, this.last - BLOCK);
    this.first = this.last > 0 ? Math.max(0, this.first - BLOCK) : BLOCK;
  }

  // El tramo de un choque, nota por nota
  excite(out, from, to) {
    const { a1, a2, gainU, gainV, y1, y2, u, v, count } = this;
    for (let m = 0; m < count; m++) {
      for (let n = from; n < to; n++) {
        const y = a1[m] * y1[m] + a2[m] * y2[m] + gainU[m] * u[n] + gainV[m] * v[n];
        y2[m] = y1[m];
        y1[m] = y;
        out[n] += y;
      }
    }
  }

  // El resto del tiempo solo se apagan. Es el corazón del cálculo, se repite millones
  // de veces por segundo: van cuatro notas por vuelta, que el procesador hace casi en
  // el tiempo de una, y nada se crea en memoria. Sin esto, un celular modesto la
  // entrecorta.
  ring(out, from, to) {
    const { a1, a2, y1, y2, count } = this;
    for (let m = 0; m < count; m += 4) {
      const a = a1[m], b = a1[m + 1], c = a1[m + 2], d = a1[m + 3];
      const e = a2[m], f = a2[m + 1], g = a2[m + 2], h = a2[m + 3];
      let p = y1[m], q = y1[m + 1], r = y1[m + 2], s = y1[m + 3];
      let w = y2[m], x = y2[m + 1], y = y2[m + 2], z = y2[m + 3];
      for (let n = from; n < to; n += 2) {
        w = a * p + e * w;
        x = b * q + f * x;
        y = c * r + g * y;
        z = d * s + h * z;
        out[n] += w + x + y + z;
        p = a * w + e * p;
        q = b * x + f * q;
        r = c * y + g * r;
        s = d * z + h * s;
        out[n + 1] += p + q + r + s;
      }
      y1[m] = p; y1[m + 1] = q; y1[m + 2] = r; y1[m + 3] = s;
      y2[m] = w; y2[m + 1] = x; y2[m + 2] = y; y2[m + 3] = z;
    }
  }
}

function createDisc(index, sampleRate, random) {
  // Ningún disco sale idéntico a otro: varía el tamaño, y cada nota se parte en dos
  // muy cercanas que se cruzan entre sí. De ahí viene el centelleo del metal.
  const size = 1 + (random() - 0.5) * 0.062;
  const notes = METAL.flatMap(({ hz, level, ring }) => {
    const center = hz * size * (1 + (random() - 0.5) * 0.014);
    const split = 1 + 0.0007 + random() * 0.0032;
    return [center, center * split].map((note) => ({
      hz: note,
      level: level * (0.6 + random() * 0.8),
      ring: ring * (0.75 + random() * 0.5),
    }));
  });
  for (let i = 0; i < STRAY.count; i++) {
    notes.push({
      hz: STRAY.from * Math.pow(STRAY.to / STRAY.from, random()),
      level: STRAY.level * (0.4 + random() * 1.2),
      ring: STRAY.ring * (0.5 + random()),
    });
  }

  // Direcciones repartidas por igual: suena parecido se agite como se agite
  const height = 1 - (index + 0.5) / DISCS;
  const turn = index * 2.39996;
  const across = Math.sqrt(1 - height * height);
  const gap = between(GAP, random);
  const side = index % 2 ? 1 : -1; // hacia dónde cae cuando nadie la mueve
  const pan = Math.PI / 4 + Math.sin((TAU * index) / DISCS) * 0.42;

  return {
    notes: new Notes(notes, sampleRate, random),
    direction: [Math.cos(turn) * across, Math.sin(turn) * across, height],
    gap,
    bounce: between(BOUNCE, random),
    weight: (0.8 + random() * 1.7) * side,
    left: Math.cos(pan),
    right: Math.sin(pan),
    position: gap * side,
    velocity: 0,
    hold: 0, // fuerza que la mantiene pegada al tope
    pressed: 0, // cuánto lleva apretada en este bloque
  };
}

// Recta hasta 0,6 y luego una curva que nunca pasa del techo
function soften(value) {
  const size = Math.abs(value);
  if (size <= 0.6) return value;
  const over = (size - 0.6) / (CEILING - 0.6);
  return Math.sign(value) * (0.6 + (CEILING - 0.6) * Math.tanh(over));
}

export class Jingles {
  constructor(sampleRate, seed = 1624) {
    this.sampleRate = sampleRate;
    this.random = createRandom(seed);
    this.discs = Array.from({ length: DISCS }, (_, i) => createDisc(i, sampleRate, this.random));
    this.wood = new Notes(WOOD, sampleRate, this.random);
    this.skin = new Notes(SKIN, sampleRate, this.random);

    // Se pueden mover a la vez: el celular en la mano y el dedo sobre la pantalla
    this.hands = { phone: still(), finger: still() };
    this.both = Object.values(this.hands);
    this.axis = [1, 0, 0]; // hacia dónde va y viene la mano
    this.nap = Math.ceil((NAP * sampleRate) / BLOCK);
    this.awake = 0; // bloques que faltan para poder descansar

    const stereo = () => [new Float64Array(BLOCK), new Float64Array(BLOCK)];
    this.voice = new Float64Array(BLOCK);
    this.next = stereo();
    this.ready = stereo();
    this.rub = [0, 0];
    this.air = [0, 0];
    this.noise = [0, 0];
    this.gain = 1;
    this.readyPeak = 0;
  }

  // Ensaya en silencio, para que el navegador optimice el cálculo antes de que suene
  // de verdad: así el primer golpe no se entrecorta en un celular lento
  rehearse() {
    const mute = new Float32Array(BLOCK);
    const start = Date.now();
    for (let i = 0; i < 400 && Date.now() - start < 150; i++) {
      if (i % 40 === 0) this.strike('head', 1);
      this.move('phone', i % 24 < 12 ? 20 : -20, 0, 0, 1 / 60);
      this.render(mute, mute);
    }
    this.hands.phone.age = 1;
    this.rest();
  }

  // Nueva lectura del movimiento, en m/s² y sin gravedad. El sensor solo da 60 por
  // segundo, así que entre una y otra se sigue la tendencia: sin eso los cambios de
  // dirección llegarían tarde y a destiempo, y al agitar rápido se pierde el ritmo.
  move(name, x, y, z, seconds) {
    const strength = Math.hypot(x, y, z);
    if (!Number.isFinite(strength)) return; // un dato dañado la dejaría muda
    const { axis } = this;
    const hand = this.hands[name];
    const follows = hand.age < STALE && seconds > 0;
    const rate = follows ? 1 / Math.min(0.05, Math.max(0.008, seconds)) : 0;
    const slope = { dx: (x - hand.x) * rate, dy: (y - hand.y) * rate, dz: (z - hand.z) * rate };
    Object.assign(hand, slope, { x, y, z, age: 0 });

    if (strength < QUIET) return;
    this.awake = this.nap;

    // El eje del vaivén se aprende de los movimientos fuertes
    const trust = Math.min(0.5, strength / 60);
    const side = x * axis[0] + y * axis[1] + z * axis[2] < 0 ? -1 : 1;
    const blend = [x, y, z].map((v, i) => axis[i] * (1 - trust) + ((side * v) / strength) * trust);
    const length = Math.hypot(...blend);
    this.axis = blend.map((v) => v / length);
  }

  // Un toque con la mano en el parche ('head') o en el aro ('rim'). `edge` va de 0
  // en el centro a 1 en el borde. El golpe sacude todas las sonajas a la vez y casi
  // no rebotan: un "tac" claro que deja el metal brillando.
  strike(zone, force, edge = 0) {
    const { random, sampleRate } = this;
    const head = zone === 'head';
    this.awake = this.nap;
    if (head) this.skin.push(1, THUMP * force, 0.0016 * sampleRate, edge * 1.1);
    this.wood.push(1, (head ? 0.5 : 1.2) * force, 0.0003 * sampleRate, random() * TAU);
    this.discs.forEach((disc) => {
      const speed = force * (0.55 + random() * 0.6);
      this.clash(disc, random() * random() * 0.004 * sampleRate, speed * 0.3);
      disc.velocity = speed * 0.1 * (disc.position > 0 ? -1 : 1);
      disc.hold = 0;
    });
  }

  // Una sonaja choca a `speed` m/s: vibra su metal y algo de la madera del aro
  clash(disc, at, speed) {
    const { random, sampleRate } = this;
    const amount = DRIVE * Math.pow(speed, 1.12) * (0.7 + random() * 0.6);
    // Un choque fuerte dura menos y por eso suena más brillante
    const width = Math.max(1.6, (0.00003 + 0.00004 / (1 + speed * 7)) * sampleRate);
    disc.notes.push(at, amount, width, random() * TAU);
    this.wood.push(at, amount * 0.5, 0.00025 * sampleRate, random() * TAU);
    [disc.left, disc.right].forEach((gain, side) => {
      this.rub[side] += amount * gain * RUB;
      this.air[side] += amount * gain * AIR;
    });
  }

  // Desliza cada sonaja dentro de su espacio y detecta los choques
  slide() {
    const { discs, both, axis, random, sampleRate } = this;
    const dt = STEP / sampleRate;
    for (let step = 0; step < BLOCK; step += STEP) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (const hand of both) {
        hand.age += dt;
        if (hand.age > STALE) continue;
        const ahead = Math.min(hand.age, 0.018) + LEAD;
        x += hand.x + hand.dx * ahead;
        y += hand.y + hand.dy * ahead;
        z += hand.z + hand.dz * ahead;
      }
      const strength = Math.sqrt(x * x + y * y + z * z);
      const pull = strength > QUIET ? Math.min(HARD, strength - QUIET) / strength : 0;
      const swing = x * axis[0] + y * axis[1] + z * axis[2];

      for (const disc of discs) {
        // Todas siguen el vaivén, y cada una siente además su propia dirección
        const [dx, dy, dz] = disc.direction;
        const push = -pull * (0.86 * swing + 0.5 * (x * dx + y * dy + z * dz));
        const force = push + disc.weight;

        if (disc.hold > 0) {
          if (force * disc.position >= 0 || Math.abs(force) < disc.hold) {
            disc.pressed += Math.abs(push) * dt;
            continue;
          }
          disc.hold = 0;
        }

        disc.velocity += force * dt;
        disc.position += disc.velocity * dt;
        if (Math.abs(disc.position) < disc.gap) continue;

        disc.position = Math.sign(disc.position) * disc.gap;
        const speed = Math.abs(disc.velocity);
        if (speed > 0.022) {
          this.clash(disc, step + random() * STEP, speed);
          disc.velocity *= -disc.bounce * (0.7 + random() * 0.6);
        } else {
          // Se queda quieta. Cada vez se despega con una fuerza distinta: por eso las
          // sonajas nunca caen todas juntas, igual que en una pandereta de verdad.
          disc.velocity = 0;
          disc.hold = 0.01 + random() * STICK;
        }
      }
    }
  }

  // Llena un bloque de BLOCK muestras por canal
  render(left, right) {
    if (this.awake <= 0) {
      left.fill(0);
      right.fill(0);
      return;
    }
    this.awake -= 1;
    this.slide();

    this.next[0].fill(0);
    this.next[1].fill(0);
    for (const disc of this.discs) {
      // Apretada contra el tope vibra menos: al agitar duro el sonido se recoge y se
      // entiende el ritmo; al soltar, queda brillando
      if (disc.pressed > 0) disc.notes.damp(Math.exp(-disc.pressed * GRIP));
      disc.pressed = 0;
      this.mix(disc.notes, disc.left, disc.right);
    }
    this.mix(this.wood, 0.7, 0.7);
    this.mix(this.skin, 0.7, 0.7);
    this.hiss(0);
    this.hiss(1);
    this.master(left, right);

    if (this.awake === 0) this.rest();
  }

  mix(notes, gainLeft, gainRight) {
    if (notes.alive === 0) return;
    const { voice } = this;
    const [left, right] = this.next;
    voice.fill(0);
    notes.render(voice);
    for (let n = 0; n < BLOCK; n++) {
      left[n] += voice[n] * gainLeft;
      right[n] += voice[n] * gainRight;
    }
  }

  // Lo que en el metal real no alcanza a ser nota: un roce muy corto en cada choque
  // y un aire que se queda sonando
  hiss(side) {
    const { random, sampleRate } = this;
    const channel = this.next[side];
    const rubFade = Math.exp(-1 / (0.009 * sampleRate));
    const airFade = Math.exp(-1 / (0.085 * sampleRate));
    let rub = this.rub[side];
    let air = this.air[side];
    let previous = this.noise[side];
    for (let n = 0; n < BLOCK; n++) {
      const noise = random() * 2 - 1;
      channel[n] += (noise - previous * 0.5) * (rub + air);
      previous = noise;
      rub *= rubFade;
      air *= airFade;
    }
    this.rub[side] = rub;
    this.air[side] = air;
    this.noise[side] = previous;
  }

  // Cuida el volumen con un bloque de anticipación: baja antes de que llegue el pico
  // y vuelve despacio. Los picos más cortos se redondean: no se oye, y así suena más
  // fuerte en el parlante de un celular.
  master(left, right) {
    const [nextLeft, nextRight] = this.next;
    const [readyLeft, readyRight] = this.ready;
    let peak = 0;
    for (let n = 0; n < BLOCK; n++) peak = Math.max(peak, Math.abs(nextLeft[n]), Math.abs(nextRight[n]));

    const recovered = this.gain + (1 - this.gain) * RELEASE;
    const target = Math.min(recovered, PEAKS / Math.max(PEAKS, peak, this.readyPeak));
    const ramp = (target - this.gain) / BLOCK;
    for (let n = 0; n < BLOCK; n++) {
      const gain = this.gain + ramp * (n + 1);
      left[n] = soften(readyLeft[n] * gain);
      right[n] = soften(readyRight[n] * gain);
    }

    this.gain = target;
    this.readyPeak = peak;
    [this.ready, this.next] = [this.next, this.ready];
  }

  // Silencio inmediato, con las sonajas ya acomodadas para que no suenen al volver
  rest() {
    for (const disc of this.discs) {
      disc.notes.silence();
      disc.position = Math.sign(disc.weight) * disc.gap;
      disc.velocity = 0;
    }
    this.wood.silence();
    this.skin.silence();
    [this.rub, this.air, ...this.ready].forEach((list) => list.fill(0));
    this.readyPeak = 0;
    this.gain = 1;
    this.awake = 0;
  }
}

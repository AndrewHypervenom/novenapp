import { isIOS } from './platform';
import workletUrl from './pandereta.worklet.js?worker&url';

function silentWav() {
  const header = new Uint8Array(44 + 800).fill(128, 44);
  const view = new DataView(header.buffer);
  const write = (offset, text) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  write(0, 'RIFF');
  view.setUint32(4, 36 + 800, true);
  write(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  write(36, 'data');
  view.setUint32(40, 800, true);
  return URL.createObjectURL(new Blob([header], { type: 'audio/wav' }));
}

class PanderetaAudio {
  context = null;
  engine = null;
  order = null; // le da órdenes a la simulación: ver los métodos de Jingles
  lastMove = {};
  silentPlayer = null;

  // Descarga la simulación antes del primer toque, para que suene de una
  load() {
    fetch(workletUrl).catch(() => {});
  }

  // Los navegadores solo permiten sonido desde un toque del usuario
  async unlock() {
    if (!this.context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return false;
      this.context = new Context({ latencyHint: 'interactive' });
    }

    this.playThroughSilentSwitch();
    const resumed = this.context.state === 'running' ? null : this.context.resume();
    this.engine ??= this.inWorklet()
      .catch(() => this.inPage())
      .catch((error) => {
        this.engine = null; // falló la red: el siguiente toque lo vuelve a intentar
        throw error;
      });
    this.order = await this.engine;
    await resumed;
    return this.context.state === 'running';
  }

  async inWorklet() {
    await this.context.audioWorklet.addModule(workletUrl);
    const node = new AudioWorkletNode(this.context, 'pandereta', { numberOfInputs: 0, outputChannelCount: [2] });
    node.connect(this.context.destination);
    return (...order) => node.port.postMessage(order);
  }

  // Navegadores viejos, o la página abierta sin https: la misma simulación sin hilo aparte
  async inPage() {
    const { Jingles, BLOCK } = await import('./jingles');
    const jingles = new Jingles(this.context.sampleRate);
    jingles.rehearse();
    const node = this.context.createScriptProcessor(512, 0, 2);
    node.onaudioprocess = ({ outputBuffer }) => {
      const [left, right] = [0, 1].map((side) => outputBuffer.getChannelData(side));
      for (let n = 0; n < left.length; n += BLOCK) {
        jingles.render(left.subarray(n, n + BLOCK), right.subarray(n, n + BLOCK));
      }
    };
    node.connect(this.context.destination);
    this.node = node; // si nadie lo guarda, el navegador lo borra y se calla
    return (action, ...values) => jingles[action](...values);
  }

  // En iPhone, el interruptor de silencio también calla las páginas web.
  // Declararse como reproductor (o hacer sonar un audio vacío) lo evita.
  playThroughSilentSwitch() {
    if (navigator.audioSession) {
      navigator.audioSession.type = 'playback';
    } else if (isIOS && !this.silentPlayer) {
      this.silentPlayer = new Audio(silentWav());
      this.silentPlayer.loop = true;
      this.silentPlayer.play().catch(() => {
        this.silentPlayer = null;
      });
    }
  }

  // Una llamada o bloquear el celular suspende el audio
  resume() {
    if (!this.context) return;
    this.playThroughSilentSwitch();
    if (this.context.state !== 'running') this.context.resume().catch(() => {});
  }

  stop() {
    this.silentPlayer?.pause();
    this.silentPlayer = null;
    this.order?.('rest');
    this.context?.suspend().catch(() => {});
  }

  tell(...order) {
    if (this.context?.state === 'running') this.order?.(...order);
  }

  // Mueve las sonajas con la fuerza de `hand`: 'phone' (m/s² del sensor) o 'finger'
  move(hand, { x, y, z }, time) {
    const seconds = (time - (this.lastMove[hand] ?? 0)) / 1000;
    this.lastMove[hand] = time;
    this.tell('move', hand, x, y, z, seconds);
  }

  strike({ zone, x, y }, force) {
    this.tell('strike', zone, force, Math.min(1, Math.hypot(x, y)));
  }
}

export const panderetaAudio = new PanderetaAudio();

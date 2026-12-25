import { isIOS } from './platform';

const SAMPLE_RATE = 44100;

// Curva de saturación suave: deja sumar muchos golpes sin que el parlante se rompa
function softClip() {
  const curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6);
  }
  return curve;
}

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
  output = null;
  banks = null;
  samples = null;
  last = {};
  silentPlayer = null;

  // Prepara los sonidos sin bloquear la pantalla. Se puede llamar antes de tocar.
  load() {
    this.samples ??= this.synthesize().catch((error) => {
      this.samples = null; // falló la red: el siguiente toque lo vuelve a intentar
      throw error;
    });
    return this.samples;
  }

  synthesize() {
    return new Promise((resolve, reject) => {
      const inPage = () =>
        import('./synth').then(({ renderPandereta }) => resolve(renderPandereta(SAMPLE_RATE)), reject);
      try {
        const worker = new Worker(new URL('./synth.worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => {
          resolve(data);
          worker.terminate();
        };
        worker.onerror = () => {
          worker.terminate();
          inPage();
        };
        worker.postMessage({ sampleRate: SAMPLE_RATE });
      } catch {
        inPage();
      }
    });
  }

  // Los navegadores solo permiten sonido desde un toque del usuario
  async unlock() {
    if (!this.context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return false;
      this.context = new Context({ latencyHint: 'interactive' });

      const shaper = this.context.createWaveShaper();
      shaper.curve = softClip();
      this.output = this.context.createGain();
      this.output.gain.value = 1.15;
      this.output.connect(shaper).connect(this.context.destination);
    }

    this.playThroughSilentSwitch();
    const resumed = this.context.state === 'running' ? null : this.context.resume();
    const samples = await this.load();
    this.banks ??= Object.fromEntries(
      Object.entries(samples).map(([name, list]) => [
        name,
        list.map((data) => {
          const buffer = this.context.createBuffer(1, data.length, SAMPLE_RATE);
          buffer.copyToChannel(data, 0);
          return buffer;
        }),
      ]),
    );
    await resumed;
    return this.context.state === 'running';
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
    this.context?.suspend().catch(() => {});
  }

  play(name, gain, pan = 0) {
    if (!this.banks || this.context.state !== 'running') return;
    const bank = this.banks[name];
    // Nunca la misma toma dos veces seguidas: ahí es donde se nota lo artificial
    let index = Math.floor(Math.random() * bank.length);
    if (index === this.last[name]) index = (index + 1) % bank.length;
    this.last[name] = index;

    const source = this.context.createBufferSource();
    source.buffer = bank[index];
    source.playbackRate.value = 0.97 + Math.random() * 0.06;
    const volume = this.context.createGain();
    volume.gain.value = gain;
    source.connect(volume);
    if (this.context.createStereoPanner && pan) {
      const panner = this.context.createStereoPanner();
      panner.pan.value = pan;
      volume.connect(panner).connect(this.output);
    } else {
      volume.connect(this.output);
    }
    source.start();
  }

  shake(force, pan) {
    const bank = force < 0.32 ? 'soft' : force < 0.68 ? 'medium' : 'hard';
    this.play(bank, 0.2 + force * 0.8, pan);
  }

  rattle(force, pan) {
    this.play('rattle', force * 0.3, pan);
  }

  hit(force) {
    this.play('hit', 0.45 + force * 0.55);
  }

  rim(force, pan) {
    this.play('rim', 0.4 + force * 0.5, pan);
  }
}

export const panderetaAudio = new PanderetaAudio();

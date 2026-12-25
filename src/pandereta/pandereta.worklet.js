// La pandereta suena en el hilo de audio del navegador: así no se entrecorta
// aunque la pantalla esté ocupada dibujando.
import { Jingles } from './jingles';

class Pandereta extends AudioWorkletProcessor {
  constructor() {
    super();
    const jingles = new Jingles(sampleRate);
    jingles.rehearse();
    this.jingles = jingles;
    this.port.onmessage = ({ data: [action, ...values] }) => jingles[action](...values);
  }

  process(_, [[left, right]]) {
    this.jingles.render(left, right);
    return true;
  }
}

registerProcessor('pandereta', Pandereta);

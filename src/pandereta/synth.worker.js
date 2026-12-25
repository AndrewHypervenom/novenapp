import { renderPandereta } from './synth';

self.onmessage = ({ data }) => {
  const banks = renderPandereta(data.sampleRate);
  const buffers = Object.values(banks)
    .flat()
    .map((samples) => samples.buffer);
  self.postMessage(banks, buffers);
};

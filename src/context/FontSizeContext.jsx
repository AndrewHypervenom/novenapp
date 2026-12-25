import { createContext, useContext, useEffect, useState } from 'react';
import { readStored, store } from '../lib/storage';

const STORAGE_KEY = 'novenapp:letra';
const SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
const FontSizeContext = createContext();

function readScale() {
  const saved = Number(readStored(STORAGE_KEY));
  if (SCALES.includes(saved)) return saved;

  // Quien ya había agrandado la letra en la versión anterior la conserva
  const before = parseInt(readStored('fontSize'), 10);
  if (!before) return 1;
  return SCALES.reduce((best, scale) =>
    Math.abs(scale - before / 16) < Math.abs(best - before / 16) ? scale : best,
  );
}

export function FontSizeProvider({ children }) {
  const [scale, setScale] = useState(readScale);
  const index = SCALES.indexOf(scale);

  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', scale);
    store(STORAGE_KEY, scale);
  }, [scale]);

  const value = {
    fontSize: Math.round(scale * 100),
    canIncrease: index < SCALES.length - 1,
    canDecrease: index > 0,
    increaseFontSize: () => setScale(SCALES[Math.min(index + 1, SCALES.length - 1)]),
    decreaseFontSize: () => setScale(SCALES[Math.max(index - 1, 0)]),
  };

  return <FontSizeContext.Provider value={value}>{children}</FontSizeContext.Provider>;
}

export const useFontSize = () => useContext(FontSizeContext);

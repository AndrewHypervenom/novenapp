import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useSeason } from '../lib/season';
import { readStored, store } from '../lib/storage';

const STORAGE_KEY = 'novenapp:progreso';
const ProgressContext = createContext();

function readProgress(year) {
  const empty = { year, done: [], steps: {} };
  try {
    const saved = JSON.parse(readStored(STORAGE_KEY));
    // Cada diciembre se empieza de nuevo
    return saved?.year === year ? { ...empty, ...saved } : empty;
  } catch {
    return empty;
  }
}

export function ProgressProvider({ children }) {
  const { year } = useSeason();
  const [saved, setSaved] = useState(() => readProgress(year));
  const progress = saved.year === year ? saved : readProgress(year);

  const update = useCallback(
    (change) =>
      setSaved((current) => {
        const base = current.year === year ? current : readProgress(year);
        const next = { ...base, ...change(base) };
        store(STORAGE_KEY, JSON.stringify(next));
        return next;
      }),
    [year],
  );

  const value = useMemo(
    () => ({
      isDone: (day) => progress.done.includes(day),
      stepOf: (day) => progress.steps[day] ?? 0,
      saveStep: (day, step) => update(({ steps }) => ({ steps: { ...steps, [day]: step } })),
      complete: (day) =>
        update(({ done, steps }) => ({
          done: [...new Set([...done, day])].sort(),
          steps: { ...steps, [day]: 0 },
        })),
    }),
    [progress, update],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export const useProgress = () => useContext(ProgressContext);

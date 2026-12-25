import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { novenaOrder } from '../content/novena';
import { useProgress } from '../context/ProgressContext';

export const GOZOS_STEP = novenaOrder.indexOf('gozos');

// Lleva de un paso de la novena al siguiente. Después del último, enciende la
// vela del día y vuelve al inicio.
export function useNovenaFlow(day) {
  const navigate = useNavigate();
  const { saveStep, complete } = useProgress();

  return useCallback(
    (step) => {
      if (step >= novenaOrder.length) {
        complete(day);
        navigate('/', { state: { lit: day } });
        return;
      }
      saveStep(day, step);
      navigate(step === GOZOS_STEP ? `/gozos?dia=${day}` : `/day/${day}`, { replace: step !== GOZOS_STEP });
      window.scrollTo(0, 0);
    },
    [day, navigate, saveStep, complete],
  );
}

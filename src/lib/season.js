import { useEffect, useState } from 'react';

const TIME_ZONE = 'America/Bogota';
const FIRST_DAY = 16;
const LAST_DAY = 24;
const DAY_MS = 86_400_000;

// En qué momento de la novena estamos, siempre con la fecha de Bogotá
export function getSeason(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now);
  const read = (type) => Number(parts.find((part) => part.type === type).value);
  const [year, month, day] = [read('year'), read('month'), read('day')];
  const label = new Intl.DateTimeFormat('es-CO', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'long',
  }).format(now);

  if (month === 12 && day >= FIRST_DAY && day <= LAST_DAY) {
    return { phase: 'during', year, today: day, daysLeft: 0, label };
  }
  // Hasta Reyes se sigue viendo la novena que acaba de terminar
  if (month === 12 && day > LAST_DAY) return { phase: 'after', year, today: null, daysLeft: 0, label };
  if (month === 1 && day <= 6) return { phase: 'after', year: year - 1, today: null, daysLeft: 0, label };

  const daysLeft = Math.round((Date.UTC(year, 11, FIRST_DAY) - Date.UTC(year, month - 1, day)) / DAY_MS);
  return { phase: 'before', year, today: null, daysLeft, label };
}

// Se actualiza sola si la app quedó abierta de un día para otro
export function useSeason() {
  const [season, setSeason] = useState(() => getSeason());

  useEffect(() => {
    const refresh = () => {
      if (document.hidden) return;
      setSeason((current) => {
        const next = getSeason();
        return next.label === current.label && next.year === current.year ? current : next;
      });
    };
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return season;
}

import { useRef } from 'react';

const DISTANCE = 56;
const EDGE = 26; // borde reservado para el gesto de "atrás" del sistema

// Pasar de página deslizando el dedo, sin estorbar el desplazamiento vertical
export function useSwipe({ onNext, onPrevious }) {
  const start = useRef(null);

  return {
    onTouchStart: (event) => {
      const [touch] = event.touches;
      const fromEdge = touch.clientX < EDGE || touch.clientX > window.innerWidth - EDGE;
      start.current =
        event.touches.length === 1 && !fromEdge ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchEnd: (event) => {
      if (!start.current) return;
      const [touch] = event.changedTouches;
      const dx = touch.clientX - start.current.x;
      const dy = touch.clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) < DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      if (dx < 0) onNext();
      else onPrevious();
    },
  };
}

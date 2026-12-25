import { useEffect, useRef } from 'react';
import { createRandom } from '../../lib/random';

const TWINKLES = [
  { left: '12%', top: '9%', delay: '0s' },
  { left: '34%', top: '17%', delay: '1.4s' },
  { left: '58%', top: '7%', delay: '2.9s' },
  { left: '81%', top: '14%', delay: '0.8s' },
  { left: '91%', top: '31%', delay: '3.6s' },
  { left: '7%', top: '36%', delay: '2.2s' },
  { left: '47%', top: '27%', delay: '4.1s' },
];

// Cielo de fondo. Las estrellas se dibujan una sola vez: no gastan batería.
const Sky = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    let drawnWidth = 0;

    const draw = () => {
      const width = window.innerWidth;
      if (width === drawnWidth) return;
      drawnWidth = width;
      const height = Math.max(window.innerHeight, window.screen.height);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      ctx.scale(ratio, ratio);
      const random = createRandom(2412);
      const count = Math.min(420, Math.round((width * height) / 2600));
      for (let i = 0; i < count; i++) {
        const depth = random();
        const y = Math.pow(random(), 1.45) * height * 0.86;
        const fade = 1 - y / height;
        ctx.beginPath();
        ctx.arc(random() * width, y, 0.35 + depth * depth * 1.05, 0, Math.PI * 2);
        const tone = random() < 0.2 ? '255,226,170' : random() < 0.4 ? '176,198,255' : '255,255,255';
        ctx.fillStyle = `rgba(${tone},${(0.16 + depth * 0.7) * fade})`;
        ctx.fill();
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvasRef} />
      {TWINKLES.map(({ left, top, delay }) => (
        <span key={left} className="twinkle" style={{ left, top, animationDelay: delay }} />
      ))}
    </div>
  );
};

export default Sky;

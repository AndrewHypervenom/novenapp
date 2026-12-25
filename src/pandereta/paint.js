import { createRandom } from '../lib/random';
import { starFacets } from '../lib/star';

const LETTERING =
  'DULCE JESÚS MÍO · MI NIÑO ADORADO · VEN A NUESTRAS ALMAS · VEN, NO TARDES TANTO · ';

const LAPIS = '#1c2f7a';
const VERMILION = '#b62a1a';
const GOLD_LIGHT = '#ffe2a0';
const GOLD_DARK = '#c3872a';

// Canales de la textura de superficie: verde = aspereza, azul = metal
const SURFACE = { skin: 'rgb(0,168,0)', paint: 'rgb(0,118,0)', gold: 'rgb(0,92,150)' };

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

function circle(ctx, radius) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
}

function drawCircularText(ctx, text, radius) {
  const letters = [...text];
  const widths = letters.map((letter) => ctx.measureText(letter).width);
  const total = widths.reduce((sum, width) => sum + width, 0);
  const gap = (Math.PI * 2 * radius - total) / letters.length;
  let travelled = 0;
  letters.forEach((letter, index) => {
    const angle = (travelled + widths[index] / 2) / radius;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillText(letter, 0, -radius);
    ctx.restore();
    travelled += widths[index] + gap;
  });
}

function drawStar(ctx, shape, colorOf) {
  starFacets(shape).forEach(({ light, points }) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = colorOf(light);
    ctx.fill();
  });
}

// El parche: cuero claro con el estribillo pintado alrededor y la estrella en
// pan de oro. Devuelve el color y la superficie, para que el oro sí refleje.
export function paintHead(size = 1024) {
  const random = createRandom(24);
  const [color, ctx] = createCanvas(size);
  const [surface, sfc] = createCanvas(size);
  const R = size / 2;

  [ctx, sfc].forEach((context) => context.translate(R, R));

  const leather = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  leather.addColorStop(0, '#f7f3ec');
  leather.addColorStop(0.72, '#f1ebe0');
  leather.addColorStop(0.93, '#dfd2ba');
  leather.addColorStop(1, '#b99c70');
  ctx.fillStyle = leather;
  ctx.fillRect(-R, -R, size, size);
  sfc.fillStyle = SURFACE.skin;
  sfc.fillRect(-R, -R, size, size);

  // Manchas y vetas propias del cuero
  for (let i = 0; i < 260; i++) {
    const x = (random() * 2 - 1) * R;
    const y = (random() * 2 - 1) * R;
    const radius = (0.02 + random() * 0.09) * R;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const tone = random() < 0.55 ? '150,104,52' : '255,250,236';
    stain.addColorStop(0, `rgba(${tone},${0.03 + random() * 0.05})`);
    stain.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = stain;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  const ring = (radius, width, paint) => {
    circle(ctx, radius * R);
    ctx.lineWidth = width * R;
    ctx.strokeStyle = paint;
    ctx.stroke();
    circle(sfc, radius * R);
    sfc.lineWidth = width * R;
    sfc.strokeStyle = SURFACE.paint;
    sfc.stroke();
  };
  ring(0.925, 0.018, VERMILION);
  ring(0.898, 0.006, LAPIS);
  ring(0.688, 0.006, LAPIS);

  ctx.font = `800 ${Math.round(0.118 * R)}px "Alegreya Variable", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = LAPIS;
  drawCircularText(ctx, LETTERING, 0.79 * R);

  // Medallón de lapislázuli
  const night = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.64 * R);
  night.addColorStop(0, '#3f62d0');
  night.addColorStop(0.45, '#22399a');
  night.addColorStop(1, '#101b55');
  circle(ctx, 0.64 * R);
  ctx.fillStyle = night;
  ctx.fill();
  circle(sfc, 0.64 * R);
  sfc.fillStyle = SURFACE.paint;
  sfc.fill();

  const gild = (draw) => {
    draw(ctx, (light) => (light ? GOLD_LIGHT : GOLD_DARK));
    draw(sfc, () => SURFACE.gold);
  };

  gild((context, colorOf) => {
    circle(context, 0.632 * R);
    context.lineWidth = 0.02 * R;
    context.strokeStyle = colorOf(true);
    context.stroke();
  });

  // Estrellitas entre los rayos, sin pisar la estrella grande
  for (let i = 0; i < 32; i++) {
    const angle = ((Math.floor(i / 4) + 0.5 + (random() - 0.5) * 0.62) / 8) * Math.PI * 2;
    const distance = (0.31 + (i % 4) * 0.075 + random() * 0.045) * R;
    const radius = (0.0035 + random() * 0.0065) * R;
    gild((context, colorOf) => {
      context.save();
      context.rotate(angle);
      context.translate(distance, 0);
      circle(context, radius);
      context.fillStyle = colorOf(true);
      context.fill();
      context.restore();
    });
  }

  gild((context, colorOf) =>
    drawStar(context, { long: 0.52 * R, short: 0.27 * R, tail: 0.58 * R, waist: 0.105 * R }, colorOf),
  );

  return { color, surface };
}

// Madera lacada en bermellón: la veta se alcanza a ver bajo la pintura
export function paintWood(width = 1024, height = 256) {
  const random = createRandom(16);
  const [canvas, ctx] = createCanvas(width, height);
  ctx.fillStyle = '#c9321f';
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 150; i++) {
    const y = random() * height;
    const drift = 2 + random() * 7;
    const phase = random() * Math.PI * 2;
    const dark = random() < 0.62;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 16) {
      const turn = (x / width) * Math.PI * 2;
      const offset = Math.sin(turn + phase) * drift + Math.sin(turn * 3 + phase * 2) * drift * 0.3;
      if (x === 0) ctx.moveTo(x, y + offset);
      else ctx.lineTo(x, y + offset);
    }
    ctx.lineWidth = 0.6 + random() * 2.4;
    ctx.strokeStyle = dark
      ? `rgba(92,10,8,${0.06 + random() * 0.17})`
      : `rgba(244,112,72,${0.05 + random() * 0.14})`;
    ctx.stroke();
  }
  return canvas;
}

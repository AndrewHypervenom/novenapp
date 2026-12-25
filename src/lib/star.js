// La estrella de Belén de la app: ocho puntas con facetas claras y oscuras.
// La usan el cielo, la marca, el ícono y la pintura de la pandereta.
export function starFacets({ long, short, side = long, tail = long, waist }) {
  const at = (radius, turns) => {
    const angle = turns * Math.PI * 2;
    return [radius * Math.sin(angle), -radius * Math.cos(angle)];
  };

  return Array.from({ length: 8 }, (_, ray) => {
    const turn = ray / 8;
    const length = ray % 2 === 1 ? short : ray === 0 ? long : ray === 4 ? tail : side;
    const tip = at(length, turn);
    return [
      { light: true, points: [[0, 0], at(waist, turn - 1 / 16), tip] },
      { light: false, points: [[0, 0], tip, at(waist, turn + 1 / 16)] },
    ];
  }).flat();
}

const FLAME_SPACE = 50;
const SPARKS = [
  [-46, -28],
  [-30, -58],
  [-12, -78],
  [10, -84],
  [28, -62],
  [44, -34],
  [18, -44],
];

// Degradados que comparten todas las velas de la página
export const CandleDefs = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>
      <linearGradient id="wax-lit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff1c9" />
        <stop offset="0.16" stopColor="#fbd996" />
        <stop offset="0.5" stopColor="#d9b07c" />
        <stop offset="1" stopColor="#9c7a62" />
      </linearGradient>
      <linearGradient id="wax-unlit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9dcec" />
        <stop offset="0.4" stopColor="#aab0cf" />
        <stop offset="1" stopColor="#737ba6" />
      </linearGradient>
      <linearGradient id="wax-round" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2a1430" stopOpacity="0.42" />
        <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.22" />
        <stop offset="0.55" stopColor="#2a1430" stopOpacity="0" />
        <stop offset="1" stopColor="#2a1430" stopOpacity="0.5" />
      </linearGradient>
      <radialGradient id="flame-outer" cx="0.5" cy="0.74" r="0.74">
        <stop offset="0" stopColor="#fff6d6" />
        <stop offset="0.34" stopColor="#ffd873" />
        <stop offset="0.7" stopColor="#ff9a34" />
        <stop offset="1" stopColor="#f2601c" stopOpacity="0.85" />
      </radialGradient>
      <radialGradient id="flame-inner" cx="0.5" cy="0.66" r="0.62">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#fff0b8" />
      </radialGradient>
    </defs>
  </svg>
);

const Candle = ({ height, lit, igniting, seed = 0 }) => {
  const top = FLAME_SPACE;
  const bottom = top + height;
  const wax = lit ? 'url(#wax-lit)' : 'url(#wax-unlit)';
  const leftDrip = lit ? 12 + ((seed * 13) % 17) : 0;
  const rightDrip = lit ? 9 + ((seed * 7) % 21) : 0;

  return (
    <span
      className="candle"
      data-igniting={igniting || undefined}
      style={{ '--delay': `${-((seed * 0.73) % 3).toFixed(2)}s` }}
    >
      {lit && <span className="candle-halo" />}
      {igniting &&
        SPARKS.map(([dx, dy]) => (
          <span key={dx} className="spark" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` }} />
        ))}
      <svg width="40" height={bottom} viewBox={`0 0 40 ${bottom}`} aria-hidden="true">
        <path d={`M11 ${top}C11 ${top - 3.2} 29 ${top - 3.2} 29 ${top}V${bottom}H11Z`} fill={wax} />
        {leftDrip > 0 && <rect x="9.8" y={top} width="4.6" height={leftDrip} rx="2.3" fill={wax} />}
        {rightDrip > 0 && <rect x="26" y={top} width="4" height={rightDrip} rx="2" fill={wax} />}
        <path d={`M11 ${top}C11 ${top - 3.2} 29 ${top - 3.2} 29 ${top}V${bottom}H11Z`} fill="url(#wax-round)" />
        <ellipse cx="20" cy={top} rx="8.6" ry="2.3" fill={lit ? '#fff7dc' : '#e6e8f4'} />
        <path d={`M20 ${top}Q21 ${top - 5} 19.8 ${top - 9}`} stroke="#33201d" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        {lit && (
          <g className="flame-wrap">
            <g className="flame">
              <path
                d="M20 6C25.6 16 29 22 29 30.4A9 10.4 0 0 1 11 30.4C11 22 15.6 16.4 20 6Z"
                fill="url(#flame-outer)"
              />
              <path
                className="flame-core"
                d="M20 19C22.8 24.6 24.6 27.6 24.6 32A4.6 6 0 0 1 15.4 32C15.4 27.6 17.6 24.6 20 19Z"
                fill="url(#flame-inner)"
              />
              <ellipse cx="20" cy="38.4" rx="3" ry="2.6" fill="#5b7cff" opacity="0.5" />
            </g>
          </g>
        )}
      </svg>
    </span>
  );
};

export default Candle;

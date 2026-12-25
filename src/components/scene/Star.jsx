import { starFacets } from '../../lib/star';

const FACETS = starFacets({ long: 48, short: 21, side: 35, tail: 68, waist: 8.2 }).map(({ light, points }) => ({
  light,
  points: points.map((point) => point.map((value) => value.toFixed(2)).join(',')).join(' '),
}));

const Star = ({ className }) => (
  <svg viewBox="-37 -49 74 118" className={className} aria-hidden="true">
    {FACETS.map(({ light, points }) => (
      <polygon key={points} points={points} className={light ? 'star-light' : 'star-dark'} />
    ))}
  </svg>
);

export default Star;

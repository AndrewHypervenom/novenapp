// Mismo trazo que los íconos de lucide, que no tiene pandereta
const PanderetaIcon = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="7" />
    <path d="M12 8.6 13 11l2.4 1L13 13l-1 2.4L11 13l-2.4-1L11 11Z" fill="currentColor" stroke="none" />
    <path d="M10.4 2.2h3.2M10.4 21.8h3.2M2.2 10.4v3.2M21.8 10.4v3.2" />
    <path d="m4 6.3 2.3-2.3M17.7 20l2.3-2.3M4 17.7 6.3 20M17.7 4 20 6.3" />
  </svg>
);

export default PanderetaIcon;

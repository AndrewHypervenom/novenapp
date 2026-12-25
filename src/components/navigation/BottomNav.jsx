import { BookOpen, Home, Music } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { startPandereta, wakePandereta } from '../../pandereta/usePandereta';
import PanderetaIcon from '../ui/PanderetaIcon';

const ITEMS = [
  { to: '/', label: 'Inicio', Icon: Home },
  { to: '/days', label: 'Días', Icon: BookOpen },
  { to: '/gozos', label: 'Gozos', Icon: Music, onClick: wakePandereta },
  // El toque que abre la pandereta sirve de una vez para pedir los permisos
  { to: '/pandereta', label: 'Pandereta', Icon: PanderetaIcon, onClick: startPandereta },
];

const BottomNav = () => (
  <nav
    aria-label="Principal"
    className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-panel"
  >
    <ul className="mx-auto grid h-[4.25rem] max-w-lg grid-cols-4">
      {ITEMS.map(({ to, label, Icon, onClick }) => (
        <li key={to}>
          <NavLink
            to={to}
            end
            onClick={onClick}
            className={({ isActive }) =>
              `flex h-full flex-col items-center justify-center gap-1 text-[0.95rem] font-medium transition-colors ${
                isActive ? 'text-gold' : 'text-mist hover:text-ink'
              }`
            }
          >
            <Icon className="h-6 w-6" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);

export default BottomNav;

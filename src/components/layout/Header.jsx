import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import ReadingSettings from '../ui/ReadingSettings';
import Star from '../scene/Star';

// Barra superior. Con `back` es la de una página de lectura; sin él, la de marca.
const Header = ({ back, backLabel = 'Volver al inicio', title, caption, children }) => (
  <header className="pt-safe relative z-20">
    <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-1 px-3 sm:px-5">
      {back ? (
        <Link to={back} className="icon-btn" aria-label={backLabel}>
          <ChevronLeft className="h-7 w-7" />
        </Link>
      ) : (
        <Star className="ml-1.5 mr-1.5 h-9 w-8 shrink-0" />
      )}
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate font-missal text-xl font-medium">{title}</p>
        {caption && <p className="truncate text-[0.95rem] text-mist">{caption}</p>}
      </div>
      {children}
      <ReadingSettings />
    </div>
  </header>
);

export default Header;

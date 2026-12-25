import { Outlet } from 'react-router-dom';
import { useSeason } from '../../lib/season';
import BottomNav from '../navigation/BottomNav';
import Header from './Header';

const Layout = () => {
  const { label } = useSeason();

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip pb-[calc(4.25rem+env(safe-area-inset-bottom))]">
      <Header title="Novena de Aguinaldos" caption={`${label} · Bogotá, Colombia`} />
      <Outlet />
      <BottomNav />
    </div>
  );
};

export default Layout;

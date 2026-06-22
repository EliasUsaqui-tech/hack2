import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-md text-sm transition-colors ${
      isActive ? 'bg-violet-500/20 text-violet-200' : 'text-zinc-400 hover:text-zinc-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-zinc-800 bg-zinc-950/70 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="font-mono text-violet-300 font-bold">TropelCare</div>
            <nav className="flex items-center gap-1">
              <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
              <NavLink to="/tropels" className={linkClass}>Tropeles</NavLink>
              <NavLink to="/signals" className={linkClass}>Señales</NavLink>
              <NavLink to="/sectors" className={linkClass}>Sectores</NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            {user && (
              <span className="text-zinc-400 hidden md:block">
                {user.displayName} · <span className="text-zinc-500">{user.teamCode}</span>
              </span>
            )}
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-md border border-zinc-700 hover:border-zinc-500 text-zinc-200 text-sm"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

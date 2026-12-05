import { Link, NavLink, useLocation } from 'react-router-dom';
import { getAdminToken } from '../api';

export function Nav() {
  const { pathname } = useLocation();
  const isHome = pathname === '/' || pathname === '/inicio';

  const linkClass = (active) => `gf-nav-link${active ? ' is-active' : ''}`;

  return (
    <header className="gf-header">
      <div className="gf-container gf-header-inner">
        <div className="gf-brand">
          <Link to={getAdminToken() ? '/admin' : '/admin/login'} aria-label="Panel de administración">
            <img
              src="/assets/img/logo-gerontologia.png"
              alt=""
              className="gf-brand-logo"
              width={64}
              height={64}
            />
          </Link>
          <Link to="/" className="gf-brand-name">
            Gerontología y Familia
          </Link>
        </div>

        <nav className="gf-nav" aria-label="Principal">
          <Link to="/" className={linkClass(isHome)} aria-current={isHome ? 'page' : undefined}>
            Inicio
          </Link>
          <NavLink to="/experiencias" className={({ isActive }) => linkClass(isActive)}>
            Experiencias
          </NavLink>
          <NavLink to="/eventos" className={({ isActive }) => linkClass(isActive)}>
            Eventos grupales
          </NavLink>
          <NavLink to="/reservar" className="gf-btn gf-btn-primary gf-nav-cta">
            Reservar sesión individual
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

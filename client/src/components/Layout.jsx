import { Link, Outlet } from 'react-router-dom';
import { getAdminToken } from '../api';
import { HashScroll } from './HashScroll';
import { Nav } from './Nav';

export function Layout() {
  const adminPath = getAdminToken() ? '/admin' : '/admin/login';

  return (
    <div className="gf-site">
      <HashScroll />
      <Nav />
      <Outlet />
      <footer className="gf-footer">
        <div className="gf-container gf-footer-inner">
          <p className="gf-footer-brand">Romina Cruces</p>
          <p className="gf-footer-copy">&copy; {new Date().getFullYear()} · Cuidado con calma y respeto</p>
          <Link to={adminPath} className="gf-footer-admin">
            Administración
          </Link>
        </div>
      </footer>
    </div>
  );
}

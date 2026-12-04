import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getAdminToken } from '../api';
import { homeSectionFromHash, scrollToHomeSection } from '../lib/scrollToSection';

const HOME_SECTION_LINKS = [
  { id: 'servicios', label: 'Servicios' },
  { id: 'sobre-mi', label: 'Sobre mí' },
  { id: 'contacto', label: 'Contacto' },
  { id: 'portada', label: 'Ver portada completa', foot: true },
];

const MOBILE_MQ = '(max-width: 900px)';

function isMobileViewport() {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches;
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const [inicioOpen, setInicioOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  const headerRef = useRef(null);
  const scrollLockY = useRef(0);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/' || location.pathname === '/inicio';

  const closeMenu = () => {
    setOpen(false);
    setInicioOpen(false);
  };

  const goHomeSection = (sectionId) => (e) => {
    e.preventDefault();
    closeMenu();

    const hashPath = sectionId === 'portada' ? '/' : `/#${sectionId}`;

    if (!isHome) {
      navigate(hashPath);
      return;
    }

    if (sectionId === 'portada') {
      navigate('/', { replace: true });
    } else {
      navigate(hashPath, { replace: true });
    }
    scrollToHomeSection(sectionId);
  };

  useEffect(() => {
    closeMenu();
  }, [location.pathname]);

  useLayoutEffect(() => {
    if (!open) return undefined;

    const y = window.scrollY;
    scrollLockY.current = y;
    const body = document.body;
    body.classList.add('nav-open');
    body.style.position = 'fixed';
    body.style.top = `-${y}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';

    const measure = () => {
      const header = headerRef.current;
      if (!header) return;
      setMenuTop(header.getBoundingClientRect().bottom);
    };

    measure();
    window.addEventListener('resize', measure);

    return () => {
      window.removeEventListener('resize', measure);
      const topPx = body.style.top;
      const restoreY =
        topPx && topPx !== '0px' ? Math.abs(parseInt(topPx, 10)) || scrollLockY.current : scrollLockY.current;
      body.classList.remove('nav-open');
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      body.style.width = '';
      const restore = () => window.scrollTo(0, restoreY);
      restore();
      requestAnimationFrame(restore);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const onChange = () => {
      if (!mq.matches) closeMenu();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeMenu();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const pageKey = (() => {
    const p = location.pathname;
    if (p === '/' || p === '/inicio') return 'inicio';
    if (p.startsWith('/experiencias')) return 'experiencias';
    if (p.startsWith('/reservar')) return 'reservar';
    if (p.startsWith('/eventos')) return 'eventos';
    return '';
  })();

  const hashSection = isHome ? homeSectionFromHash(location.hash) : '';
  const adminPath = getAdminToken() ? '/admin' : '/admin/login';
  const portadaActive = isHome && hashSection === 'portada';

  const mobileMenu =
    open && isMobileViewport()
      ? createPortal(
          <div className="nav-mobile-root">
            <button
              type="button"
              className="nav-mobile-backdrop"
              aria-label="Cerrar menú"
              onClick={closeMenu}
            />
            <nav
              className="nav-mobile-drawer"
              id="main-nav-mobile"
              aria-label="Menú principal"
              style={{ top: menuTop, '--nav-drawer-top': `${menuTop}px` }}
            >
              <div className="nav-mobile-menu">
                <Link
                  to="/"
                  className={`nav-mobile-item nav-mobile-text${portadaActive ? ' is-active' : ''}`}
                  onClick={goHomeSection('portada')}
                >
                  Ver portada completa
                </Link>
                <NavLink
                  to="/experiencias"
                  className={({ isActive }) => `nav-mobile-item nav-mobile-text${isActive ? ' is-active' : ''}`}
                  onClick={closeMenu}
                >
                  Experiencias
                </NavLink>
                <NavLink
                  to="/reservar"
                  className={({ isActive }) => `nav-mobile-item nav-mobile-cta${isActive ? ' is-active' : ''}`}
                  onClick={closeMenu}
                >
                  Reservar sesión individual online
                </NavLink>
                <NavLink
                  to="/eventos"
                  className={({ isActive }) =>
                    `nav-mobile-item nav-mobile-cta btn-nav-alt${isActive ? ' is-active' : ''}`
                  }
                  onClick={closeMenu}
                >
                  Votar eventos grupales
                </NavLink>
              </div>
            </nav>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <header className="site-header" ref={headerRef}>
        <div className="container header-inner">
          <div className="header-brand">
            <Link to={adminPath} className="nav-admin-entry" aria-label="Panel administrador" title="Administración">
              <svg className="nav-admin-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-3.31 0-6 1.79-6 4v1h12v-1c0-2.21-2.69-4-6-4z"
                />
              </svg>
            </Link>
            <Link to="/" className="logo" onClick={closeMenu}>
              <span className="logo-mark" aria-hidden="true" />
              <span>Gerontología y Familia</span>
            </Link>
          </div>

          <nav className="main-nav" id="main-nav" aria-label="Principal">
            <div className="nav-desktop-only">
              <div className="nav-links">
                <div className="nav-dropdown nav-desktop-dropdown">
                  <button
                    type="button"
                    className={`nav-dropdown-trigger${pageKey === 'inicio' ? ' is-active' : ''}`}
                    aria-expanded={inicioOpen}
                    onClick={() => setInicioOpen((v) => !v)}
                  >
                    Inicio
                    <span className="nav-chevron" aria-hidden="true" />
                  </button>
                  <div className={`nav-dropdown-panel${inicioOpen ? ' is-open' : ''}`}>
                    <p className="nav-dropdown-eyebrow">Secciones del inicio</p>
                    {HOME_SECTION_LINKS.map((item) => {
                      const active =
                        hashSection === item.id || (item.id === 'portada' && hashSection === 'portada');
                      const cls = item.foot
                        ? `nav-dropdown-foot${active ? ' is-active' : ''}`
                        : active
                          ? 'is-active'
                          : '';
                      return (
                        <Link
                          key={`desktop-${item.id}`}
                          to={item.id === 'portada' ? '/' : `/#${item.id}`}
                          className={cls || undefined}
                          role="menuitem"
                          onClick={goHomeSection(item.id)}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <NavLink to="/experiencias" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                  Experiencias
                </NavLink>
              </div>

              <span className="nav-divider" aria-hidden="true" />

              <div className="nav-actions">
                <NavLink
                  to="/reservar"
                  className={() =>
                    `btn btn-small${pageKey === 'eventos' ? ' btn-nav-alt' : ''}${pageKey === 'reservar' ? ' is-active' : ''}`
                  }
                >
                  Reservar sesión individual online
                </NavLink>
                <NavLink
                  to="/eventos"
                  className={() =>
                    `btn btn-small${pageKey !== 'eventos' ? ' btn-nav-alt' : ''}${pageKey === 'eventos' ? ' is-active' : ''}`
                  }
                >
                  Votar eventos grupales
                </NavLink>
              </div>
            </div>
          </nav>

          <button
            type="button"
            className={`nav-toggle${open ? ' is-active' : ''}`}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls="main-nav-mobile"
            onClick={() => {
              if (!open && headerRef.current) {
                setMenuTop(headerRef.current.getBoundingClientRect().bottom);
              }
              setOpen((v) => !v);
            }}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>
      {mobileMenu}
    </>
  );
}
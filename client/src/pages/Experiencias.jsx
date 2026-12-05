import { Link } from 'react-router-dom';
import { experiencias } from '../experienciasData.js';

function PhoneFrame({ children }) {
  return (
    <div className="gf-phone">
      <div className="gf-phone-screen">
        <span className="gf-phone-notch" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

export function Experiencias() {
  return (
    <main>
      <section className="gf-page-hero">
        <div className="gf-container">
          <p className="gf-eyebrow">Palabras de familiares</p>
          <h1 className="gf-page-title">Experiencias</h1>
          <p className="gf-lead">Lo que cuentan las familias que pasaron por charlas y acompañamiento.</p>
        </div>
      </section>

      <section className="gf-section gf-band">
        <div className="gf-container gf-phones-grid">
          {experiencias.map((item) => (
            <figure key={item.slug} className="gf-phone-item" id={item.slug}>
              <PhoneFrame>
                {item.src ? (
                  <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />
                ) : (
                  <div className="gf-phone-chat">
                    <div className="gf-phone-bubble">
                      {item.text.split('\n\n').map((paragraph, pi) => (
                        <p key={`${item.slug}-${pi}`}>{paragraph}</p>
                      ))}
                    </div>
                    {item.author ? <p className="gf-phone-author">{item.author}</p> : null}
                  </div>
                )}
              </PhoneFrame>
            </figure>
          ))}
        </div>
      </section>

      <section className="gf-section">
        <div className="gf-container">
          <div className="gf-cta-dark">
            <h2 className="gf-section-title">¿Querés empezar?</h2>
            <p>Reservá una sesión o sumate a un encuentro grupal.</p>
            <div className="gf-actions">
              <Link to="/reservar" className="gf-btn gf-btn-accent-1">
                Reservar sesión individual
              </Link>
              <Link to="/eventos" className="gf-btn gf-btn-accent-2">
                Votar eventos grupales
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

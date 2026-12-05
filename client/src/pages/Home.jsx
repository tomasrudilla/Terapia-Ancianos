import { Link } from 'react-router-dom';
import { IconArrowRight, IconCalendar, IconClock, IconHome, IconLeaf, IconPhone } from '../components/Icons';

const WHATSAPP_URL = 'https://wa.me/541140224577';

export function Home() {
  return (
    <main>
      <section className="gf-hero" id="portada">
        <div className="gf-container gf-hero-grid">
          <div className="gf-hero-copy">
            <p className="gf-eyebrow">Encuentros y contención</p>
            <h1 className="gf-hero-title">Un espacio para vos, el familiar que cuida.</h1>
            <p className="gf-lead">Sesiones individuales y grupales para acompañarte en el día a día.</p>
            <div className="gf-actions">
              <Link to="/reservar" className="gf-btn gf-btn-primary">
                Reservar sesión online
              </Link>
              <Link to="/eventos" className="gf-btn gf-btn-outline">
                Votar eventos grupales
              </Link>
            </div>
          </div>

          <aside className="gf-hero-card gf-bg-accent-1">
            <blockquote className="gf-quote">
              «Mi objetivo es escucharte con tiempo y respeto para darte el alivio que necesitás.»
            </blockquote>
            <dl className="gf-stats">
              <div className="gf-stat">
                <dt>6 años</dt>
                <dd>con adultos mayores</dd>
              </div>
              <div className="gf-stat">
                <dt>4 años</dt>
                <dd>en Discapacidad</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section className="gf-section gf-band" id="sobre-mi">
        <div className="gf-container gf-about-grid">
          <figure className="gf-about-figure">
            <div className="gf-about-arch">
              <img
                src="/assets/img/romina-sobre-mi.jpg"
                alt="Romina Cruces, acompañante terapéutica de adultos mayores"
                width={768}
                height={1024}
                loading="lazy"
                decoding="async"
              />
            </div>
            <figcaption className="gf-about-caption">Romina Cruces</figcaption>
          </figure>

          <div className="gf-about-content">
            <h2 className="gf-section-title">Sobre mí...</h2>
            <p>
              En los años trabajados para Discapacidad más la experiencia como Acompañante Terapéutica de adultos
              mayores, siempre mi pregunta era{' '}
              <strong>¿quién cuida y guía a los familiares? ¿Quién los contiene?</strong> Me llenan de preguntas, que
              no saben cómo actuar o qué hacer con su familiar.
            </p>
            <p>
              Ahí decidí armar estas charlas, que les van a servir para aprender nuevamente a conectar con su ser
              querido.
            </p>
            <ul className="gf-dot-list">
              <li>A generar recuerdos nuevos.</li>
              <li>Que no están solos.</li>
              <li>Que hay que romper con los patrones de que todo lo pueden hacer solos.</li>
            </ul>
            <p>Este espacio es para ellos.</p>
            <p>Entre ellos y yo vamos a formar comunidades para ir para adelante.</p>
            <p className="gf-highlight">
              Van a aprender a encontrar <span className="gf-highlight-strong">EL DÍA GANADO</span>
            </p>
          </div>
        </div>
      </section>

      <section className="gf-section" id="servicios">
        <div className="gf-container">
          <h2 className="gf-section-title">Servicios</h2>
          <div className="gf-cards-3">
            <article className="gf-card gf-bg-accent-2">
              <IconHome className="gf-card-icon" />
              <h3 className="gf-card-title">Ambiente tranquilo</h3>
              <p>Encuentros con calma, en consultorio u online.</p>
            </article>
            <article className="gf-card gf-bg-accent-3">
              <IconLeaf className="gf-card-icon" />
              <h3 className="gf-card-title">Acompañamiento familiar</h3>
              <p>Emociones, vínculos y adaptación al cambio.</p>
            </article>
            <article className="gf-card gf-bg-accent-1">
              <IconClock className="gf-card-icon" />
              <h3 className="gf-card-title">Vos elegís</h3>
              <ul className="gf-pills">
                <li>
                  <strong>Individual</strong> · 1 hora
                </li>
                <li>
                  <strong>Grupal</strong> · 2 horas
                </li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="gf-section gf-section-tight" id="experiencias">
        <div className="gf-container gf-teaser">
          <div className="gf-teaser-copy">
            <p className="gf-eyebrow">Experiencias de familiares</p>
            <blockquote className="gf-quote gf-quote-lg">
              «Ella es una de esas personas que ocupan un lugar en el corazón para siempre.»
            </blockquote>
            <p className="gf-quote-author">Adriana, hija de Esther</p>
          </div>
          <Link to="/experiencias" className="gf-btn gf-btn-outline">
            Ver todas <IconArrowRight size={22} />
          </Link>
        </div>
      </section>

      <section className="gf-section" id="contacto">
        <div className="gf-container">
          <h2 className="gf-section-title">Contacto</h2>
          <div className="gf-contact-grid">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="gf-card gf-card-link gf-bg-primary"
            >
              <IconPhone className="gf-card-icon" />
              <p className="gf-card-label">Escribime por WhatsApp</p>
              <p className="gf-card-big">+54 11 4022-4577</p>
            </a>
            <div className="gf-card gf-bg-accent-2">
              <IconCalendar className="gf-card-icon" />
              <p className="gf-card-label">Reservá desde el calendario</p>
              <div className="gf-actions gf-actions-compact">
                <Link to="/reservar" className="gf-btn gf-btn-dark">
                  Sesión individual
                </Link>
                <Link to="/eventos" className="gf-btn gf-btn-soft">
                  Eventos grupales
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

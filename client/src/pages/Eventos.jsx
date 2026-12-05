import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet, apiPost } from '../api';
import { ProcessingButton } from '../components/ProcessingButton';

const WHATSAPP_URL = 'https://wa.me/541140224577';

function fmtEventDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function Eventos() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [votingFor, setVotingFor] = useState(null);
  const [form, setForm] = useState({ voter_name: '', voter_email: '' });
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPoll = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet('/api/events?poll=1');
      setEvents(data.events || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPoll().catch(console.error);
  }, [loadPoll]);

  const openVote = (ev) => {
    setAlert(null);
    setVotingFor(ev);
  };

  const closeVote = () => {
    if (submitting) return;
    setVotingFor(null);
    setForm({ voter_name: '', voter_email: '' });
  };

  const submitVote = async (e) => {
    e.preventDefault();
    if (!votingFor || submitting) return;
    setSubmitting(true);
    setAlert(null);
    try {
      const data = await apiPost('/api/event-vote', {
        event_id: votingFor.id,
        ...form,
      });
      setAlert({ type: 'success', msg: data.message });
      setVotingFor(null);
      setForm({ voter_name: '', voter_email: '' });
      await loadPoll();
    } catch (err) {
      setAlert({ type: 'error', msg: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const maxVotes = events.reduce((m, ev) => Math.max(m, ev.vote_count || 0), 0);

  return (
    <main>
      <section className="gf-page-hero">
        <div className="gf-container">
          <p className="gf-eyebrow">Encuentros de 2 horas</p>
          <h1 className="gf-page-title">Eventos y talleres grupales</h1>
          <p className="gf-lead">Votá los que más te interesen y así organizamos las próximas fechas.</p>
        </div>
      </section>

      <div className="gf-container gf-events">
        <div className="gf-events-main">
          {alert && !votingFor && <div className={`gf-alert gf-alert-${alert.type}`}>{alert.msg}</div>}
          {loading && <p className="gf-muted">Cargando propuestas…</p>}
          {!loading && events.length === 0 && (
            <div className="gf-card gf-bg-accent-2 gf-events-empty" role="status">
              <span className="gf-dots" aria-hidden="true">
                <span className="gf-bg-primary" />
                <span className="gf-bg-page" />
                <span className="gf-bg-page" />
                <span className="gf-bg-accent-1" />
              </span>
              <div>
                <h2 className="gf-events-empty-title">Todavía no hay eventos publicados</h2>
                <p>Muy pronto vas a encontrar acá las próximas charlas. Volvé en unos días.</p>
              </div>
            </div>
          )}

          {events.length > 0 && (
            <ol className="gf-poll">
              {events.map((ev, index) => {
                const pct = maxVotes > 0 ? Math.round((100 * (ev.vote_count || 0)) / maxVotes) : 0;
                return (
                  <li key={ev.id} className="gf-panel gf-poll-card">
                    <div className="gf-poll-head">
                      <span className="gf-step" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="gf-poll-votes">
                        <strong>{ev.vote_count || 0}</strong> {ev.vote_count === 1 ? 'voto' : 'votos'}
                      </span>
                    </div>
                    <h2 className="gf-poll-title">{ev.title}</h2>
                    {ev.description ? <p>{ev.description}</p> : null}
                    <p className="gf-muted">
                      {fmtEventDate(ev.event_date)} · {ev.start_time} – {ev.end_time} hs
                    </p>
                    <div className="gf-poll-bar" aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <button type="button" className="gf-btn gf-btn-primary" onClick={() => openVote(ev)}>
                      Me interesa — votar
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="gf-events-side">
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="gf-card gf-card-link gf-bg-primary"
          >
            <span className="gf-card-label">Avisame del próximo encuentro</span>
            <span className="gf-card-big">Escribir por WhatsApp</span>
          </a>
          <Link to="/reservar" className="gf-card gf-card-link gf-bg-accent-1">
            <span className="gf-card-label">¿Preferís atención uno a uno?</span>
            <span className="gf-card-big">Reservar sesión individual</span>
          </Link>
        </div>
      </div>

      {votingFor && (
        <div
          className="admin-modal-overlay"
          role="presentation"
          onClick={submitting ? undefined : closeVote}
        >
          <div
            className="admin-modal event-vote-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vote-modal-title"
            onClick={(ev) => ev.stopPropagation()}
          >
            <h3 id="vote-modal-title" className="admin-modal-title">
              Votar: {votingFor.title}
            </h3>
            <p className="admin-modal-text">
              {fmtEventDate(votingFor.event_date)} · {votingFor.start_time} – {votingFor.end_time} hs
            </p>
            {alert && <div className={`gf-alert gf-alert-${alert.type}`}>{alert.msg}</div>}
            <form onSubmit={submitVote} className="event-vote-form gf-form">
              <div className="gf-field">
                <label htmlFor="voter_name">Nombre *</label>
                <input
                  id="voter_name"
                  required
                  disabled={submitting}
                  value={form.voter_name}
                  onChange={(e) => setForm({ ...form, voter_name: e.target.value })}
                />
              </div>
              <div className="gf-field">
                <label htmlFor="voter_email">Email *</label>
                <input
                  id="voter_email"
                  type="email"
                  required
                  disabled={submitting}
                  value={form.voter_email}
                  onChange={(e) => setForm({ ...form, voter_email: e.target.value })}
                />
              </div>
              <p className="admin-modal-text event-vote-hint">Un voto por evento y email. No es una inscripción definitiva.</p>
              <div className="admin-modal-actions">
                <button type="button" className="gf-btn gf-btn-outline" onClick={closeVote} disabled={submitting}>
                  Cancelar
                </button>
                <ProcessingButton
                  className="gf-btn gf-btn-primary"
                  processing={submitting}
                  processingLabel="Confirmando voto…"
                >
                  Confirmar voto
                </ProcessingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { MonthCalendar } from '../components/MonthCalendar';
import { EventCard } from '../components/EventCard';
import { apiGet, apiPost } from '../api';
import { ProcessingButton } from '../components/ProcessingButton';

function BookingSuccessModal({ message, detail, onClose }) {
  if (!message) return null;

  return (
    <div className="admin-modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="admin-modal booking-success-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="booking-success-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="booking-success-title" className="admin-modal-title">
          Reserva confirmada
        </h3>
        <p className="admin-modal-text">{message}</p>
        {detail ? <p className="booking-success-detail">{detail}</p> : null}
        <div className="admin-modal-actions">
          <button type="button" className="gf-btn gf-btn-primary" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}

const WHATSAPP_URL = 'https://wa.me/541140224577';

function fmtDay(dateStr) {
  const [y, m, day] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, day);
  const weekday = dt.toLocaleDateString('es-AR', { weekday: 'long' });
  const month = dt.toLocaleDateString('es-AR', { month: 'long' });
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${day} de ${month}`;
}

function fmtDisplay(dateStr, timeStr) {
  return `${fmtDay(dateStr)} · ${timeStr} h`;
}

function StepNumber({ n }) {
  return (
    <span className="gf-step" aria-hidden="true">
      {n}
    </span>
  );
}

export function Reservar() {
  const [view, setView] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [daysWithSlots, setDaysWithSlots] = useState(new Set());
  const [daysWithEvents, setDaysWithEvents] = useState(new Set());
  const [selectedDate, setSelectedDate] = useState(null);
  const [slots, setSlots] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [form, setForm] = useState({ client_name: '', client_email: '', client_phone: '', notes: '' });
  const [alert, setAlert] = useState(null);
  const [successModal, setSuccessModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const monthKey = `${view.getFullYear()}-${String(view.getMonth() + 1).padStart(2, '0')}`;

  const loadMonth = useCallback(async () => {
    const data = await apiGet(`/api/slots?month=${monthKey}`);
    setDaysWithSlots(new Set(data.days_with_slots || []));
    setDaysWithEvents(new Set(data.days_with_events || []));
  }, [monthKey]);

  useEffect(() => {
    if (!successModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSuccessModal(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [successModal]);

  useEffect(() => {
    loadMonth().catch((err) => {
      console.error(err);
      setAlert({
        type: 'error',
        msg:
          err.message ||
          'No se pudo cargar el calendario. Revisá Vercel (dominio + Root Directory) o en local: npm run dev:local con DATABASE_URL.',
      });
    });
  }, [loadMonth]);

  const selectDate = async (dateStr) => {
    setSelectedDate(dateStr);
    setSelectedTime(null);
    setLoading(true);
    try {
      const data = await apiGet(`/api/slots?date=${dateStr}`);
      setSlots(data.slots || []);
      setEvents(data.events || []);
      setAlert(null);
    } catch (err) {
      setSlots([]);
      setEvents([]);
      setAlert({ type: 'error', msg: err.message || 'No se pudieron cargar los horarios' });
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || submitting) return;
    setSubmitting(true);
    try {
      const data = await apiPost('/api/book', {
        date: selectedDate,
        time: selectedTime,
        ...form,
      });
      setAlert(null);
      setSuccessModal({
        message: data.message || '¡Reserva confirmada! Te enviamos la confirmación por email.',
        detail:
          selectedDate && selectedTime ? fmtDisplay(selectedDate, selectedTime) : null,
      });
      setForm({ client_name: '', client_email: '', client_phone: '', notes: '' });
      setSelectedTime(null);
      await loadMonth();
      if (selectedDate) await selectDate(selectedDate);
    } catch (err) {
      setAlert({ type: 'error', msg: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <section className="gf-page-hero gf-page-hero-compact">
        <div className="gf-container">
          <h1 className="gf-page-title">Reservá tu sesión</h1>
          <p className="gf-lead">Individual · online · 60 minutos</p>
        </div>
      </section>

      <div className="gf-container gf-booking">
        <div className="gf-booking-main">
          <section className="gf-panel gf-calendar" aria-label="Paso 1: elegí el día">
            {alert?.type === 'error' && !selectedTime && <div className="gf-alert">{alert.msg}</div>}
            <MonthCalendar
              leading={<StepNumber n={1} />}
              view={view}
              onPrev={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
              onNext={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
              daysWithSlots={daysWithSlots}
              daysWithEvents={daysWithEvents}
              selectedDate={selectedDate}
              onSelectDate={selectDate}
            />
            <p className="gf-legend">
              <span className="gf-legend-item">
                <span className="gf-legend-swatch gf-bg-accent-1" aria-hidden="true" /> Turno disponible
              </span>
              <span className="gf-legend-item">
                <span className="gf-legend-swatch gf-bg-accent-2" aria-hidden="true" /> Evento grupal
              </span>
            </p>
          </section>

          <section className="gf-panel" aria-label="Paso 2: elegí el horario">
            <h2 className="gf-panel-title">
              <StepNumber n={2} /> Elegí el horario
            </h2>
            {!selectedDate && <p className="gf-muted">Seleccioná una fecha en el calendario.</p>}
            {selectedDate && <p className="gf-muted gf-slot-day">{fmtDay(selectedDate)}</p>}
            {selectedDate && loading && <p className="gf-muted">Cargando…</p>}
            {selectedDate && !loading && slots.length === 0 && (
              <p className="gf-muted">
                {events.length > 0
                  ? 'No quedan turnos individuales libres este día (solo eventos grupales).'
                  : 'No hay horarios disponibles este día.'}
              </p>
            )}
            {slots.length > 0 && (
              <div className="gf-slots">
                {slots.map((time) => (
                  <button
                    key={time}
                    type="button"
                    className={`gf-slot${selectedTime === time ? ' is-selected' : ''}`}
                    aria-pressed={selectedTime === time}
                    onClick={() => setSelectedTime(time)}
                  >
                    {time}
                  </button>
                ))}
              </div>
            )}

            {events.length > 0 && (
              <div className="gf-day-events">
                <h3 className="gf-day-events-title">Eventos grupales este día</h3>
                {events.map((ev) => (
                  <EventCard key={ev.id} event={ev} selectable={false} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="gf-panel gf-booking-form" aria-label="Paso 3: tus datos">
          <h2 className="gf-panel-title">
            <StepNumber n={3} /> Tus datos
          </h2>
          <div className="gf-summary">
            <span className="gf-summary-label">Tu turno</span>
            <span className="gf-summary-value">
              {selectedDate && selectedTime ? fmtDisplay(selectedDate, selectedTime) : 'Aún no elegiste horario'}
            </span>
          </div>
          {alert?.type === 'error' && selectedTime && <div className="gf-alert">{alert.msg}</div>}
          <form onSubmit={submit} className="gf-form">
            <div className="gf-field">
              <label htmlFor="client_name">Nombre completo</label>
              <input
                id="client_name"
                required
                autoComplete="name"
                disabled={submitting}
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
              />
            </div>
            <div className="gf-field">
              <label htmlFor="client_email">Email</label>
              <input
                id="client_email"
                type="email"
                required
                autoComplete="email"
                disabled={submitting}
                value={form.client_email}
                onChange={(e) => setForm({ ...form, client_email: e.target.value })}
              />
            </div>
            <div className="gf-field">
              <label htmlFor="client_phone">Teléfono</label>
              <input
                id="client_phone"
                type="tel"
                autoComplete="tel"
                disabled={submitting}
                value={form.client_phone}
                onChange={(e) => setForm({ ...form, client_phone: e.target.value })}
              />
            </div>
            <div className="gf-field">
              <label htmlFor="notes">Contame brevemente qué te pasa (opcional)</label>
              <textarea
                id="notes"
                rows={3}
                disabled={submitting}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <ProcessingButton
              className="gf-btn gf-btn-primary gf-btn-block"
              disabled={!selectedTime}
              processing={submitting}
              processingLabel="Confirmando reserva…"
            >
              Confirmar reserva
            </ProcessingButton>
          </form>
          <a className="gf-text-link" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            ¿Dudas? Escribime por WhatsApp
          </a>
        </aside>
      </div>

      <BookingSuccessModal
        message={successModal?.message}
        detail={successModal?.detail}
        onClose={() => setSuccessModal(null)}
      />
    </main>
  );
}

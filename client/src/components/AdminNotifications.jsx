import { useCallback, useEffect, useState } from 'react';
import { apiGetAdmin } from '../api';
import {
  canPromptInstall,
  disablePush,
  enablePush,
  getPushStatus,
  isIOS,
  isStandalone,
  onInstallAvailabilityChange,
  promptInstall,
  sendTestPush,
} from '../lib/push';

const STATUS_TEXT = {
  on: 'Activadas en este dispositivo',
  off: 'Desactivadas en este dispositivo',
  denied: 'Bloqueadas por el navegador',
  'needs-install': 'Primero instalá la app',
  unsupported: 'Este navegador no las admite',
};

export function AdminNotifications({ onMessage }) {
  const [status, setStatus] = useState(null);
  const [devices, setDevices] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [installable, setInstallable] = useState(canPromptInstall());
  const standalone = isStandalone();

  const refresh = useCallback(async () => {
    try {
      setStatus(await getPushStatus());
    } catch {
      setStatus('unsupported');
    }
    try {
      const data = await apiGetAdmin('/api/admin/push');
      setDevices(data.devices ?? 0);
    } catch {
      setDevices(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    return onInstallAvailabilityChange(setInstallable);
  }, [refresh]);

  const run = async (action, okMessage) => {
    setBusy(true);
    setError('');
    try {
      await action();
      if (okMessage) onMessage(okMessage);
      await refresh();
    } catch (err) {
      setError(err.message || 'No se pudo completar la acción');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-card">
      <h2>Notificaciones y app</h2>
      <p className="admin-lead">
        Recibí un aviso en este dispositivo cada vez que alguien reserva una sesión individual o vota un evento
        grupal. Los correos siguen llegando igual que siempre.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="admin-push-status">
        <span className={`admin-push-dot is-${status || 'off'}`} aria-hidden="true" />
        <div>
          <strong>{status ? STATUS_TEXT[status] : 'Revisando…'}</strong>
          {devices !== null && (
            <span className="admin-muted">
              {devices === 1 ? '1 dispositivo recibe avisos' : `${devices} dispositivos reciben avisos`}
            </span>
          )}
        </div>
      </div>

      <div className="admin-push-actions">
        {status === 'off' && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => run(enablePush, 'Notificaciones activadas en este dispositivo')}
          >
            Activar notificaciones
          </button>
        )}
        {status === 'on' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => run(sendTestPush, 'Te enviamos una notificación de prueba')}
            >
              Enviar notificación de prueba
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => run(disablePush, 'Notificaciones desactivadas en este dispositivo')}
            >
              Desactivar
            </button>
          </>
        )}
      </div>

      {status === 'denied' && (
        <p className="admin-push-help">
          El navegador tiene bloqueadas las notificaciones de este sitio. Habilitalas desde la configuración del
          navegador o del celular y volvé a esta pantalla.
        </p>
      )}

      {!standalone && (
        <div className="admin-push-install">
          <h3 className="admin-subtitle">Instalar en el celular</h3>
          {installable && (
            <button type="button" className="btn btn-secondary" onClick={() => promptInstall()}>
              Instalar app
            </button>
          )}
          <ul className="admin-push-steps">
            <li>
              <strong>iPhone:</strong> abrí el sitio en Safari, tocá Compartir y elegí «Agregar a pantalla de
              inicio». Después abrí la app desde el ícono y activá las notificaciones acá.
            </li>
            <li>
              <strong>Android:</strong> en Chrome, abrí el menú y elegí «Instalar app» o «Agregar a la pantalla
              principal».
            </li>
          </ul>
        </div>
      )}

      {isIOS() && !standalone && status !== 'on' && (
        <p className="admin-push-help">
          En iPhone las notificaciones solo funcionan desde la app instalada en la pantalla de inicio.
        </p>
      )}

      <p className="admin-push-help">
        Las notificaciones se activan por dispositivo: repetí este paso en cada celular o computadora donde
        quieras recibirlas.
      </p>
    </div>
  );
}

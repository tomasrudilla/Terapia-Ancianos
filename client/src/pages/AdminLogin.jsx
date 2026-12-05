import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiPost, setAdminToken } from '../api';

export function AdminLogin() {
  const navigate = useNavigate();
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = await apiPost('/api/admin/login', { user, pass });
      setAdminToken(data.token);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-body gf-site gf-admin">
      <div className="login-page">
        <div className="login-card">
          <img
            src="/assets/img/logo-gerontologia.png"
            alt=""
            className="login-logo"
            width={96}
            height={96}
          />
          <p className="admin-badge">Panel administrador</p>
          <h1>Gerontología y Familia</h1>
          <p className="subtitle">Reservas individuales, eventos grupales y bloqueos de agenda</p>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={submit}>
            <div className="form-group">
              <label htmlFor="user">Usuario</label>
              <input id="user" value={user} onChange={(e) => setUser(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="pass">Contraseña</label>
              <input id="pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary btn-block">
              Ingresar
            </button>
          </form>
          <p className="login-back">
            <Link to="/">← Volver al sitio</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

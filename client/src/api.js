const ADMIN_KEY = 'espacio_calma_admin_token';
const API_TIMEOUT_MS = 12_000;
const API_FALLBACK_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN || 'https://gerontologiayfamilia.vercel.app'
).replace(/\/$/, '');

let sameOriginApiOk;

function forceSameOriginApi() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'gerontologiayfamilia.com' ||
    host === 'www.gerontologiayfamilia.com' ||
    host === 'gerontologiayfamilia.vercel.app' ||
    host === 'localhost'
  );
}

async function resolveApiOrigin() {
  if (typeof window === 'undefined') return '';
  const forced = import.meta.env.VITE_API_ORIGIN;
  if (forced) return forced.replace(/\/$/, '');

  if (forceSameOriginApi() || sameOriginApiOk) return '';

  try {
    const res = await fetchWithTimeout('/api/slots?month=2099-01');
    if (res.ok) {
      sameOriginApiOk = true;
      return '';
    }
  } catch {
    /* same-origin API no disponible */
  }

  return API_FALLBACK_ORIGIN;
}

function apiUrl(path) {
  return resolveApiOrigin().then((origin) => (origin ? `${origin}${path}` : path));
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'La API no respondió a tiempo. En local usá http://localhost:3001/reservar (npm run dev:local) y DATABASE_URL en .env',
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function getAdminToken() {
  return sessionStorage.getItem(ADMIN_KEY);
}

export function setAdminToken(token) {
  sessionStorage.setItem(ADMIN_KEY, token);
}

export function clearAdminToken() {
  sessionStorage.removeItem(ADMIN_KEY);
}

async function parseApiResponse(res) {
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (!res.ok) {
        throw new Error(
          res.status === 404
            ? 'La API no está disponible en este dominio. Estamos usando el servidor de respaldo; si persiste, revisá DOMINIO-DONWEB.md.'
            : res.status === 502 || res.status === 504
              ? 'No se pudo conectar con la API. En local ejecutá: npx vercel dev --listen 3001 (con DATABASE_URL en .env)'
              : `Respuesta inválida del servidor (${res.status})`,
        );
      }
    }
  }
  if (!res.ok) {
    throw new Error(data.error || `Error del servidor (${res.status})`);
  }
  return data;
}

export async function apiGet(path) {
  const url = await apiUrl(path);
  let res;
  try {
    res = await fetchWithTimeout(url);
  } catch {
    throw new Error(
      'No hay conexión con la API. En local: npx vercel dev --listen 3001 y DATABASE_URL en .env',
    );
  }
  return parseApiResponse(res);
}

export async function apiGetAdmin(path) {
  const token = getAdminToken();
  const url = await apiUrl(path);
  let res;
  try {
    res = await fetchWithTimeout(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error(
      'No hay conexión con la API. En local: npx vercel dev --listen 3001 y DATABASE_URL en .env',
    );
  }
  return parseApiResponse(res);
}

export async function apiPost(path, body, admin = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (admin) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const url = await apiUrl(path);
  let res;
  try {
    res = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new Error(
      'No hay conexión con la API. En local: npx vercel dev --listen 3001 y DATABASE_URL en .env',
    );
  }
  return parseApiResponse(res);
}

export async function apiDelete(path, body) {
  const token = getAdminToken();
  const url = await apiUrl(path);
  const res = await fetchWithTimeout(url, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  return parseApiResponse(res);
}
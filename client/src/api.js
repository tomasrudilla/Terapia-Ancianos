const ADMIN_KEY = 'espacio_calma_admin_token';
const API_TIMEOUT_MS = 12_000;
const DEFAULT_FALLBACK_ORIGIN = 'https://gerontologiayfamilia.vercel.app';

function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/$/, '');
}

function isRetiredApiOrigin(origin) {
  const o = normalizeOrigin(origin).toLowerCase();
  return !o || o.includes('terapia-ancianos-iota');
}

function configuredFallbackOrigin() {
  const fromEnv = normalizeOrigin(import.meta.env.VITE_API_ORIGIN);
  if (fromEnv && !isRetiredApiOrigin(fromEnv)) return fromEnv;
  return DEFAULT_FALLBACK_ORIGIN;
}

let sameOriginApiOk;

function forceSameOriginApi() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'gerontologiayfamilia.com' ||
    host === 'www.gerontologiayfamilia.com' ||
    host.endsWith('.vercel.app') ||
    host === 'localhost'
  );
}

function apiConnectionMessage() {
  if (typeof window !== 'undefined' && forceSameOriginApi() && window.location.hostname !== 'localhost') {
    return (
      'No hay conexión con la API en este sitio. ' +
      'En Vercel revisá DATABASE_URL y que el Root Directory sea la raíz del repo (no solo client). ' +
      'Si existe la variable VITE_API_ORIGIN apuntando a un proyecto borrado, eliminála y hacé Redeploy.'
    );
  }
  return 'No hay conexión con la API. En local: npm run dev:local en la raíz del repo (puerto 3001) con DATABASE_URL en .env.';
}

async function resolveApiOrigin() {
  if (typeof window === 'undefined') return '';

  if (forceSameOriginApi() || sameOriginApiOk) return '';

  const forced = normalizeOrigin(import.meta.env.VITE_API_ORIGIN);
  if (forced && !isRetiredApiOrigin(forced)) return forced;

  try {
    const res = await fetchWithTimeout('/api/slots?month=2099-01');
    if (res.ok) {
      sameOriginApiOk = true;
      return '';
    }
  } catch {
    /* same-origin API no disponible */
  }

  return configuredFallbackOrigin();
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

function tokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function getAdminToken() {
  const token = localStorage.getItem(ADMIN_KEY) || sessionStorage.getItem(ADMIN_KEY);
  if (token && tokenExpired(token)) {
    clearAdminToken();
    return null;
  }
  return token;
}

export function setAdminToken(token) {
  localStorage.setItem(ADMIN_KEY, token);
}

export function clearAdminToken() {
  localStorage.removeItem(ADMIN_KEY);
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
    throw new Error(apiConnectionMessage());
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
    throw new Error(apiConnectionMessage());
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
    throw new Error(apiConnectionMessage());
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
function allowedOrigins() {
  const raw =
    process.env.ALLOWED_ORIGINS ||
    'https://gerontologiayfamilia.com,https://www.gerontologiayfamilia.com,http://localhost:3001,http://localhost:5173';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function prepareApi(req, res) {
  const origin = req.headers.origin;
  const allowed = allowedOrigins();
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

function allowedOrigins() {
  const raw =
    process.env.ALLOWED_ORIGINS ||
    'https://gerontologiayfamilia.com,https://www.gerontologiayfamilia.com,http://localhost:3001,http://localhost:5173';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function prepareApi(req, res) {
  const origin = req.headers.origin;
  const allowed = allowedOrigins();
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function readJson(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string' && req.body) return JSON.parse(req.body);
  }
  return {};
}

const crypto = require('crypto');

function env(name) {
  const v = process.env[name];
  if (!v) throw Object.assign(new Error(`Server not configured (${name} missing)`), { status: 500 });
  return v;
}

// Server-side Supabase REST call using the secret key (never sent to the browser).
async function db(path, { method = 'GET', body, prefer } = {}) {
  const key = env('SUPABASE_SECRET_KEY');
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`; // legacy service_role JWT
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(`${env('SUPABASE_URL').replace(/\/$/, '')}/rest/v1/${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) {
    console.error('Supabase error', r.status, text);
    throw Object.assign(new Error('Database error'), { status: 502 });
  }
  return text ? JSON.parse(text) : null;
}

function cleanName(v) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '')
    .replace(/\s+/g, ' ').trim();
  return s.length >= 1 && s.length <= 100 ? s : null;
}

function cleanScore(v) {
  const n = typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v;
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
}

function cleanId(v) {
  const n = typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function isAdmin(req) {
  const expected = process.env.ADMIN_PASSCODE;
  const given = req.headers['x-admin-passcode'];
  if (!expected || typeof given !== 'string' || !given) return false;
  const h = s => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(h(given), h(expected));
}

function send(res, status, data) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(data);
}

function handle(fn) {
  return async (req, res) => {
    try { await fn(req, res); }
    catch (e) { send(res, e.status || 500, { error: e.status ? e.message : 'Server error' }); }
  };
}

module.exports = { db, env, cleanName, cleanScore, cleanId, isAdmin, send, handle };

const { env, send, handle } = require('./_lib');

// Public, read-only connection details for the browser (realtime + reads).
// The publishable/anon key is designed to be public; RLS restricts it to SELECT.
module.exports = handle(async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  send(res, 200, { url: env('SUPABASE_URL'), key: env('SUPABASE_PUBLISHABLE_KEY') });
});

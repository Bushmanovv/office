const { db, cleanName, cleanScore, cleanId, isAdmin, send, handle } = require('./_lib');

// POST   /api/scores            {name, score}   add a company or re-rate it (anyone)
// DELETE /api/scores?id=123                     remove one company (admin passcode)
// DELETE /api/scores?all=1                      reset competition (admin passcode)
module.exports = handle(async (req, res) => {
  if (req.method === 'POST') {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = cleanName(body.name);
    const score = cleanScore(body.score);
    if (!name) return send(res, 400, { error: 'Company name must be 1–100 characters.' });
    if (!score) return send(res, 400, { error: 'Score must be a whole number from 1 to 10.' });
    const rows = await db('scores?on_conflict=name_key&select=id,name,score', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: { name, score, updated_at: new Date().toISOString() },
    });
    return send(res, 200, rows[0]);
  }

  if (req.method === 'DELETE') {
    if (!isAdmin(req)) return send(res, 401, { error: 'Wrong admin passcode.' });
    if (req.query.all === '1') {
      await db('scores?id=gt.0', { method: 'DELETE' });
      return send(res, 200, { ok: true });
    }
    const id = cleanId(req.query.id);
    if (!id) return send(res, 400, { error: 'Invalid id.' });
    await db(`scores?id=eq.${id}`, { method: 'DELETE' });
    return send(res, 200, { ok: true });
  }

  res.setHeader('Allow', 'POST, DELETE');
  send(res, 405, { error: 'Method not allowed' });
});

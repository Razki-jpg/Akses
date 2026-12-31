// Meneruskan /api/* dari Vercel (HTTPS) ke API bot di panel
export default async function handler(req, res) {
  const base = (process.env.BOT_API_URL || 'http://31.57.178.188:7106').replace(/\/+$/, '');
  if (!base) return res.status(500).json({ error: 'BOT_API_URL belum diisi di Vercel' });

  const path = String(req.query.path || '');
  if (!/^[a-z-]+(\/[a-z]+)?$/.test(path)) return res.status(404).json({ error: 'Tidak ditemukan' });
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'Metode tidak didukung' });
  if (req.method === 'POST' && !req.headers['content-type']?.startsWith('application/json')) {
    return res.status(415).json({ error: 'Format salah' });
  }

  const headers = {};
  for (const name of ['content-type', 'authorization', 'cookie']) {
    if (req.headers[name]) headers[name] = req.headers[name];
  }

  try {
    const upstream = await fetch(`${base}/api/${path}`, {
      method: req.method,
      headers,
      body: req.method === 'POST' ? JSON.stringify(req.body || {}) : undefined,
      signal: AbortSignal.timeout(55_000),
    });
    const cookie = upstream.headers.get('set-cookie');
    if (cookie) res.setHeader('Set-Cookie', `${cookie}; Secure`);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    return res.status(upstream.status).send(await upstream.text());
  } catch {
    return res.status(502).json({ error: 'Bot tidak bisa dihubungi. Cek server panel dan BOT_API_URL.' });
  }
}

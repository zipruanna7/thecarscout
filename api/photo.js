// The Car Scout — vehicle photo for search engines and link previews (Vercel Serverless Function)
// Photos live in a PRIVATE Supabase bucket. This fetches one with the public key, so the same
// storage rule applies: it only works while the vehicle is published and not sold. Not cached
// on Vercel's CDN, so unpublishing or marking sold stops new requests immediately.
const SB_URL = process.env.SUPABASE_URL || 'https://lumkgbtopiztkylqaxit.supabase.co';
const SB_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_a4EHcyzy7AM0uquO6lAr8Q_Fu1LV7mv';
module.exports = async function handler(req, res) {
  const p = String((req.query && req.query.path) || '');
  if (!/^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,120}$/i.test(p) || p.indexOf('..') > -1) { res.statusCode = 400; return res.end('Bad request'); }
  const ctrl = new AbortController(); const tm = setTimeout(function () { ctrl.abort(); }, 8000);
  try {
    const r = await fetch(SB_URL + '/storage/v1/object/listing-photos/' + p.split('/').map(encodeURIComponent).join('/'), { headers: { apikey: SB_KEY }, signal: ctrl.signal });
    if (!r.ok) { res.statusCode = 404; res.setHeader('Cache-Control', 'no-store'); return res.end('Not found'); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.end(buf);
  } catch (e) { res.statusCode = 404; res.setHeader('Cache-Control', 'no-store'); return res.end('Not found'); }
  finally { clearTimeout(tm); }
};

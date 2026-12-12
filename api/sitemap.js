// The Car Scout — XML sitemap (Vercel Serverless Function), served at /sitemap.xml
// Lists every service page plus published vehicles. Sold and unpublished vehicles are excluded
// (filtered here AND by row-level security on auto_listings).
const SITE = 'https://www.the-carscout.com';
const SB_URL = process.env.SUPABASE_URL || 'https://lumkgbtopiztkylqaxit.supabase.co';
const SB_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_a4EHcyzy7AM0uquO6lAr8Q_Fu1LV7mv';
const PAGES = [['/', '1.0', 'weekly'], ['/cars-under-10k', '0.9', 'daily'], ['/shop', '0.8', 'weekly'], ['/get-approved', '0.8', 'monthly'],
  ['/refinance', '0.8', 'monthly'], ['/sell-my-car', '0.7', 'monthly'], ['/insurance', '0.7', 'monthly'], ['/warranty', '0.7', 'monthly'], ['/faq', '0.5', 'monthly']];
function x(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
module.exports = async function handler(req, res) {
  let vehicles = [];
  const ctrl = new AbortController(); const tm = setTimeout(function () { ctrl.abort(); }, 6000);
  try {
    const r = await fetch(SB_URL + '/rest/v1/auto_listings?select=id,updated_at&published=eq.true&status=neq.sold&order=updated_at.desc&limit=5000',
      { headers: { apikey: SB_KEY, Accept: 'application/json' }, signal: ctrl.signal });
    if (r.ok) { const rows = await r.json(); if (Array.isArray(rows)) vehicles = rows.filter(function (v) { return v && /^[0-9a-f-]{36}$/i.test(v.id); }); }
  } catch (e) { console.warn('sitemap: vehicles unavailable', e && e.message); } finally { clearTimeout(tm); }
  const urls = PAGES.map(function (p) { return '<url><loc>' + SITE + p[0] + '</loc><changefreq>' + p[2] + '</changefreq><priority>' + p[1] + '</priority></url>'; })
    .concat(vehicles.map(function (v) { return '<url><loc>' + SITE + '/vehicles/' + x(v.id) + '</loc>' + (v.updated_at ? '<lastmod>' + x(new Date(v.updated_at).toISOString()) + '</lastmod>' : '') + '<changefreq>daily</changefreq><priority>0.7</priority></url>'; }));
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=900, stale-while-revalidate=900');
  res.statusCode = 200;
  res.end('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
};

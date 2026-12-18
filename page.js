// The Car Scout — per-page SEO + social previews (Vercel Serverless Function)
// Internal build: The Car Scout v1.22 (not shown publicly)
// Serves the same single-page app (index.html) for every page address, but with that page's own
// title, description, canonical URL, Open Graph/Twitter preview and structured data in the HTML,
// so Google and link previews (Facebook, iMessage, etc.) see the right information without running JavaScript.
const fs = require('fs');
const path = require('path');

const SITE = 'https://www.the-carscout.com';
const SB_URL = process.env.SUPABASE_URL || 'https://lumkgbtopiztkylqaxit.supabase.co';
const SB_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_a4EHcyzy7AM0uquO6lAr8Q_Fu1LV7mv';
const PAGES = {"home": {"t": "The Car Scout | Find Cars, Financing & Auto Refinance in Indiana", "d": "Shop cars, browse vehicles under $10,000, get pre-approved, refinance your auto loan, sell your car, and shop insurance and warranties in Indiana.", "p": "/"}, "shop": {"t": "Shop Used Cars in Indiana | The Car Scout", "d": "Browse vehicles and let The Car Scout find the right car for you. Tell us what you want and we’ll scout it, with financing help available across Indiana.", "p": "/shop"}, "under10k": {"t": "Used Cars Under $10,000 in Indiana | The Car Scout", "d": "Reliable used cars under $10,000 with real photos, honest descriptions and straightforward pricing. Ask about any vehicle and get a fast response.", "p": "/cars-under-10k"}, "refi": {"t": "Auto Refinance in Indiana — Lower Your Car Payment | The Car Scout", "d": "Refinance your auto loan and lower your monthly car payment. Starting is free and won’t affect your credit score. Serving drivers across Indiana.", "p": "/refinance"}, "sell": {"t": "Sell My Car & Trade-In Value in Indiana | The Car Scout", "d": "Find out what your car is worth. Sell your car outright or trade it in toward your next vehicle with The Car Scout in Indiana.", "p": "/sell-my-car"}, "insurance": {"t": "Auto Insurance Quotes in Indiana | The Car Scout", "d": "Request an auto insurance quote. Tell us about your vehicle and drivers and we’ll help you find coverage that fits your budget in Indiana.", "p": "/insurance"}, "warranty": {"t": "Extended Car Warranty Quotes in Indiana | The Car Scout", "d": "Request a free, no-obligation quote for a vehicle protection plan, often called an extended car warranty. Help protect your budget from unexpected repair costs.", "p": "/warranty"}, "financing": {"t": "Get Pre-Approved for an Auto Loan in Indiana | The Car Scout", "d": "Apply for auto financing online. Get pre-approved for a car loan and shop with confidence. Secure application for Indiana drivers.", "p": "/get-approved"}, "faq": {"t": "Car Buying, Financing & Refinance FAQ | The Car Scout", "d": "Answers to common questions about buying a car, auto financing, credit applications, refinancing, selling your car and vehicle protection with The Car Scout.", "p": "/faq"}};
const BY_SLUG = {};
Object.keys(PAGES).forEach(function (k) { BY_SLUG[PAGES[k].p.replace(/^\//, '')] = k; });
const SERVICE_NAMES = {
  shop: 'Used car shopping and vehicle search', under10k: 'Used cars under $10,000', refi: 'Auto loan refinancing',
  sell: 'Sell your car and trade-in value', insurance: 'Auto insurance quotes', warranty: 'Vehicle protection plan quotes',
  financing: 'Auto financing pre-approval'
};

let TEMPLATE = null;
function template() {
  if (TEMPLATE) return TEMPLATE;
  const candidates = [path.join(process.cwd(), 'index.html'), path.join(__dirname, '..', 'index.html')];
  for (const c of candidates) { try { TEMPLATE = fs.readFileSync(c, 'utf8'); return TEMPLATE; } catch (e) {} }
  throw new Error('index.html not found');
}
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function ld(obj) { return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>'; }
function money(n) { return '$' + Math.round(Number(n)).toLocaleString('en-US'); }
function head(o) {
  const img = o.image || (SITE + '/assets/og-image.jpg');
  return ['<!--SEO-->',
    '<title>' + esc(o.title) + '</title>',
    '<meta name="description" content="' + esc(o.desc) + '">',
    '<link rel="canonical" href="' + esc(o.url) + '">',
    '<meta name="robots" content="' + (o.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large') + '">',
    '<meta property="og:type" content="' + (o.ogType || 'website') + '">',
    '<meta property="og:site_name" content="The Car Scout">',
    '<meta property="og:title" content="' + esc(o.title) + '">',
    '<meta property="og:description" content="' + esc(o.desc) + '">',
    '<meta property="og:url" content="' + esc(o.url) + '">',
    '<meta property="og:image" content="' + esc(img) + '">',
    '<meta property="og:locale" content="en_US">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(o.title) + '">',
    '<meta name="twitter:description" content="' + esc(o.desc) + '">',
    '<meta name="twitter:image" content="' + esc(img) + '">',
    (o.ld || []).map(ld).join('\n'),
    '<!--/SEO-->'].join('\n');
}
function render(o) {
  const t = template();
  const a = t.indexOf('<!--SEO-->'), b = t.indexOf('<!--/SEO-->');
  if (a < 0 || b < 0) return t;
  return t.slice(0, a) + head(o) + t.slice(b + '<!--/SEO-->'.length);
}
async function sbGet(q) {
  const ctrl = new AbortController(); const tm = setTimeout(function () { ctrl.abort(); }, 6000);
  try {
    const r = await fetch(SB_URL + '/rest/v1/' + q, { headers: { apikey: SB_KEY, Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) return null; return await r.json();
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'The Car Scout', url: SITE + '/',
  founder: { '@type': 'Person', '@id': SITE + '/#founder', name: 'Zip Macklin', alternateName: 'Zipruanna Macklin', jobTitle: 'Founder' },
  parentOrganization: { '@type': 'Organization', '@id': SITE + '/#macklin-marketing-agency', name: 'Macklin Marketing Agency LLC', legalName: 'Macklin Marketing Agency LLC', url: 'https://macklinmarketing.com/' } };
function vTitle(v) { return [v.year, v.make, v.model, v.trim].filter(Boolean).join(' ') || 'Vehicle'; }
function photoUrl(p) { return SITE + '/api/photo?path=' + encodeURIComponent(p); }
const LCOLS = 'id,status,year,make,model,trim,price,mileage,vin,stock_number,body_style,exterior_color,interior_color,transmission,drivetrain,fuel_type,description,photos,updated_at';

module.exports = async function handler(req, res) {
  const q = req.query || {};
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    if (q.p === 'vehicle') {
      const id = String(q.id || '');
      let v = null;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        // Row-level security only returns published, unsold vehicles to the public key; filters repeat that here.
        const rows = await sbGet('auto_listings?select=' + LCOLS + '&id=eq.' + id + '&published=eq.true&status=neq.sold&limit=1');
        v = rows && rows[0] ? rows[0] : null;
      }
      if (!v) {
        res.statusCode = 404; res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
        return res.end(render({ title: 'Vehicle No Longer Listed | The Car Scout', desc: 'This vehicle is no longer available. Browse current cars under $10,000 at The Car Scout.', url: SITE + '/cars-under-10k', noindex: true }));
      }
      const title = vTitle(v);
      const url = SITE + '/vehicles/' + v.id;
      const photos = (Array.isArray(v.photos) ? v.photos : []).map(function (p) { return p && p.path; }).filter(Boolean);
      const desc = [title, v.mileage != null ? Number(v.mileage).toLocaleString('en-US') + ' miles' : '', v.price != null ? money(v.price) : '', v.exterior_color, v.body_style].filter(Boolean).join(' · ') + '. Cars Under $10K in Indiana at The Car Scout.';
      const car = { '@context': 'https://schema.org', '@type': 'Car', name: title, url: url,
        brand: v.make ? { '@type': 'Brand', name: v.make } : undefined, model: v.model || undefined,
        vehicleModelDate: v.year ? String(v.year) : undefined, vehicleConfiguration: v.trim || undefined,
        bodyType: v.body_style || undefined, color: v.exterior_color || undefined, vehicleInteriorColor: v.interior_color || undefined,
        vehicleTransmission: v.transmission || undefined, driveWheelConfiguration: v.drivetrain || undefined, fuelType: v.fuel_type || undefined,
        vehicleIdentificationNumber: v.vin || undefined, sku: v.stock_number || undefined, itemCondition: 'https://schema.org/UsedCondition',
        mileageFromOdometer: v.mileage != null ? { '@type': 'QuantitativeValue', value: Number(v.mileage), unitCode: 'SMI' } : undefined,
        description: v.description || undefined, image: photos.length ? photos.slice(0, 6).map(photoUrl) : undefined,
        offers: v.price != null ? { '@type': 'Offer', price: Number(v.price), priceCurrency: 'USD', url: url,
          availability: v.status === 'pending' ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/UsedCondition', seller: ORG, areaServed: { '@type': 'State', name: 'Indiana' } } : undefined };
      const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: 'Cars Under $10K', item: SITE + '/cars-under-10k' },
        { '@type': 'ListItem', position: 3, name: title, item: url }] };
      res.statusCode = 200; res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
      return res.end(render({ title: title + ' for Sale — ' + (v.price != null ? money(v.price) : 'Call for price') + ' | The Car Scout', desc: desc, url: url, ogType: 'product', image: photos.length ? photoUrl(photos[0]) : null, ld: [car, crumbs] }));
    }
    const key = BY_SLUG[String(q.p || '')];
    if (!key || key === 'home') { res.statusCode = 404; res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60'); return res.end(render({ title: 'Page Not Found | The Car Scout', desc: PAGES.home.d, url: SITE + '/', noindex: true })); }
    const pg = PAGES[key];
    const url = SITE + pg.p;
    const ldList = [{ '@context': 'https://schema.org', '@type': 'Service', name: SERVICE_NAMES[key] || pg.t, serviceType: SERVICE_NAMES[key] || pg.t,
      description: pg.d, url: url, provider: ORG, areaServed: { '@type': 'State', name: 'Indiana' } }];
    if (key === 'faq') ldList[0] = { '@context': 'https://schema.org', '@type': 'WebPage', name: pg.t, description: pg.d, url: url, publisher: ORG };
    if (key === 'under10k') {
      const rows = await sbGet('auto_listings?select=id,year,make,model,trim&published=eq.true&status=neq.sold&order=published_at.desc&limit=100');
      if (Array.isArray(rows) && rows.length) ldList.push({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Cars Under $10K',
        itemListElement: rows.map(function (v, i) { return { '@type': 'ListItem', position: i + 1, name: vTitle(v), url: SITE + '/vehicles/' + v.id }; }) });
    }
    res.statusCode = 200; res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + (key === 'under10k' ? 120 : 3600) + ', stale-while-revalidate=600');
    return res.end(render({ title: pg.t, desc: pg.d, url: url, ld: ldList }));
  } catch (e) {
    console.error('page render failed', e);
    res.statusCode = 200; res.setHeader('Cache-Control', 'no-store');
    try { return res.end(template()); } catch (e2) { res.statusCode = 500; return res.end('Temporarily unavailable'); }
  }
};
module.exports._render = render;

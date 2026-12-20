'use strict';
const S = require('../lib/seo');

const x = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const day = v => { const d = new Date(/^\d+$/.test(String(v)) ? Number(v) : v); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };

module.exports = async (req, res) => {
  let products, cats;
  try { [products, cats] = await Promise.all([S.getProducts(), S.getCategories()]); }
  catch (e) { console.error('sitemap:', e.message); return S.failure(res); }

  const urls = [{ loc: S.SITE + '/', pr: '1.0' }];
  cats.filter(c => products.some(p => p.cat === c.id)).forEach(c => urls.push({ loc: S.SITE + c.path, pr: '0.8' }));
  products.forEach(p => urls.push({ loc: S.SITE + S.productPath(p), pr: '0.6', mod: day(p.addedAt) }));

  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => `  <url><loc>${x(u.loc)}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ''}<priority>${u.pr}</priority></url>`).join('\n') +
    '\n</urlset>\n';
  S.send(res, 200, xml, 'application/xml; charset=utf-8', 'public, s-maxage=3600, stale-while-revalidate=86400');
};

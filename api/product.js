'use strict';
const S = require('../lib/seo');

const AVAIL = { in: 'https://schema.org/InStock', out: 'https://schema.org/OutOfStock', order: 'https://schema.org/PreOrder' };
const STOCK_TXT = { in: ['in', '● В наявності'], out: ['order', '● Немає в наявності'], order: ['order', '● Під замовлення'] };

function specsHtml(specs) {
  const lines = String(specs || '').split(/\\n|\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) return '';
  return '<ul class="pp-specs">' + lines.map(l => {
    const i = l.indexOf(':');
    return i > 0 ? `<li><span>${S.esc(l.slice(0, i))}</span><b>${S.esc(l.slice(i + 1).trim())}</b></li>` : `<li><b>${S.esc(l)}</b></li>`;
  }).join('') + '</ul>';
}

module.exports = async (req, res) => {
  let products, cats;
  try { [products, cats] = await Promise.all([S.getProducts(), S.getCategories()]); }
  catch (e) { console.error('product page:', e.message); return S.failure(res); }

  let slug = (req.query && req.query.slug) || '';
  try { slug = decodeURIComponent(String(slug)); } catch (e) { slug = String(slug); }
  slug = slug.toLowerCase().replace(/\/+$/, '');

  let p = products.find(x => S.productSlug(x) === slug);
  if (!p) { // старе/змінене ім'я: шукаємо за id в кінці адреси
    p = products.filter(x => slug === S.idSlug(x.id) || slug.endsWith('-' + S.idSlug(x.id)))
      .sort((a, b) => S.idSlug(b.id).length - S.idSlug(a.id).length)[0];
  }
  if (!p) return S.notFound(res, cats);
  if (S.productSlug(p) !== slug) return S.redirect(res, S.productPath(p));

  const cat = cats.find(c => c.id === p.cat) || { name: 'Каталог', path: '/#catalog' };
  const url = S.SITE + S.productPath(p);
  const title = (p.title + ' — купити | ' + S.BRAND).length <= 62 ? p.title + ' — купити | ' + S.BRAND : p.title + ' | ' + S.BRAND;
  let base = S.plain(p.short || p.desc);
  if (base && !/[.!?…]$/.test(base)) base += '.';
  const description = S.trimTo((base ? base + ' ' : '') + 'Ціна ' + S.fmt(p.price).replace(/\u00a0/g, ' ') + '. Ручна робота, доставка по Україні.', 158);

  const disc = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  const [stCls, stTxt] = STOCK_TXT[p.stock] || STOCK_TXT.in;
  const descParas = String(p.desc).split(/\\n|\r?\n/).map(s => s.trim()).filter(Boolean).map(s => `<p>${S.esc(s)}</p>`).join('');

  const thumbs = p.images.length > 1 ? `<div class="pp-thumbs">${p.images.map((u, i) =>
    `<button type="button" class="pp-thumb${i === 0 ? ' active' : ''}" data-src="${S.esc(u)}" aria-label="Фото ${i + 1}"><img src="${S.esc(u)}" alt="${S.esc(p.title)} — фото ${i + 1}" loading="lazy" width="80" height="80"></button>`).join('')}</div>` : '';

  const options = p.options.length ? `<div class="pp-options"><label for="ppOpt">Оберіть варіант</label><select id="ppOpt">${p.options.map(o => `<option value="${S.esc(o)}">${S.esc(o)}</option>`).join('')}</select></div>` : '';
  const action = p.stock === 'order'
    ? '<a class="btn btn-primary" href="/#order-quiz">Замовити індивідуально</a>'
    : p.stock === 'out' ? '<button class="btn btn-primary" disabled style="opacity:.5;cursor:not-allowed">Немає в наявності</button>'
    : `<button class="btn btn-primary" id="ppAdd" data-id="${S.esc(p.id)}">Додати до кошика</button>`;

  const related = products.filter(x => x.id !== p.id)
    .sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4)
    .map(x => S.card(x, (cats.find(c => c.id === x.cat) || {}).name)).join('');

  const body = `<main class="pp"><div class="wrap">
  <nav class="pp-crumbs" aria-label="Навігація"><a href="/">Головна</a><span>›</span><a href="${S.esc(cat.path)}">${S.esc(cat.name)}</a><span>›</span><span>${S.esc(p.title)}</span></nav>
  <article class="pp-grid">
    <div class="pp-gallery">
      <div class="pp-main"><img id="ppMain" src="${S.esc(p.images[0])}" alt="${S.esc(p.title)}" width="800" height="800" fetchpriority="high"></div>
      ${thumbs}
    </div>
    <div class="pp-info">
      <a class="pp-cat" href="${S.esc(cat.path)}">${S.esc(cat.name)}</a>
      <h1>${S.esc(p.title)}</h1>
      <div class="pp-price-row"><span class="pp-price">${S.fmt(p.price)}</span>${p.old > p.price ? `<span class="pp-old">${S.fmt(p.old)}</span><span class="badge badge-sale">-${disc}%</span>` : ''}</div>
      <p class="pp-stock ${stCls}">${stTxt}</p>
      <div class="pp-desc">${descParas || (p.short ? `<p>${S.esc(p.short)}</p>` : '')}</div>
      ${specsHtml(p.specs)}
      ${options}
      <div class="pp-actions">
        ${action}
        <button type="button" class="btn btn-outline" id="ppShare">Поділитися</button>
      </div>
      <ul class="pp-trust">
        <li>Ручна робота, кожен виріб унікальний</li>
        <li>Доставка Новою Поштою та Укрпоштою по Україні, самовивіз у Києві</li>
        <li>Можемо зробити схожий виріб на замовлення — <a href="/#order-quiz">заповніть анкету</a></li>
      </ul>
    </div>
  </article>
  ${related ? `<section class="pp-related"><h2>Вам також сподобається</h2><div class="products-grid">${related}</div></section>` : ''}
</div></main>`;

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Product', name: p.title,
      image: p.images.map(S.absUrl), description: S.plain(p.desc || p.short) || p.title,
      ...(p.sku ? { sku: p.sku } : {}),
      brand: { '@type': 'Brand', name: S.BRAND }, category: cat.name,
      offers: { '@type': 'Offer', url, priceCurrency: 'UAH', price: String(p.price), availability: AVAIL[p.stock] || AVAIL.in,
        itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: S.BRAND } }
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Головна', item: S.SITE + '/' },
        { '@type': 'ListItem', position: 2, name: cat.name, item: S.SITE + (cat.path.startsWith('/#') ? '/' : cat.path) },
        { '@type': 'ListItem', position: 3, name: p.title, item: url }
      ]
    }
  ];

  S.send(res, 200, S.layout({ title, description, path: S.productPath(p), image: p.images[0], ogType: 'product', jsonld: ld, body, cats }));
};

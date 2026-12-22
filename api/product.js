'use strict';
const S = require('../lib/seo');

const AVAIL = { in: 'https://schema.org/InStock', out: 'https://schema.org/OutOfStock', order: 'https://schema.org/PreOrder' };

function specsHtml(specs) {
  const lines = String(specs || '').split(/\\n|\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) return '';
  return '<ul class="pp-specs">' + lines.map(l => {
    const i = l.indexOf(':');
    return i > 0 ? `<li><span>${S.esc(l.slice(0, i))}</span><b>${S.esc(l.slice(i + 1).trim())}</b></li>` : `<li><b>${S.esc(l)}</b></li>`;
  }).join('') + '</ul>';
}
const paras = t => String(t || '').split(/\\n|\r?\n/).map(s => s.trim()).filter(Boolean).map(s => `<p>${S.esc(s)}</p>`).join('');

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

  const cat = cats.find(c => c.id === p.cat) || { name: 'Каталог', path: '/#catalog', i18nKey: 'catalog_title' };
  const url = S.SITE + S.productPath(p);
  const title = (p.title + ' — купити | ' + S.BRAND).length <= 62 ? p.title + ' — купити | ' + S.BRAND : p.title + ' | ' + S.BRAND;
  const titleEn = (p.title_en || p.title) + ' — buy | ' + S.BRAND;
  let base = S.plain(p.short || p.desc);
  if (base && !/[.!?…]$/.test(base)) base += '.';
  const description = S.trimTo((base ? base + ' ' : '') + 'Ціна ' + S.fmt(p.price).replace(/\u00a0/g, ' ') + '. Ручна робота, доставка по Україні.', 158);

  const thumbs = p.images.length > 1 ? `<div class="pp-thumbs">${p.images.map((u, i) =>
    `<button type="button" class="pp-thumb${i === 0 ? ' active' : ''}" data-src="${S.esc(u)}" aria-label="Фото ${i + 1}"><img src="${S.esc(u)}" alt="${S.esc(p.title)} — фото ${i + 1}" loading="lazy" width="80" height="80"></button>`).join('')}</div>` : '';

  const stockHtml = p.stock === 'in' ? '<p class="pp-stock in">● <span data-i18n="in_stock_label">В наявності</span></p>'
    : p.stock === 'out' ? '<p class="pp-stock order">● <span data-i18n="pp_out_of_stock">Немає в наявності</span></p>'
    : '<p class="pp-stock order">● <span data-i18n="order_label">Під замовлення</span></p>';

  // значення варіанта лишається українським (кошик, замовлення), підпис — англійський за наявності
  const options = p.options.length ? `<div class="pp-options"><label for="ppOpt" data-i18n="pp_choose_variant">Оберіть варіант</label><select id="ppOpt">${p.options.map((o, i) => `<option value="${S.esc(o)}"${S.attrEn(p.options_en[i])}>${S.esc(o)}</option>`).join('')}</select></div>` : '';
  const action = p.stock === 'order'
    ? '<a class="btn btn-primary" href="/#order-quiz" data-i18n="pp_order_custom">Замовити індивідуально</a>'
    : p.stock === 'out' ? '<button class="btn btn-primary" disabled style="opacity:.5;cursor:not-allowed" data-i18n="pp_out_of_stock">Немає в наявності</button>'
    : `<button class="btn btn-primary" id="ppAdd" data-id="${S.esc(p.id)}" data-i18n="add_to_cart">Додати до кошика</button>`;

  // опис: окремі блоки для UA / EN (перемикаються CSS за мовою сторінки)
  const descUa = paras(p.desc) || (p.short ? `<p${S.attrEn(p.short_en)}>${S.esc(p.short)}</p>` : '');
  const descEn = paras(p.desc_en);
  const descHtml = descEn ? `<div class="pp-desc" data-only="ua">${descUa}</div><div class="pp-desc" data-only="en">${descEn}</div>` : `<div class="pp-desc">${descUa}</div>`;

  // характеристики: окремі блоки UA / EN (перемикаються за мовою сторінки)
  const specsUa = specsHtml(p.specs), specsEn = specsHtml(p.specs_en);
  const specsBlock = specsEn ? (specsUa ? specsUa.replace('<ul class="pp-specs">', '<ul class="pp-specs" data-only="ua">') : '') + specsEn.replace('<ul class="pp-specs">', '<ul class="pp-specs" data-only="en">') : specsUa;

  const related = products.filter(x => x.id !== p.id)
    .sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4)
    .map(x => S.card(x, cats.find(c => c.id === x.cat))).join('');

  const body = `<main class="pp"><div class="wrap">
  <nav class="pp-crumbs" aria-label="Навігація"><a href="/" data-i18n="pp_home">Головна</a><span>›</span><a href="${S.esc(cat.path)}"${S.catAttr(cat)}>${S.esc(cat.name)}</a><span>›</span><span${S.attrEn(p.title_en)}>${S.esc(p.title)}</span></nav>
  <article class="pp-grid">
    <div class="pp-gallery">
      <div class="pp-main"><img id="ppMain" src="${S.esc(p.images[0])}" alt="${S.esc(p.title)}" width="800" height="800" fetchpriority="high"><div class="card-badge">${S.badges(p)}</div></div>
      ${thumbs}
    </div>
    <div class="pp-info">
      <a class="pp-cat" href="${S.esc(cat.path)}"${S.catAttr(cat)}>${S.esc(cat.name)}</a>
      <h1${S.attrEn(p.title_en)}>${S.esc(p.title)}</h1>
      <div class="pp-price-row"><span class="pp-price">${S.fmt(p.price)}</span>${p.old > p.price ? `<span class="pp-old">${S.fmt(p.old)}</span>` : ''}</div>
      ${stockHtml}
      ${descHtml}
      ${specsBlock}
      ${options}
      <div class="pp-actions">
        ${action}
        <button type="button" class="btn btn-outline pp-wish" data-wish="${S.esc(p.id)}">${S.HEART}<span data-wish-label data-i18n="pp_to_wish">В обране</span></button>
        <button type="button" class="btn btn-outline" id="ppShare" data-i18n="pp_share">Поділитися</button>
      </div>
      <ul class="pp-trust">
        <li data-i18n="pp_trust1">Ручна робота, кожен виріб унікальний</li>
        <li data-i18n="pp_trust2">Доставка Новою Поштою та Укрпоштою по Україні, самовивіз у Києві</li>
        <li data-i18n="pp_trust3">Можемо зробити схожий виріб на замовлення — <a href="/#order-quiz">заповніть анкету</a></li>
      </ul>
    </div>
  </article>
  ${related ? `<section class="pp-related"><h2 data-i18n="pp_related">Вам також сподобається</h2><div class="products-grid">${related}</div></section>` : ''}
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

  S.send(res, 200, S.layout({ title, titleEn, description, path: S.productPath(p), image: p.images[0], ogType: 'product', jsonld: ld, body, cats }));
};

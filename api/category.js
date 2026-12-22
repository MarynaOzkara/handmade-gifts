'use strict';
const S = require('../lib/seo');

module.exports = async (req, res) => {
  let products, cats;
  try { [products, cats] = await Promise.all([S.getProducts(), S.getCategories()]); }
  catch (e) { console.error('category page:', e.message); return S.failure(res); }

  const q = req.query || {};
  let cat;
  if (q.page) cat = cats.find(c => !c.custom && c.seo.slug === String(q.page));
  else if (q.custom) { let id = String(q.custom); try { id = decodeURIComponent(id); } catch (e) {} cat = cats.find(c => c.custom && c.id === id); }
  if (!cat) return S.notFound(res, cats);

  const items = products.filter(p => p.cat === cat.id);
  const url = S.SITE + cat.path;
  const cards = items.map(p => S.card(p, cat)).join('');
  const others = cats.filter(c => c.id !== cat.id && products.some(p => p.cat === c.id))
    .map(c => `<a class="pp-chip" href="${S.esc(c.path)}"${S.catAttr(c)}>${S.esc(c.name)}</a>`).join('');

  const body = `<main class="pp"><div class="wrap">
  <nav class="pp-crumbs" aria-label="Навігація"><a href="/" data-i18n="pp_home">Головна</a><span>›</span><span${S.catAttr(cat)}>${S.esc(cat.name)}</span></nav>
  <header class="cat-head">
    <h1${S.attrEn(cat.seo.h1_en)}>${S.esc(cat.seo.h1)}</h1>
    <p class="cat-intro"${S.attrEn(cat.seo.intro_en)}>${S.esc(cat.seo.intro)}</p>
    ${cat.seo.cta ? '<a class="btn btn-primary" href="/#order-quiz" style="display:inline-flex;margin-top:14px" data-i18n="cat_fill_form">Заповнити анкету</a>' : ''}
  </header>
  ${cards ? `<div class="products-grid">${cards}</div>` : `<div class="pp-empty"><p data-i18n="cat_empty">Товарів у цій категорії поки немає. Подивіться інші розділи або замовте виріб індивідуально.</p><a class="btn btn-primary" href="/#order-quiz" style="display:inline-flex" data-i18n="footer_order">Індивідуальне замовлення</a></div>`}
  ${others ? `<section class="pp-related"><h2 data-i18n="cat_other">Інші розділи</h2><div class="pp-chips">${others}</div></section>` : ''}
</div></main>`;

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: cat.seo.h1, description: cat.seo.description, url,
      mainEntity: { '@type': 'ItemList', itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: S.SITE + S.productPath(p), name: p.title })) }
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Головна', item: S.SITE + '/' },
        { '@type': 'ListItem', position: 2, name: cat.name, item: url }
      ]
    }
  ];

  S.send(res, 200, S.layout({
    title: cat.seo.title, titleEn: cat.seo.title_en, description: cat.seo.description, path: cat.path, image: items[0] && items[0].images[0],
    noindex: !items.length, jsonld: ld, body, cats
  }));
};

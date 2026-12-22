'use strict';
/* Motty Handmade — спільна логіка для серверних сторінок (Vercel).
   Slug-функція має збігатися з _slug() у js/catalog.js. */

const SITE = (process.env.SITE_URL || 'https://motty-handmade.com').replace(/\/$/, '');
const SB_URL = process.env.SUPABASE_URL || 'https://vabcrkeaboessvcqsexp.supabase.co';
const SB_KEY = process.env.SUPABASE_KEY || 'sb_publishable_xxMv73seH3m6lP2dkPQPIg_DZZqOASj';
const BRAND = 'Motty Handmade';
const SOCIAL = ['https://instagram.com/Motty_handmade', 'https://t.me/Motty-Handmade'];

/* ───────── утиліти ───────── */
const esc = v => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const jsonLd = obj => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const plain = s => String(s == null ? '' : s).replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();
const fmt = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₴';
function trimTo(s, n) {
  s = plain(s); if (s.length <= n) return s;
  const cut = s.slice(0, n - 1); const i = cut.lastIndexOf(' ');
  return (i > n * 0.6 ? cut.slice(0, i) : cut).replace(/[,;:\-–—\s]+$/, '') + '…';
}

const TR = {а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ye',ж:'zh',з:'z',и:'y',і:'i',ї:'yi',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ь:'',ю:'yu',я:'ya',ы:'y',э:'e',ъ:''};
const slugify = t => String(t || '').toLowerCase().split('').map(c => TR[c] !== undefined ? TR[c] : c)
  .join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
const idSlug = id => String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const productSlug = p => (slugify(p.title) ? slugify(p.title) + '-' : '') + idSlug(p.id);
const productPath = p => '/product/' + productSlug(p);

/* ───────── категорії ───────── */
const CAT_SEO = {
  decor: {
    slug: 'dekor',
    h1_en: "Handmade home décor", intro_en: "Home décor by Motty Handmade: decoupage, pieces made of epoxy resin, wood, glass and clay. Every item is made by hand, so even similar models differ slightly. It makes an original gift for a housewarming, a birthday or a holiday.", title_en: "Handmade home décor — buy a gift | Motty", h1: 'Декор для дому ручної роботи',
    title: 'Декор для дому ручної роботи — купити подарунок | Motty',
    description: 'Декор для дому ручної роботи: вироби з епоксидної смоли, дерева та глини. Стильний подарунок на новосілля та свята. Доставка по всій Україні.',
    intro: 'Декор для дому від Motty Handmade: декупаж, вироби з епоксидної смоли, дерева, скла та глини. Кожну річ майстер робить вручну, тому навіть схожі моделі трохи відрізняються. Такий декор стане оригінальним подарунком на новосілля, день народження чи свято.'
  },
  jewelry: {
    slug: 'prykrasy',
    h1_en: "Handmade epoxy resin pendants and earrings", intro_en: "Handmade jewelry: pendants and earrings made of epoxy resin, with dried flowers and patterns. Each piece is made separately, so it is one of a kind. A lovely gift for a girlfriend, mum or friend.", title_en: "Handmade epoxy resin pendants and earrings | Motty", h1: 'Кулони та сережки з епоксидної смоли ручної роботи',
    title: 'Кулони та сережки з епоксидної смоли ручної роботи | Motty',
    description: 'Прикраси з епоксидної смоли ручної роботи: кулони з квітами, сережки. Оригінальний подарунок дівчині, мамі, подрузі. Доставка по Україні.',
    intro: 'Прикраси ручної роботи: кулони та сережки з епоксидної смоли, з сухоцвітами та візерунками. Кожну прикрасу майстер виготовляє окремо, тому вона неповторна. Чудовий подарунок дівчині, мамі чи подрузі.'
  },
  figures: {
    slug: 'figurky',
    h1_en: "Handmade polymer clay figurines", intro_en: "Original polymer clay figurines: animals, fairytale characters and themed sets. Each figurine is sculpted by hand and has its own character. An original gift for children and adults alike.", title_en: "Handmade polymer clay figurines — buy | Motty", h1: 'Фігурки з полімерної глини ручної роботи',
    title: 'Фігурки з полімерної глини ручної роботи — купити | Motty',
    description: 'Авторські фігурки з полімерної глини: тварини, єдинороги, набори. Оригінальний подарунок дитині та дорослому. Доставка Новою Поштою по Україні.',
    intro: 'Авторські фігурки з полімерної глини: тварини, казкові персонажі та тематичні набори. Кожну фігурку ліплять вручну, тому в неї свій характер. Оригінальний подарунок і дитині, і дорослому.'
  },
  holidays: {
    slug: 'podarunky-do-sviat',
    h1_en: "Handmade gifts for holidays and Halloween", intro_en: "Holiday gifts from the maker: themed sets for Halloween, New Year and other occasions. Everything is handmade. Order in advance so your gift arrives on time.", title_en: "Handmade holiday and Halloween gifts | Motty", h1: 'Подарунки до свят і на Хелловін ручної роботи',
    title: 'Подарунки до свят і на Хелловін ручної роботи | Motty',
    description: 'Тематичні набори й декор до свят та на Хелловін від майстра. Оригінальні подарунки, яких немає в магазинах. Замовте онлайн, доставка по Україні.',
    intro: 'Подарунки до свят від майстра: тематичні набори на Хелловін, Новий рік та інші події. Усе зроблено вручну. Замовляйте заздалегідь, щоб подарунок прийшов вчасно.'
  },
  print3d: {
    slug: '3d-druk',
    h1_en: "3D printing to order: original gifts", intro_en: "Pieces created with 3D printing and hand finishing. Choose from what is in stock or order from your own sketch.", title_en: "3D printing to order — original gifts | Motty", h1: '3D-друк на замовлення: оригінальні подарунки',
    title: '3D-друк на замовлення — оригінальні подарунки | Motty',
    description: 'Вироби з 3D-друку та ручного оздоблення: сувеніри, декор, персональні подарунки. Можна замовити за вашим ескізом. Доставка по Україні.',
    intro: 'Вироби, створені за допомогою 3D-друку та ручного оздоблення. Можна вибрати з наявних або замовити за власним ескізом.'
  },
  personal: {
    slug: 'podarunok-na-zamovlennia',
    h1_en: "Custom gift made to order", intro_en: "A personal gift made to order: describe your idea, sizes and wishes, and the maker will create a one-of-a-kind piece. We work with epoxy resin, polymer clay and wood.", title_en: "Custom gift made to order — Motty Handmade", h1: 'Індивідуальний подарунок на замовлення',
    title: 'Індивідуальний подарунок на замовлення — Motty Handmade',
    description: 'Створимо унікальний подарунок за вашим ескізом: епоксидна смола, глина, дерево. Пройдіть квіз — майстер зв\'яжеться з вами. Доставка по Україні.',
    intro: 'Персональний подарунок на замовлення: опишіть ідею, розміри та побажання, і майстер створить унікальний виріб. Працюємо з епоксидною смолою, полімерною глиною та деревом.',
    cta: true
  }
};
const BUILTIN_ORDER = ['decor', 'jewelry', 'figures', 'holidays', 'print3d', 'personal'];
const BUILTIN_NAMES = { decor: 'Декор для дому', jewelry: 'Прикраси', figures: 'Фігурки', holidays: 'До свят', print3d: '3D-друк', personal: 'Персональний подарунок' };

function buildCategories(customRows) {
  const list = BUILTIN_ORDER.map(id => ({
    id, name: BUILTIN_NAMES[id], i18nKey: 'cat_' + id, path: '/' + CAT_SEO[id].slug, seo: CAT_SEO[id], custom: false
  }));
  (customRows || []).forEach(c => {
    if (!c || !c.id || BUILTIN_NAMES[c.id]) return;
    const name = plain(c.name); if (!name) return;
    const nameEn = plain(c.name_en);
    list.push({
      id: c.id, name, nameEn, path: '/catalog/' + encodeURIComponent(c.id), custom: true,
      seo: {
        ...(nameEn ? {
          h1_en: nameEn + ' — handmade', title_en: trimTo(nameEn + ' — handmade | Motty', 60),
          intro_en: nameEn + ': original handmade pieces from Motty Handmade. Each item is made by hand and makes an original gift.'
        } : {}),
        slug: 'catalog/' + c.id, h1: name + ' ручної роботи',
        title: trimTo(name + ' ручної роботи — купити | Motty', 60),
        description: trimTo(name + ': авторські вироби ручної роботи від Motty Handmade. Оригінальні подарунки з доставкою по Україні.', 158),
        intro: name + ': авторські вироби ручної роботи від Motty Handmade. Кожна річ створена вручну і стане оригінальним подарунком.'
      }
    });
  });
  return list;
}

/* ───────── мова: атрибути для клієнтського перемикача ───────── */
const attrEn = en => en ? ` data-en="${esc(en)}"` : '';
const catAttr = c => c && c.i18nKey ? ` data-i18n="${c.i18nKey}"` : attrEn(c && c.nameEn);
const HEART = '<svg width="15" height="15" fill="none" stroke="var(--acc)" stroke-width="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
function badges(p) {
  let b = '';
  if (p.badge === 'hit') b += '<span class="badge badge-hit" data-en="Best seller">Хіт продажу</span>';
  if (p.badge === 'new') b += '<span class="badge badge-new" data-en="New arrival">Новинка</span>';
  if (p.old > p.price) b += `<span class="badge badge-sale">-${Math.round((1 - p.price / p.old) * 100)}%</span>`;
  return b;
}
const stockLabel = st => st === 'in' ? '<span class="card-stock in">● <span data-i18n="in_stock_label">В наявності</span></span>'
  : st === 'out' ? '<span class="card-stock order">● <span data-i18n="pp_out_of_stock">Немає в наявності</span></span>'
  : '<span class="card-stock order">● <span data-i18n="order_label">Під замовлення</span></span>';

/* ───────── дані Supabase ───────── */
async function sb(path) {
  const r = await fetch(SB_URL + '/rest/v1/' + path, {
    headers: { apikey: SB_KEY, Accept: 'application/json' },
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  return r.json();
}
const okImg = u => typeof u === 'string' && /^(https?:\/\/|\/)/.test(u);
const absUrl = u => /^https?:\/\//.test(u) ? u : SITE + (u.startsWith('/') ? u : '/' + u);

function normProduct(p) {
  return {
    id: String(p.id), sku: p.sku || '', title: plain(p.title), title_en: plain(p.title_en), badge: p.badge || '', cat: p.category || '',
    price: Number(p.price) || 0, old: Number(p.old_price) || 0, stock: p.stock || 'in',
    short: plain(p.short_description), short_en: plain(p.short_description_en), desc: String(p.description || ''), desc_en: String(p.description_en || ''), specs: String(p.specifications || ''), specs_en: String(p.specifications_en || ''),
    options: Array.isArray(p.options) ? p.options.map(plain).filter(Boolean) : [],
    options_en: Array.isArray(p.options_en) ? p.options_en.map(plain) : [],
    images: (Array.isArray(p.images) ? p.images : []).filter(okImg),
    addedAt: p.added_at
  };
}
async function getProducts() {
  const rows = await sb('products?select=*');
  return rows.map(normProduct).filter(p => p.title && p.price > 0 && p.images.length)
    .sort((a, b) => (Number(b.addedAt) || 0) - (Number(a.addedAt) || 0));
}
async function getCategories() {
  let rows = [];
  try { rows = await sb('categories?select=*&order=sort.asc'); } catch (e) { /* таблиці може не бути */ }
  return buildCategories(rows);
}

/* ───────── HTML-каркас ───────── */
const ICON = {
  bag: '<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>',
  heart: '<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
};

function header() {
  return `<header>
  <div class="topbar"><div class="topbar-inner">
    <span class="topbar-span"><svg class="topbar-icon" width="18" height="18"><use href="/assets/symbol-defs.svg#icon-track"></use></svg><span data-i18n="topbar_delivery">Безкоштовна доставка від <b>2 000 ₴</b></span></span>
    <span class="topbar-span"><svg class="topbar-icon" width="20" height="20"><use href="/assets/symbol-defs.svg#icon-hands"></use></svg><span data-i18n="topbar_handmade">Ручна робота в одному екземплярі</span></span>
    <span class="topbar-span"><svg class="topbar-icon" width="16" height="16"><use href="/assets/symbol-defs.svg#icon-wander-stick"></use></svg><span data-i18n="topbar_custom">Зробимо на замовлення</span></span>
  </div></div>
  <nav class="nav"><div class="nav-inner">
    <a class="logo-link" href="/"><img src="/assets/logo.svg" width="40" height="40" alt="Motty Handmade — логотип"><p class="logo-title">Motty<small>Handmade</small></p></a>
    <ul class="nav-links">
      <li><a href="/#catalog" data-i18n="nav_catalog">Каталог</a></li>
      <li><a href="/#order-quiz" data-i18n="nav_custom">Індивідуально</a></li>
      <li><a href="/#gift-picker" data-i18n="nav_gifts">Ідеї подарунку</a></li>
      <li><a href="/#about" data-i18n="nav_about">Про нас</a></li>
      <li><a href="/#faq" data-i18n="nav_faq">Питання</a></li>
    </ul>
    <div class="nav-actions">
      <div class="lang-switcher">
        <button type="button" class="lang-btn active" data-lang="ua" onclick="PageLang.set('ua')">UA</button>
        <button type="button" class="lang-btn" data-lang="en" onclick="PageLang.set('en')">EN</button>
      </div>
      <a class="nav-icon-btn" href="/?wishlist=1" aria-label="Вибране / Wishlist">${ICON.heart}<span class="nav-badge wish-badge" style="display:none">0</span></a>
      <a class="nav-icon-btn" href="/cart.html" aria-label="Кошик / Cart">${ICON.bag}<span class="nav-badge cart-badge" style="display:none">0</span></a>
    </div>
  </div></nav>
</header>`;
}

function footer(cats) {
  const catLinks = (cats || []).map(c => `<a href="${esc(c.path)}"${catAttr(c)}>${esc(c.name)}</a>`).join('\n        ');
  return `<footer class="footer"><div class="wrap">
  <div class="footer-grid">
    <div>
      <div class="footer-logo"><a class="footer-logo-link" href="/"><img src="/assets/logo-footer.svg" width="40" height="40" alt="Motty Handmade"><p class="logo-title">Motty<small>Handmade</small></p></a></div>
      <p data-i18n="footer_desc">Авторські подарунки ручної роботи з Києва.</p>
    </div>
    <div class="footer-col"><h5 data-i18n="footer_catalog">Каталог</h5>
        ${catLinks}
    </div>
    <div class="footer-col"><h5 data-i18n="footer_info">Інформація</h5>
      <a href="/#about" data-i18n="footer_about">Про нас</a><a href="/#faq" data-i18n="footer_faq">FAQ</a><a href="/#gift-picker" data-i18n="footer_picker">Підібрати подарунок</a><a href="/#order-quiz" data-i18n="footer_order">Індивідуальне замовлення</a><a href="/cart.html" data-i18n="footer_cart">Кошик</a>
    </div>
    <div class="footer-col"><h5 data-i18n="footer_contacts">Контакти</h5>
      <a href="tel:+380951535325">+380 95 153 53 25</a>
      <a href="https://instagram.com/Motty_handmade" target="_blank" rel="noopener">@Motty_handmade</a>
      <a href="mailto:info@motty-handmade.com">info@motty-handmade.com</a>
      <a data-i18n="footer_address">Київ · щодня 9:00–20:00</a>
    </div>
  </div>
  <div class="footer-bottom"><p data-i18n="footer_copy">© ${new Date().getFullYear()} Motty Handmade. Усі права захищено.</p><p data-i18n="footer_tag">Авторські вироби ручної роботи</p></div>
</div></footer>`;
}

function layout(o) {
  const canonical = SITE + (o.path || '/');
  const og = o.image ? absUrl(o.image) : SITE + '/assets/slider/gift1.jpg';
  const ld = (o.jsonld || []).map(j => `<script type="application/ld+json">${jsonLd(j)}</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${esc(canonical)}">
${o.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:site_name" content="${BRAND}">
<meta property="og:locale" content="uk_UA">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(og)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="shortcut icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/base.css">
<link rel="stylesheet" href="/css/shop.css">
<link rel="stylesheet" href="/css/product.css">
${ld}
</head>
<body>
${header()}
${o.body}
${footer(o.cats)}
<div id="toast" class="toast"></div>
<script>window.PAGE_TITLES=${jsonLd({ ua: o.title, en: o.titleEn || o.title })};</script>
<script src="/js/i18n.js"></script>
<script src="/js/pagelang.js"></script>
</body>
</html>`;
}

/* ───────── картка товару (для списків) ───────── */
function card(p, cat) {
  const href = esc(productPath(p));
  return `<div class="product-card">
  <div class="card-img">
    <a class="card-img-link" href="${href}" aria-label="${esc(p.title)}"><img src="${esc(p.images[0])}" alt="${esc(p.title)}" loading="lazy" width="600" height="600"></a>
    <div class="card-badge">${badges(p)}</div>
    <button type="button" class="card-wish" data-wish="${esc(p.id)}" aria-label="Wishlist">${HEART}</button>
  </div>
  <div class="card-body">
    <a class="card-body-link" href="${href}">
      ${cat ? `<span class="card-cat"${catAttr(cat)}>${esc(cat.name)}</span>` : ''}
      <h3 class="card-title"${attrEn(p.title_en)}>${esc(p.title)}</h3>
      ${p.short ? `<p class="card-short"${attrEn(p.short_en ? trimTo(p.short_en, 90) : '')}>${esc(trimTo(p.short, 90))}</p>` : ''}
      ${stockLabel(p.stock)}
    </a>
    <div class="card-footer" style="margin-top:10px"><div class="card-prices"><span class="card-price">${fmt(p.price)}</span>${p.old > p.price ? `<span class="card-old">${fmt(p.old)}</span><span class="card-discount">-${Math.round((1 - p.price / p.old) * 100)}%</span>` : ''}</div></div>
  </div>
</div>`;
}

/* ───────── відповіді ───────── */
function send(res, status, body, type, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', type || 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'public, s-maxage=300, stale-while-revalidate=86400');
  res.end(body);
}
function redirect(res, to) {
  res.statusCode = 301; res.setHeader('Location', to);
  res.setHeader('Cache-Control', 'public, s-maxage=3600'); res.end();
}
function notFound(res, cats) {
  const body = layout({
    title: 'Сторінку не знайдено | ' + BRAND, titleEn: 'Page not found | ' + BRAND,
    description: 'Такої сторінки немає. Перегляньте каталог авторських подарунків ручної роботи.',
    path: '/', noindex: true, cats,
    body: `<main class="pp"><div class="wrap"><div class="pp-empty"><h1 data-i18n="pp_404_title">Сторінку не знайдено</h1><p data-i18n="pp_404_text">Можливо, товар уже продано або адреса змінилася.</p><a class="btn btn-primary" href="/#catalog" style="display:inline-flex" data-i18n="pp_to_catalog">До каталогу</a></div></div></main>`
  });
  send(res, 404, body, null, 'public, s-maxage=60');
}
function failure(res) {
  send(res, 503, '<!DOCTYPE html><meta charset="utf-8"><title>Тимчасова помилка</title><p>Тимчасова помилка. Спробуйте за хвилину: <a href="/">на головну</a>.</p>', null, 'no-store');
}

module.exports = {
  SITE, BRAND, SOCIAL, esc, jsonLd, plain, fmt, trimTo, attrEn, catAttr, HEART, badges, stockLabel, slugify, idSlug, productSlug, productPath,
  CAT_SEO, buildCategories, getProducts, getCategories, layout, card, absUrl, send, redirect, notFound, failure
};

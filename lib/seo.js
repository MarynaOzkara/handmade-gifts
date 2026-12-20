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
    slug: 'dekor', h1: 'Декор для дому ручної роботи',
    title: 'Декор для дому ручної роботи — купити подарунок | Motty',
    description: 'Декор для дому ручної роботи: вироби з епоксидної смоли, дерева та глини. Стильний подарунок на новосілля та свята. Доставка по всій Україні.',
    intro: 'Декор для дому від Motty Handmade: декупаж, вироби з епоксидної смоли, дерева, скла та глини. Кожну річ майстер робить вручну, тому навіть схожі моделі трохи відрізняються. Такий декор стане оригінальним подарунком на новосілля, день народження чи свято.'
  },
  jewelry: {
    slug: 'prykrasy', h1: 'Кулони та сережки з епоксидної смоли ручної роботи',
    title: 'Кулони та сережки з епоксидної смоли ручної роботи | Motty',
    description: 'Прикраси з епоксидної смоли ручної роботи: кулони з квітами, сережки. Оригінальний подарунок дівчині, мамі, подрузі. Доставка по Україні.',
    intro: 'Прикраси ручної роботи: кулони та сережки з епоксидної смоли, з сухоцвітами та візерунками. Кожну прикрасу майстер виготовляє окремо, тому вона неповторна. Чудовий подарунок дівчині, мамі чи подрузі.'
  },
  figures: {
    slug: 'figurky', h1: 'Фігурки з полімерної глини ручної роботи',
    title: 'Фігурки з полімерної глини ручної роботи — купити | Motty',
    description: 'Авторські фігурки з полімерної глини: тварини, єдинороги, набори. Оригінальний подарунок дитині та дорослому. Доставка Новою Поштою по Україні.',
    intro: 'Авторські фігурки з полімерної глини: тварини, казкові персонажі та тематичні набори. Кожну фігурку ліплять вручну, тому в неї свій характер. Оригінальний подарунок і дитині, і дорослому.'
  },
  holidays: {
    slug: 'podarunky-do-sviat', h1: 'Подарунки до свят і на Хелловін ручної роботи',
    title: 'Подарунки до свят і на Хелловін ручної роботи | Motty',
    description: 'Тематичні набори й декор до свят та на Хелловін від майстра. Оригінальні подарунки, яких немає в магазинах. Замовте онлайн, доставка по Україні.',
    intro: 'Подарунки до свят від майстра: тематичні набори на Хелловін, Новий рік та інші події. Усе зроблено вручну. Замовляйте заздалегідь, щоб подарунок прийшов вчасно.'
  },
  print3d: {
    slug: '3d-druk', h1: '3D-друк на замовлення: оригінальні подарунки',
    title: '3D-друк на замовлення — оригінальні подарунки | Motty',
    description: 'Вироби з 3D-друку та ручного оздоблення: сувеніри, декор, персональні подарунки. Можна замовити за вашим ескізом. Доставка по Україні.',
    intro: 'Вироби, створені за допомогою 3D-друку та ручного оздоблення. Можна вибрати з наявних або замовити за власним ескізом.'
  },
  personal: {
    slug: 'podarunok-na-zamovlennia', h1: 'Індивідуальний подарунок на замовлення',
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
    id, name: BUILTIN_NAMES[id], path: '/' + CAT_SEO[id].slug, seo: CAT_SEO[id], custom: false
  }));
  (customRows || []).forEach(c => {
    if (!c || !c.id || BUILTIN_NAMES[c.id]) return;
    const name = plain(c.name); if (!name) return;
    list.push({
      id: c.id, name, path: '/catalog/' + encodeURIComponent(c.id), custom: true,
      seo: {
        slug: 'catalog/' + c.id, h1: name + ' ручної роботи',
        title: trimTo(name + ' ручної роботи — купити | Motty', 60),
        description: trimTo(name + ': авторські вироби ручної роботи від Motty Handmade. Оригінальні подарунки з доставкою по Україні.', 158),
        intro: name + ': авторські вироби ручної роботи від Motty Handmade. Кожна річ створена вручну і стане оригінальним подарунком.'
      }
    });
  });
  return list;
}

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
    id: String(p.id), sku: p.sku || '', title: plain(p.title), cat: p.category || '',
    price: Number(p.price) || 0, old: Number(p.old_price) || 0, stock: p.stock || 'in',
    short: plain(p.short_description), desc: String(p.description || ''), specs: String(p.specifications || ''),
    options: Array.isArray(p.options) ? p.options.map(plain).filter(Boolean) : [],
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
  bag: '<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>'
};

function header() {
  return `<header>
  <div class="topbar"><div class="topbar-inner">
    <span class="topbar-span"><svg class="topbar-icon" width="18" height="18"><use href="/assets/symbol-defs.svg#icon-track"></use></svg><span>Безкоштовна доставка від <b>2 000 ₴</b></span></span>
    <span class="topbar-span"><svg class="topbar-icon" width="20" height="20"><use href="/assets/symbol-defs.svg#icon-hands"></use></svg><span>Ручна робота в одному екземплярі</span></span>
    <span class="topbar-span"><svg class="topbar-icon" width="16" height="16"><use href="/assets/symbol-defs.svg#icon-wander-stick"></use></svg><span>Зробимо на замовлення</span></span>
  </div></div>
  <nav class="nav"><div class="nav-inner">
    <a class="logo-link" href="/"><img src="/assets/logo.svg" width="40" height="40" alt="Motty Handmade — логотип"><p class="logo-title">Motty<small>Handmade</small></p></a>
    <ul class="nav-links">
      <li><a href="/#catalog">Каталог</a></li>
      <li><a href="/#order-quiz">Індивідуально</a></li>
      <li><a href="/#gift-picker">Ідеї подарунку</a></li>
      <li><a href="/#about">Про нас</a></li>
      <li><a href="/#faq">Питання</a></li>
    </ul>
    <div class="nav-actions"><a class="nav-icon-btn" href="/cart.html" aria-label="Кошик">${ICON.bag}<span class="nav-badge cart-badge" style="display:none">0</span></a></div>
  </div></nav>
</header>`;
}

function footer(cats) {
  const catLinks = (cats || []).map(c => `<a href="${esc(c.path)}">${esc(c.name)}</a>`).join('\n        ');
  return `<footer class="footer"><div class="wrap">
  <div class="footer-grid">
    <div>
      <div class="footer-logo"><a class="footer-logo-link" href="/"><img src="/assets/logo-footer.svg" width="40" height="40" alt="Motty Handmade"><p class="logo-title">Motty<small>Handmade</small></p></a></div>
      <p>Авторські подарунки ручної роботи з Києва.</p>
    </div>
    <div class="footer-col"><h5>Каталог</h5>
        ${catLinks}
    </div>
    <div class="footer-col"><h5>Інформація</h5>
      <a href="/#about">Про нас</a><a href="/#faq">Питання</a><a href="/#gift-picker">Підібрати подарунок</a><a href="/#order-quiz">Індивідуальне замовлення</a><a href="/cart.html">Кошик</a>
    </div>
    <div class="footer-col"><h5>Контакти</h5>
      <a href="tel:+380951535325">+380 95 153 53 25</a>
      <a href="https://instagram.com/Motty_handmade" target="_blank" rel="noopener">@Motty_handmade</a>
      <a href="mailto:info@motty-handmade.com">info@motty-handmade.com</a>
      <a>м. Київ · щодня 9:00–20:00</a>
    </div>
  </div>
  <div class="footer-bottom"><p>© ${new Date().getFullYear()} Motty Handmade. Усі права захищено.</p><p>Авторські вироби ручної роботи</p></div>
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
<script>
(function(){
  var CART_KEY='motty_cart';
  function getCart(){try{return JSON.parse(localStorage.getItem(CART_KEY))||[]}catch(e){return[]}}
  function badge(){var n=getCart().reduce(function(s,i){return s+(i.qty||0)},0);document.querySelectorAll('.cart-badge').forEach(function(el){el.textContent=n;el.style.display=n?'flex':'none'})}
  function toast(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show')},2400)}
  badge();
  var add=document.getElementById('ppAdd');
  if(add)add.addEventListener('click',function(){
    var id=add.getAttribute('data-id'),sel=document.getElementById('ppOpt'),opt=sel?sel.value:'';
    var cart=getCart(),key=id+(opt?':'+opt:''),ex=cart.filter(function(i){return i.key===key})[0];
    if(ex){ex.qty++}else{cart.push({key:key,id:id,option:opt,qty:1})}
    try{localStorage.setItem(CART_KEY,JSON.stringify(cart))}catch(e){}
    badge();toast('Додано до кошика ✓');
  });
  var main=document.getElementById('ppMain');
  document.querySelectorAll('.pp-thumb').forEach(function(b){b.addEventListener('click',function(){
    if(main)main.src=b.getAttribute('data-src');
    document.querySelectorAll('.pp-thumb').forEach(function(x){x.classList.remove('active')});b.classList.add('active');
  })});
  var sh=document.getElementById('ppShare');
  if(sh)sh.addEventListener('click',function(){
    var url=location.href;
    if(navigator.share){navigator.share({title:document.title,url:url}).catch(function(){})}
    else if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){toast('Посилання скопійовано')},function(){toast(url)})}
    else{toast(url)}
  });
})();
</script>
</body>
</html>`;
}

/* ───────── картка товару (для списків) ───────── */
function card(p, catName) {
  const disc = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  const stock = p.stock === 'in' ? '<span class="card-stock in">● В наявності</span>'
    : p.stock === 'out' ? '<span class="card-stock order">● Немає в наявності</span>'
    : '<span class="card-stock order">● Під замовлення</span>';
  return `<a class="product-card" href="${esc(productPath(p))}">
  <div class="card-img"><img src="${esc(p.images[0])}" alt="${esc(p.title)}" loading="lazy" width="600" height="600"></div>
  <div class="card-body">
    ${catName ? `<span class="card-cat">${esc(catName)}</span>` : ''}
    <h3 class="card-title">${esc(p.title)}</h3>
    ${p.short ? `<p class="card-short">${esc(trimTo(p.short, 90))}</p>` : ''}
    ${stock}
    <div class="card-footer" style="margin-top:10px"><div class="card-prices"><span class="card-price">${fmt(p.price)}</span>${p.old > p.price ? `<span class="card-old">${fmt(p.old)}</span><span class="card-discount">-${disc}%</span>` : ''}</div></div>
  </div>
</a>`;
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
    title: 'Сторінку не знайдено | ' + BRAND, description: 'Такої сторінки немає. Перегляньте каталог авторських подарунків ручної роботи.',
    path: '/', noindex: true, cats,
    body: `<main class="pp"><div class="wrap"><div class="pp-empty"><h1>Сторінку не знайдено</h1><p>Можливо, товар уже продано або адреса змінилася.</p><a class="btn btn-primary" href="/#catalog" style="display:inline-flex">До каталогу</a></div></div></main>`
  });
  send(res, 404, body, null, 'public, s-maxage=60');
}
function failure(res) {
  send(res, 503, '<!DOCTYPE html><meta charset="utf-8"><title>Тимчасова помилка</title><p>Тимчасова помилка. Спробуйте за хвилину: <a href="/">на головну</a>.</p>', null, 'no-store');
}

module.exports = {
  SITE, BRAND, SOCIAL, esc, jsonLd, plain, fmt, trimTo, slugify, idSlug, productSlug, productPath,
  CAT_SEO, buildCategories, getProducts, getCategories, layout, card, absUrl, send, redirect, notFound, failure
};

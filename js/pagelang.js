/* Motty Handmade — мова, обране і кошик на серверних сторінках (/product/…, категорії).
   Підключається після js/i18n.js. Мова та обране спільні з головною (localStorage). */
(function () {
  'use strict';
  var WISH_KEY = 'motty_wish', CART_KEY = 'motty_cart';
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(m) {
    var el = document.getElementById('toast'); if (!el) return;
    el.textContent = m; el.classList.add('show'); clearTimeout(el._h);
    el._h = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }
  function badges() {
    var c = read(CART_KEY).reduce(function (s, i) { return s + (i.qty || 0); }, 0);
    var w = read(WISH_KEY).length;
    document.querySelectorAll('.cart-badge').forEach(function (el) { el.textContent = c; el.style.display = c ? 'flex' : 'none'; });
    document.querySelectorAll('.wish-badge').forEach(function (el) { el.textContent = w; el.style.display = w ? 'flex' : 'none'; });
  }
  // Тексти з бази (назва, короткий опис…): data-en — англійський варіант, оригінал зберігається
  function swapContent(lang) {
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (el.getAttribute('data-ua') === null) el.setAttribute('data-ua', el.textContent);
      el.textContent = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-ua');
    });
  }
  function wishUI() {
    var w = read(WISH_KEY);
    document.querySelectorAll('[data-wish]').forEach(function (b) {
      var on = w.indexOf(b.getAttribute('data-wish')) >= 0;
      b.classList.toggle('active', on);
      var lab = b.querySelector('[data-wish-label]');
      if (lab) { var key = on ? 'pp_in_wish' : 'pp_to_wish'; lab.setAttribute('data-i18n', key); lab.innerHTML = t(key); }
    });
    badges();
  }
  function setLanguage(lang) { setLang(lang); swapContent(lang); wishUI(); }

  document.addEventListener('click', function (e) {
    var h = e.target.closest('[data-wish]');
    if (h) {
      e.preventDefault();
      var id = h.getAttribute('data-wish'), w = read(WISH_KEY), i = w.indexOf(id);
      if (i >= 0) w.splice(i, 1); else w.push(id);
      write(WISH_KEY, w); wishUI();
      toast(t(i >= 0 ? 'remove_wish' : 'add_to_wish'));
      return;
    }
    var th = e.target.closest('.pp-thumb');
    if (th) {
      var main = document.getElementById('ppMain'); if (main) main.src = th.getAttribute('data-src');
      document.querySelectorAll('.pp-thumb').forEach(function (x) { x.classList.remove('active'); });
      th.classList.add('active'); return;
    }
    var add = e.target.closest('#ppAdd');
    if (add) {
      var pid = add.getAttribute('data-id'), sel = document.getElementById('ppOpt'), opt = sel ? sel.value : '';
      var cart = read(CART_KEY), key = pid + (opt ? ':' + opt : ''), ex = cart.filter(function (x) { return x.key === key; })[0];
      if (ex) ex.qty++; else cart.push({ key: key, id: pid, option: opt, qty: 1 });
      write(CART_KEY, cart); badges(); toast(t('added_cart')); return;
    }
    if (e.target.closest('#ppShare')) {
      var url = location.href;
      if (navigator.share) navigator.share({ title: document.title, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast(t('pp_link_copied')); }, function () { toast(url); });
      else toast(url);
    }
  });

  window.PageLang = { set: setLanguage };
  setLanguage(currentLang);
})();

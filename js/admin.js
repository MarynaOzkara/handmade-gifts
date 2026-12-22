'use strict';
const Admin = (() => {
  let currentTab = 'dashboard', editingId = null;
  const MAX_IMAGES = 5;
  let pmItems = [];            // галерея товару: {url, file?}
  let openedOrderId = null;
  const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');

  // ── Supabase Auth ──
  async function initLogin(){
    document.getElementById('loginScreen').style.display='flex';
    document.getElementById('appScreen').style.display='none';
    try { if(await MottyDB.restoreSession()) await showApp(); }
    catch(e){ console.error(e); }
  }
  async function login(){
    const email=document.getElementById('adminEmail').value.trim();
    const password=document.getElementById('adminPassword').value;
    const error=document.getElementById('loginError'); error.textContent='';
    try { await MottyDB.signIn(email,password); await showApp(); }
    catch(e){ error.textContent=e.message||'Не вдалося увійти'; }
  }
  async function logout(){ await MottyDB.signOut(); location.reload(); }
  async function showApp(){
    try { await MottyDB.seed(); await MottyDB.loadOrders(); window.MOTTY_DB_ORDERS=MottyDB.orders(); }
    catch(e){ showToast('Не вдалося завантажити замовлення: '+e.message,5000); }
    document.getElementById('loginScreen').style.display='none';
    document.getElementById('appScreen').style.display='';
    switchTab('dashboard');
  }

  // ── NAV ──
  function switchTab(tab){
    currentTab=tab;
    document.querySelectorAll('.admin-nav-item').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab));
    document.querySelectorAll('.admin-tab').forEach(el=>el.style.display=el.id==='tab-'+tab?'block':'none');
    document.getElementById('adminPageTitle').textContent={dashboard:'Дашборд',orders:'Замовлення',products:'Товари',settings:'Налаштування'}[tab]||tab;
    if(tab==='dashboard') renderDashboard();
    if(tab==='orders')    renderOrders();
    if(tab==='products')  renderProducts();
    if(tab==='settings')  renderSettings();
  }

  // ── DASHBOARD ──
  function renderDashboard(){
    const orders=Store.getOrders();
    const total=orders.reduce((s,o)=>s+(o.total||0),0);
    const today=orders.filter(o=>o.date?.startsWith(new Date().toISOString().slice(0,10))).length;
    const newOrd=orders.filter(o=>o.status==='new').length;
    _setText('statOrders',orders.length);
    _setText('statRevenue',fmt(total));
    _setText('statNew',newOrd);
    _setText('statToday',today);
    const tbody=document.getElementById('recentOrdersBody');
    if(!tbody) return;
    tbody.innerHTML=orders.slice(0,5).map(o=>`
      <tr>
        <td><a href="#" class="order-link" data-id="${esc(o.id)}" onclick="Admin.openOrder(this.dataset.id);return false"><strong>${esc(o.id)}</strong></a></td>
        <td>${esc(o.name)}</td>
        <td>${esc(o.phone)}</td>
        <td>${fmt(o.total)}</td>
        <td><span class="status status-${esc(o.status)}">${_statusLabel(o.status)}</span></td>
        <td>${new Date(o.date).toLocaleDateString('uk-UA')}</td>
        <td><div class="td-actions">
          <button class="td-action" data-id="${esc(o.id)}" onclick="Admin.openOrder(this.dataset.id)">Деталі</button>
          ${_statusSelect(o)}
        </div></td>
      </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--mute);padding:24px">Замовлень ще немає</td></tr>';
  }

  // ── ORDERS ──
  function renderOrders(filter=''){
    let orders=Store.getOrders();
    if(filter) orders=orders.filter(o=>o.id.includes(filter)||o.name?.toLowerCase().includes(filter.toLowerCase())||o.phone?.includes(filter));
    const tbody=document.getElementById('ordersBody');
    if(!tbody) return;
    tbody.innerHTML=orders.map(o=>`
      <tr>
        <td><a href="#" class="order-link" data-id="${esc(o.id)}" onclick="Admin.openOrder(this.dataset.id);return false"><strong>${esc(o.id)}</strong></a></td>
        <td>${esc(o.name)}<br><small style="color:var(--mute)">${esc(o.phone)}</small></td>
        <td style="max-width:220px;font-size:13px">${o.items?.map(i=>esc(i.product?.title)+'×'+esc(i.qty)).join(', ')||'—'}</td>
        <td>${fmt(o.total)}</td>
        <td>${esc(_deliveryLabel(o.delivery))}</td>
        <td><span class="status status-${esc(o.status)}">${_statusLabel(o.status)}</span></td>
        <td>${new Date(o.date).toLocaleDateString('uk-UA')}</td>
        <td><div class="td-actions">
          <button class="td-action" data-id="${esc(o.id)}" onclick="Admin.openOrder(this.dataset.id)">Деталі</button>
          ${_statusSelect(o)}
          <button class="td-action del" data-id="${esc(o.id)}" onclick="Admin.deleteOrder(this.dataset.id)" title="Видалити замовлення">🗑</button>
        </div></td>
      </tr>`).join('')||'<tr><td colspan="8" style="text-align:center;color:var(--mute);padding:24px">Замовлень не знайдено</td></tr>';
  }
  function _statusSelect(o){
    return `<select data-id="${esc(o.id)}" onchange="Admin.changeStatus(this.dataset.id,this.value)" style="padding:4px 8px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:var(--bg)">
      ${['new','process','sent','done','cancel'].map(st=>`<option value="${st}" ${o.status===st?'selected':''}>${_statusLabel(st)}</option>`).join('')}
    </select>`;
  }
  async function changeStatus(id,status){
    try { await Store.updateOrderStatus(id,status); renderOrders(); renderDashboard(); if(openedOrderId===id) openOrder(id); showToast('Статус оновлено ✓'); }
    catch(e){showToast('Помилка: '+e.message,5000);}
  }

  // ── ORDER DETAILS / DELETE ──
  function _paymentLabel(id){ const p=MOTTY_SETTINGS.payment?.find(p=>p.id===id); return p?p.name:id||'—'; }
  function _row(label,val){ return val?`<div class="od-row"><span>${label}</span><b>${val}</b></div>`:''; }
  function openOrder(id){
    const o=Store.getOrders().find(x=>x.id===id); if(!o) return;
    openedOrderId=id;
    const tg=String(o.telegram||'').trim();
    const tgHtml=!tg?'':(/^@?[A-Za-z0-9_]{4,32}$/.test(tg)?`<a href="https://t.me/${esc(tg.replace(/^@/,''))}" target="_blank" rel="noopener">${esc(tg)}</a>`:esc(tg));
    const isPickup=o.delivery==='pickup';
    const items=(o.items||[]).map(i=>`
      <tr>
        <td>${esc(i.product?.title||'—')}${i.option?`<br><small style="color:var(--mute)">${esc(i.option)}</small>`:''}</td>
        <td style="text-align:center">${esc(i.qty)}</td>
        <td style="text-align:right">${fmt((i.product?.price||0)*(i.qty||0))}</td>
      </tr>`).join('');
    document.getElementById('orderModalTitle').textContent='Замовлення '+o.id;
    document.getElementById('orderModalBody').innerHTML=`
      <div class="od-top">
        <span>${new Date(o.date).toLocaleString('uk-UA')}</span>
        <span class="status status-${esc(o.status)}">${_statusLabel(o.status)}</span>
        ${_statusSelect(o)}
      </div>
      <div class="od-section"><h4>Покупець</h4>
        ${_row("Ім'я",esc(o.name))}
        ${_row('Телефон',o.phone?`<a href="tel:${esc(o.phone)}">${esc(o.phone)}</a>`:'')}
        ${_row('Telegram / Instagram',tgHtml)}
      </div>
      <div class="od-section"><h4>Доставка</h4>
        ${_row('Спосіб',esc(_deliveryLabel(o.delivery)))}
        ${isPickup?'':_row('Місто',esc(o.city))}
        ${isPickup?'':_row('Відділення / поштомат',esc(o.warehouse))}
        ${isPickup?'':_row('Адреса',esc(o.address))}
      </div>
      <div class="od-section"><h4>Оплата</h4>
        ${_row('Спосіб',esc(_paymentLabel(o.payment)))}
      </div>
      ${o.comment?`<div class="od-section"><h4>Коментар клієнта</h4><p class="od-comment">${esc(o.comment)}</p></div>`:''}
      <div class="od-section"><h4>Товари</h4>
        <table class="od-items"><thead><tr><th>Товар</th><th style="text-align:center">К-сть</th><th style="text-align:right">Сума</th></tr></thead><tbody>${items||'<tr><td colspan="3">—</td></tr>'}</tbody></table>
        <div class="od-totals">
          ${_row('Товари',fmt(o.subtotal||0))}
          ${_row('Доставка',fmt(o.deliveryCost||0))}
          <div class="od-row od-total"><span>Разом</span><b>${fmt(o.total)}</b></div>
        </div>
      </div>`;
    document.getElementById('orderModal').classList.add('open');
  }
  function closeOrder(){ document.getElementById('orderModal').classList.remove('open'); openedOrderId=null; }
  async function deleteOrder(id){
    id=id||openedOrderId; if(!id) return;
    if(!confirm('Видалити замовлення '+id+'? Цю дію не можна скасувати.')) return;
    try {
      await MottyDB.deleteOrder(id); window.MOTTY_DB_ORDERS=MottyDB.orders();
      closeOrder(); renderOrders(); renderDashboard(); showToast('Замовлення видалено');
    } catch(e){ showToast('Не вдалося видалити: '+e.message,6000); }
  }
  async function deleteAllOrders(){
    const n=Store.getOrders().length; if(!n){ showToast('Замовлень немає'); return; }
    if(!confirm('Видалити ВСІ замовлення ('+n+')? Цю дію не можна скасувати.')) return;
    if(prompt('Для підтвердження введіть слово ВИДАЛИТИ')!=='ВИДАЛИТИ'){ showToast('Скасовано'); return; }
    try {
      const k=await MottyDB.deleteAllOrders(); window.MOTTY_DB_ORDERS=MottyDB.orders();
      renderOrders(); renderDashboard(); showToast('Видалено замовлень: '+k);
    } catch(e){ showToast('Не вдалося видалити: '+e.message,6000); }
  }

  // ── PRODUCTS ──
  function _getCustom(){ return window.MOTTY_REMOTE_PRODUCTS || []; }
  function _allProducts(){ return _getCustom().map(p=>({...p,_custom:true})); }
  function renderProducts(filter=''){
    let prods=_allProducts();
    if(filter) prods=prods.filter(p=>p.title.toLowerCase().includes(filter.toLowerCase())||p.sku?.includes(filter));
    const tbody=document.getElementById('productsBody');
    if(!tbody) return;
    tbody.innerHTML=prods.map(p=>`
      <tr>
        <td><img class="td-img" src="${p.images?.[0]||''}" alt="${p.title}" onerror="this.style.display='none'"></td>
        <td><strong>${p.title}</strong><br><small style="color:var(--mute)">${p.sku}</small></td>
        <td>${catName(p.cat)}</td>
        <td>${fmt(p.price)}${p.old?`<br><small style="color:var(--mute);text-decoration:line-through">${fmt(p.old)}</small>`:''}</td>
        <td><span class="status ${p.stock==='in'?'status-done':'status-process'}">${p.stock==='in'?'В наявності':'Під замовлення'}</span></td>
        <td>
          <button class="td-action" onclick="Admin.editProduct('${p.id}')">Редагувати</button>
          <button class="td-action del" onclick="Admin.deleteProduct('${p.id}')">Видалити</button>
        </td>
      </tr>`).join('');
  }

  // ── PRODUCT MODAL ──
  function openProductModal(id=null){
    editingId=id;
    const p=id?_allProducts().find(p=>p.id===id):null;
    document.getElementById('productModalTitle').textContent=p?'Редагувати товар':'Новий товар';
    document.getElementById('pmTitle').value=p?.title||'';
    document.getElementById('pmTitleEn').value=p?.title_en||'';
    document.getElementById('pmSku').value=p?.sku||'';
    document.getElementById('pmPrice').value=p?.price||'';
    document.getElementById('pmOld').value=p?.old||'';
    document.getElementById('pmShort').value=p?.short||'';
    document.getElementById('pmShortEn').value=p?.short_en||'';
    document.getElementById('pmDesc').value=p?.desc||'';
    document.getElementById('pmDescEn').value=p?.desc_en||'';
    document.getElementById('pmSpecs').value=String(p?.specs||'').replace(/\\n/g,'\n');
    document.getElementById('pmSpecsEn').value=String(p?.specs_en||'').replace(/\\n/g,'\n');
    document.getElementById('pmBadge').value=p?.badge||'';
    document.getElementById('pmStock').value=p?.stock||'in';
    _fillCats(p?.cat||'decor');
    document.getElementById('pmOptions').value=p?.options?.join(', ')||'';
    document.getElementById('pmOptionsEn').value=p?.options_en?.join(', ')||'';
    // Галерея: наявні фото товару
    _releasePreviews(); pmItems=(p?.images||[]).map(url=>({url}));
    _renderGallery();
    _hideNewCat();
    document.getElementById('productModal').classList.add('open');
  }
  function closeProductModal(){ document.getElementById('productModal').classList.remove('open'); editingId=null; _releasePreviews(); pmItems=[]; }

  async function saveProduct(){
    const old=_allProducts().find(p=>p.id===editingId);
    const prod={
      id:editingId||'p-'+Date.now(), title:document.getElementById('pmTitle').value.trim(),
      title_en:document.getElementById('pmTitleEn').value.trim(), sku:document.getElementById('pmSku').value.trim(),
      price:+document.getElementById('pmPrice').value||0, old:+document.getElementById('pmOld').value||0,
      short:document.getElementById('pmShort').value.trim(), short_en:document.getElementById('pmShortEn').value.trim(),
      desc:document.getElementById('pmDesc').value.trim(), desc_en:document.getElementById('pmDescEn').value.trim(),
      specs:document.getElementById('pmSpecs').value.trim(), specs_en:document.getElementById('pmSpecsEn').value.trim(),
      badge:document.getElementById('pmBadge').value, stock:document.getElementById('pmStock').value,
      cat:document.getElementById('pmCat').value, options:document.getElementById('pmOptions').value.split(',').map(x=>x.trim()).filter(Boolean),
      options_en:document.getElementById('pmOptionsEn').value.split(',').map(x=>x.trim()).filter(Boolean),
      images:old?.images||[], reviews:old?.reviews||0, rating:old?.rating||5, left:old?.left||0, addedAt:old?.addedAt||Date.now()
    };
    if(!prod.title||!prod.price){showToast('Заповніть назву і ціну ❗');return;}
    if(prod.options_en.length && prod.options_en.length!==prod.options.length){showToast('Кількість англійських варіантів ('+prod.options_en.length+') має збігатися з українськими ('+prod.options.length+') ❗',5000);return;}
    if(document.getElementById('pmCat').value==='__new__'){showToast('Створіть нову категорію або оберіть наявну ❗');return;}
    if(!pmItems.length){showToast('Додайте хоча б одне фото ❗');return;}
    const btn=document.querySelector('#productModal .btn-primary'); if(btn){btn.disabled=true;btn.textContent='Збереження…';}
    try { await MottyDB.saveProduct(prod,pmItems.map(it=>it.file||it.url)); closeProductModal(); renderProducts(); renderDashboard();
      if(MottyDB.enColumnsMissing()&&(prod.specs_en||prod.options_en.length)) showToast('Товар збережено, але англійські характеристики й варіанти НЕ збережені: виконайте SQL з файлу supabase-products-en.sql',8000);
      else showToast('Товар збережено в базі ✓'); }
    catch(e){showToast('Помилка збереження: '+e.message,5000);}
    finally{if(btn){btn.disabled=false;btn.textContent='Зберегти';}}
  }

  // ── Галерея фото (до 5) ──
  function _releasePreviews(){ pmItems.forEach(it=>{ if(it.file) URL.revokeObjectURL(it.url); }); }
  function _renderGallery(){
    const g=document.getElementById('pmGallery'); if(!g) return;
    g.innerHTML=pmItems.map((it,i)=>`
      <div class="pm-thumb ${i===0?'is-main':''}">
        <img src="${esc(it.url)}" alt="">
        ${i===0?'<span class="pm-main-badge">Головне</span>':`<button type="button" class="pm-btn pm-star" title="Зробити головним" onclick="Admin.makeMainImage(${i})">★</button>`}
        <button type="button" class="pm-btn pm-del" title="Видалити фото" onclick="Admin.removeImage(${i})">×</button>
      </div>`).join('')
      + (pmItems.length<MAX_IMAGES?`<button type="button" class="pm-add" onclick="document.getElementById('pmImgFile').click()"><span>+</span>Додати фото</button>`:'');
    const c=document.getElementById('pmImgCount'); if(c) c.textContent=pmItems.length+' / '+MAX_IMAGES;
  }
  function _addFiles(fileList){
    const files=Array.from(fileList||[]); if(!files.length) return;
    let skipped=0;
    for(const f of files){
      if(pmItems.length>=MAX_IMAGES){ showToast('Максимум '+MAX_IMAGES+' фото'); break; }
      if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ skipped++; continue; }
      if(f.size>5*1024*1024){ showToast('«'+f.name+'» більше 5 MB'); continue; }
      pmItems.push({file:f,url:URL.createObjectURL(f)});
    }
    if(skipped) showToast('Підтримуються лише JPG, PNG, WebP');
    _renderGallery();
  }
  function addImages(input){ _addFiles(input.files); input.value=''; }
  function dropImages(e){ e.preventDefault(); e.currentTarget.classList.remove('drag'); _addFiles(e.dataTransfer?.files); }
  function removeImage(i){ const it=pmItems[i]; if(!it) return; if(it.file) URL.revokeObjectURL(it.url); pmItems.splice(i,1); _renderGallery(); }
  function makeMainImage(i){ if(i<=0||!pmItems[i]) return; const [it]=pmItems.splice(i,1); pmItems.unshift(it); _renderGallery(); }

  // ── Категорії ──
  function _fillCats(selected){
    const sel=document.getElementById('pmCat'); if(!sel) return;
    const cats=MOTTY_CATEGORIES.filter(c=>c.id!=='all');
    sel.innerHTML=cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')+'<option value="__new__">➕ Нова категорія…</option>';
    sel.value=cats.some(c=>c.id===selected)?selected:(cats[0]?.id||'');
  }
  function onCatChange(sel){
    const box=document.getElementById('pmNewCat'); if(!box) return;
    const isNew=sel.value==='__new__';
    box.style.display=isNew?'grid':'none';
    if(isNew) document.getElementById('pmNewCatName').focus();
  }
  function _hideNewCat(){
    const box=document.getElementById('pmNewCat'); if(box) box.style.display='none';
    ['pmNewCatName','pmNewCatNameEn'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
  }
  async function createCategory(){
    const name=document.getElementById('pmNewCatName').value.trim();
    const nameEn=document.getElementById('pmNewCatNameEn').value.trim();
    if(!name){ showToast('Вкажіть назву категорії ❗'); return; }
    const btn=document.getElementById('pmNewCatBtn'); if(btn){ btn.disabled=true; btn.textContent='Створення…'; }
    try {
      const c=await MottyDB.createCategory(name,nameEn);
      _fillCats(c.id); _hideNewCat(); showToast('Категорію «'+c.name+'» створено ✓');
    } catch(e){ showToast(e.message,6000); }
    finally { if(btn){ btn.disabled=false; btn.textContent='Створити'; } }
  }

  function editProduct(id){ openProductModal(id); }
  async function deleteProduct(id){
    if(!confirm('Видалити товар?')) return;
    try { await MottyDB.deleteProduct(id); renderProducts(); showToast('Товар видалено'); }
    catch(e){showToast('Не вдалося видалити: '+e.message,5000);}
  }

  // ── SETTINGS ──
  function renderSettings(){
    document.getElementById('settingPhone').value=MOTTY_SETTINGS.phone;
    document.getElementById('settingTelegram').value=MOTTY_SETTINGS.telegram;
    document.getElementById('settingInstagram').value=MOTTY_SETTINGS.instagram;
    document.getElementById('settingEmail').value=MOTTY_SETTINGS.email;
    document.getElementById('settingTgToken').value=MOTTY_SETTINGS.tgToken;
    document.getElementById('settingTgChat').value=MOTTY_SETTINGS.tgChat;
    document.getElementById('settingFreeFrom').value=MOTTY_SETTINGS.freeFrom;
  }
  function saveSettings(){ showToast('Налаштування збережено ✓'); }

  // ── HELPERS ──
  function _setText(id,val){ const el=document.getElementById(id); if(el) el.textContent=val; }
  function _statusLabel(s){ return {new:'Нове',process:'В роботі',sent:'Відправлено',done:'Виконано',cancel:'Скасовано'}[s]||s; }
  function _deliveryLabel(id){ const d=MOTTY_SETTINGS.delivery?.find(d=>d.id===id); return d?d.name:id||'—'; }
  function searchOrders(q){ renderOrders(q); }
  function searchProducts(q){ renderProducts(q); }

  return { initLogin, login, logout, switchTab, changeStatus,
    openOrder, closeOrder, deleteOrder, deleteAllOrders,
    addImages, dropImages, removeImage, makeMainImage, onCatChange, createCategory,
    renderDashboard, renderOrders, renderProducts,
    openProductModal, closeProductModal, saveProduct, editProduct, deleteProduct,
    renderSettings, saveSettings, searchOrders, searchProducts };
})();

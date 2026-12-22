/* Motty Handmade — Supabase integration (GitHub Pages / browser client) */
'use strict';
const MottyDB = (() => {
  const URL = 'https://vabcrkeaboessvcqsexp.supabase.co';
  const KEY = 'sb_publishable_xxMv73seH3m6lP2dkPQPIg_DZZqOASj';
  const client = window.supabase.createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  let products = [], orders = [], enColumnsMissing = false;
  const toDb = p => ({ id:p.id, sku:p.sku||'', title:p.title, title_en:p.title_en||'', category:p.cat||p.category||'decor', price:Number(p.price)||0, old_price:Number(p.old||p.old_price)||0, badge:p.badge||'', stock:p.stock||'in', stock_count:Number(p.left||p.stock_count)||0, rating:Number(p.rating)||5, reviews:Number(p.reviews)||0, short_description:p.short||p.short_description||'', short_description_en:p.short_en||p.short_description_en||'', description:p.desc||p.description||'', description_en:p.desc_en||p.description_en||'', specifications:p.specs||p.specifications||'', specifications_en:p.specs_en||p.specifications_en||'', options:p.options||[], options_en:p.options_en||[], images:p.images||[], added_at:p.addedAt||p.added_at||Date.now() });
  const fromDb = p => ({ id:p.id, sku:p.sku, title:p.title, title_en:p.title_en, cat:p.category, price:Number(p.price), old:Number(p.old_price)||0, badge:p.badge, stock:p.stock, left:Number(p.stock_count)||0, rating:Number(p.rating)||5, reviews:Number(p.reviews)||0, short:p.short_description||'', short_en:p.short_description_en||'', desc:p.description||'', desc_en:p.description_en||'', specs:p.specifications||'', specs_en:p.specifications_en||'', options:p.options||[], options_en:p.options_en||[], images:p.images||[], addedAt:p.added_at });
  async function uploadImage(fileOrData, productId) {
    if (!fileOrData) return '';
    let blob, ext='jpg';
    if (typeof fileOrData === 'string' && fileOrData.startsWith('data:')) { const r=await fetch(fileOrData); blob=await r.blob(); ext=(blob.type.split('/')[1]||'jpg').replace('jpeg','jpg'); }
    else { blob=fileOrData; ext=(fileOrData.name?.split('.').pop()||'jpg').toLowerCase(); }
    const path=`${productId}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
    const {error}=await client.storage.from('product-images').upload(path,blob,{upsert:true,contentType:blob.type||'image/jpeg'});
    if(error) throw error;
    return client.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }
  async function seedIfEmpty() {
    const {data,error}=await client.from('products').select('id').limit(1); if(error) throw error;
    if(data?.length) return;
    for (const p of MOTTY_PRODUCTS) {
      const images=[];
      for (let i=0;i<(p.images||[]).length;i++) { try { images.push(await uploadImage(p.images[i],p.id)); } catch(e) { console.warn('Image seed skipped',p.id,e.message); } }
      const {error:insertError}=await client.from('products').upsert(toDb({...p,images}),{onConflict:'id'});
      if(insertError) throw insertError;
    }
  }
  async function loadProducts() {
    const {data,error}=await client.from('products').select('*').order('created_at',{ascending:false});
    if(error) throw error;
    products=(data||[]).map(fromDb); window.MOTTY_REMOTE_PRODUCTS=products; return products;
  }
  // Шлях у сховищі з публічного URL (для видалення старих фото)
  function _storagePath(url){ const m=String(url||'').split('/product-images/'); return m.length>1 ? decodeURIComponent(m[1].split('?')[0]) : ''; }
  async function _removeImages(urls){
    const paths=(urls||[]).map(_storagePath).filter(Boolean);
    if(!paths.length) return;
    try { await client.storage.from('product-images').remove(paths); } catch(e) { console.warn('Image cleanup skipped', e.message); }
  }
  // imageItems: масив із URL-рядків (вже збережені фото) та/або File (нові). Порядок = порядок у галереї, перше фото — головне.
  async function saveProduct(p, imageItems) {
    const prev=products.find(x=>x.id===p.id);
    let images;
    if(Array.isArray(imageItems)) {
      images=[];
      for(const it of imageItems.slice(0,5)) images.push(typeof it==='string' ? it : await uploadImage(it,p.id));
    } else {
      images=p.images||[];
      if(imageItems) images=[await uploadImage(imageItems,p.id)];
    }
    const row=toDb({...p,images});
    let {data,error}=await client.from('products').upsert(row,{onConflict:'id'}).select().single();
    // Якщо SQL для англійських полів ще не виконано — зберігаємо решту, щоб адмінка не ламалась
    if(error && (error.code==='PGRST204' || /specifications_en|options_en/.test(error.message||''))){
      const {specifications_en,options_en,...legacy}=row;
      ({data,error}=await client.from('products').upsert(legacy,{onConflict:'id'}).select().single());
      if(!error) enColumnsMissing=true;
    }
    if(error) throw error;
    if(prev) _removeImages((prev.images||[]).filter(u=>!images.includes(u)));
    await loadProducts(); return fromDb(data);
  }
  async function deleteProduct(id) {
    const {error}=await client.from('products').delete().eq('id',id); if(error) throw error;
    await loadProducts();
  }
  // ── Категорії (таблиця public.categories; вбудовані категорії лишаються в data.js) ──
  const _TR={а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ye',ж:'zh',з:'z',и:'y',і:'i',ї:'yi',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ь:'',ю:'yu',я:'ya',ы:'y',э:'e',ъ:''};
  const _slug=t=>String(t).toLowerCase().split('').map(ch=>_TR[ch]!==undefined?_TR[ch]:ch).join('').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);
  async function loadCategories() {
    try {
      const {data,error}=await client.from('categories').select('*').order('sort',{ascending:true}).order('created_at',{ascending:true});
      if(error) throw error;
      for(let i=MOTTY_CATEGORIES.length-1;i>=0;i--) if(MOTTY_CATEGORIES[i]._custom) MOTTY_CATEGORIES.splice(i,1);
      (data||[]).forEach(c=>{ if(!MOTTY_CATEGORIES.some(x=>x.id===c.id)) MOTTY_CATEGORIES.push({id:c.id,name:c.name,name_en:c.name_en||'',icon:'🎁',_custom:true}); });
    } catch(e) { console.warn('Categories unavailable; using built-in list', e.message); }
  }
  async function createCategory(name, nameEn='') {
    name=String(name||'').trim(); if(!name) throw new Error('Вкажіть назву категорії');
    const dup=MOTTY_CATEGORIES.find(c=>c.id!=='all'&&c.name.toLowerCase()===name.toLowerCase()); if(dup) return dup;
    const base=_slug(name)||'cat'; let id=base, n=2;
    while(id==='all'||MOTTY_CATEGORIES.some(c=>c.id===id)) id=base+'-'+(n++);
    const {error}=await client.from('categories').insert({id,name,name_en:String(nameEn||'').trim(),sort:MOTTY_CATEGORIES.length});
    if(error) {
      if(error.code==='42P01'||/categories/.test(error.message||'')) throw new Error('Таблиця категорій не створена. Виконайте SQL з файлу supabase-admin.sql');
      throw error;
    }
    await loadCategories();
    return MOTTY_CATEGORIES.find(c=>c.id===id);
  }

  async function signIn(email,password) {
    const {data,error}=await client.auth.signInWithPassword({email,password}); if(error) throw error;
    const {data:allowed,error:checkError}=await client.rpc('is_admin');
    if(checkError || allowed!==true) { await client.auth.signOut(); throw new Error('Цей обліковий запис не має прав адміністратора.'); }
    return data.user;
  }
  async function restoreSession() {
    const {data:{session}}=await client.auth.getSession(); if(!session) return false;
    const {data,error}=await client.rpc('is_admin');
    if(error || data!==true) { await client.auth.signOut(); return false; }
    return true;
  }
  async function signOut(){ await client.auth.signOut(); }
  async function loadOrders(){
    const {data,error}=await client.from('orders').select('*').order('created_at',{ascending:false}); if(error) throw error;
    orders=(data||[]).map(o=>({id:o.order_number||o.id,date:o.created_at,name:o.customer_name,phone:o.phone,telegram:o.telegram,comment:o.comment,delivery:o.delivery,city:o.city,warehouse:o.warehouse,address:o.address,payment:o.payment,items:(o.items||[]),subtotal:Number(o.subtotal),deliveryCost:Number(o.delivery_cost),total:Number(o.total),status:o.status,dbId:o.id}));
    return orders;
  }
  async function createOrder(o){
    const generatedNumber='MOT-'+Date.now().toString().slice(-8);
    const payload={order_number:generatedNumber,customer_name:o.name,phone:o.phone,telegram:o.telegram||'',comment:o.comment||'',delivery:o.delivery,city:o.city||'',warehouse:o.warehouse||'',address:o.address||'',payment:o.payment,items:o.items.map(i=>({id:i.id,option:i.option||'',qty:i.qty,product:{id:i.product.id,title:i.product.title,price:i.product.price}})),subtotal:o.subtotal,delivery_cost:o.deliveryCost||0,total:o.total,status:'new'};
    const {error}=await client.from('orders').insert(payload); if(error) throw error;
    return {id:generatedNumber,date:new Date().toISOString(),name:o.name,phone:o.phone,telegram:o.telegram,comment:o.comment,delivery:o.delivery,city:o.city,warehouse:o.warehouse,address:o.address,payment:o.payment,items:o.items,subtotal:o.subtotal,deliveryCost:o.deliveryCost,total:o.total,status:'new',dbId:null};
  }
  async function updateOrder(id,status){ const order=orders.find(o=>o.id===id); if(!order) return; const {error}=await client.from('orders').update({status}).eq('id',order.dbId); if(error) throw error; await loadOrders(); }
  async function deleteOrder(id){
    const order=orders.find(o=>o.id===id); if(!order||order.dbId==null) throw new Error('Замовлення не знайдено');
    const {data,error}=await client.from('orders').delete().eq('id',order.dbId).select('id');
    if(error) throw error;
    if(!data||!data.length) throw new Error('База не дозволила видалення. Виконайте SQL з файлу supabase-admin.sql');
    await loadOrders();
  }
  async function deleteAllOrders(){
    const ids=orders.map(o=>o.dbId).filter(x=>x!=null); let removed=0;
    for(let i=0;i<ids.length;i+=40){
      const {data,error}=await client.from('orders').delete().in('id',ids.slice(i,i+40)).select('id');
      if(error) throw error; removed+=(data||[]).length;
    }
    if(ids.length&&!removed) throw new Error('База не дозволила видалення. Виконайте SQL з файлу supabase-admin.sql');
    await loadOrders(); return removed;
  }
  async function init(){ try { await loadProducts(); } catch(e) { console.warn('Supabase products unavailable; showing local catalog',e.message); } await loadCategories(); }
  async function seed(){ await seedIfEmpty(); await loadProducts(); await loadCategories(); }
  return {client,init,seed,loadProducts,products:()=>products,saveProduct,deleteProduct,signIn,restoreSession,signOut,loadOrders,orders:()=>orders,enColumnsMissing:()=>enColumnsMissing,createOrder,updateOrder,deleteOrder,deleteAllOrders,loadCategories,createCategory};
})();

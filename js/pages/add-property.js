/* Add-property page: type-aware fields, map picker (exact point is sent to the server only; visitors see an approximation),
   photo picker with client-side compression, then create + upload one photo at a time. All text comes from i18n.js. */
(function () {
  'use strict';
  if (!BX.Auth.isLoggedIn()) { location.href = 'login.html'; return; }
  var $ = function (id) { return document.getElementById(id); };
  var el = UI.el, t = UI.t;
  var MAX_PHOTOS = 10, MAX_INPUT_BYTES = 20 * 1024 * 1024, TARGET_BYTES = 380 * 1024, MAX_EDGE = 1600;
  var NUM = ['price', 'bedrooms', 'bathrooms', 'sizeM2', 'floor'];
  // which optional fields make sense for each property type
  var RULES = {
    apartment: ['beds', 'baths', 'floor', 'finishing', 'furnished'], villa: ['beds', 'baths', 'finishing', 'furnished'], land: [],
    office: ['baths', 'floor', 'finishing', 'furnished'], shop: ['baths', 'floor', 'finishing'], chalet: ['beds', 'baths', 'finishing', 'furnished'],
    other: ['beds', 'baths', 'floor', 'finishing', 'furnished']
  };
  var photos = [], pid = null, busy = false, me = null, map = null, marker = null, point = null, mapOff = false;

  /* ---------- type-aware fields ---------- */
  function applyType() {
    var on = RULES[$('p_pt').value] || [];
    document.querySelectorAll('[data-field]').forEach(function (w) {
      var show = on.indexOf(w.getAttribute('data-field')) > -1;
      w.hidden = !show;
      w.querySelectorAll('input,select').forEach(function (i) { i.disabled = !show; });
    });
  }
  function priceShow() { var v = Number($('p_price').value); $('priceShow').textContent = v > 0 ? UI.fmt('ap_price_show', { p: UI.num(v) }) : ''; }

  /* ---------- governorates + map ---------- */
  function govData(id) { return (BX_DATA.governorates || []).filter(function (g) { return g.id === id; })[0]; }
  function fillGov() {
    var sel = $('govSel'); sel.textContent = '';
    var o0 = el('option', { value: '', 'data-i18n': 'ap_choose', text: t('ap_choose') }); sel.appendChild(o0);
    BX_DATA.governorates.forEach(function (g) { sel.appendChild(el('option', { value: g.id, 'data-gov': g.id, text: UI.govName(g.id) })); });
  }
  function locHint() {
    var h = $('locHint');
    h.textContent = mapOff ? t('ap_map_off') : (point ? t('ap_loc_set') : t('ap_loc_none'));
    h.classList.toggle('ok', !!point && !mapOff);
  }
  function setPoint(ll) {
    if (ll.lat < 22 || ll.lat > 32 || ll.lng < 24 || ll.lng > 37) { UI.toast(t('ap_loc_out'), true); return; }
    point = { lat: Math.round(ll.lat * 1e6) / 1e6, lng: Math.round(ll.lng * 1e6) / 1e6 };
    if (!marker) {
      marker = L.marker(ll, { draggable: true, icon: L.divIcon({ className: 'bx-pin', iconSize: [30, 38], iconAnchor: [15, 38] }) }).addTo(map);
      marker.on('dragend', function () { setPoint(marker.getLatLng()); });
    } else marker.setLatLng(ll);
    locHint();
  }
  function initMap() {
    if (!window.L) { mapOff = true; $('pickMap').hidden = true; locHint(); return; }
    map = L.map('pickMap', { scrollWheelZoom: false }).setView([26.8, 30.8], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
    map.on('click', function (e) { setPoint(e.latlng); });
    $('govSel').addEventListener('change', function () { var g = govData($('govSel').value); if (g) map.setView([g.lat, g.lng], g.zoom); });
    setTimeout(function () { map.invalidateSize(); }, 300);
    locHint();
  }

  /* ---------- photos ---------- */
  function compress(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) return reject(new Error('bad'));
        var scale = Math.min(1, MAX_EDGE / Math.max(w, h)), q = 0.82, tries = 0;
        (function attempt() {
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (b) {
            if (!b) return reject(new Error('bad'));
            if (b.size > TARGET_BYTES && tries < 8) { tries++; if (q > 0.55) q -= 0.09; else scale *= 0.82; return attempt(); }
            resolve(b);
          }, 'image/jpeg', q);
        })();
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad')); };
      img.src = url;
    });
  }
  function toBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader(); r.onload = function () { resolve(String(r.result).split(',')[1] || ''); }; r.onerror = reject; r.readAsDataURL(blob);
    });
  }
  async function addFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (photos.length >= MAX_PHOTOS) { UI.toast(UI.fmt('ap_ph_max', { n: MAX_PHOTOS }), true); break; }
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { UI.toast(t('ap_ph_bad'), true); continue; }
      if (f.size > MAX_INPUT_BYTES) { UI.toast(t('ap_ph_big'), true); continue; }
      try { var b = await compress(f); photos.push({ blob: b, url: URL.createObjectURL(b), status: 'ready' }); renderPhotos(); }
      catch (e) { UI.toast(t('ap_ph_bad'), true); }
    }
    $('p_files').value = '';
  }
  function renderPhotos() {
    var g = $('phGrid'); g.textContent = '';
    photos.forEach(function (p, i) {
      var tile = el('div', { class: 'ph ' + p.status }, [el('img', { src: p.url, alt: UI.fmt('ap_ph_alt', { i: i + 1 }) })]);
      if (i === 0) tile.appendChild(el('span', { class: 'ph-cover', text: t('ap_ph_cover') }));
      if (p.status === 'uploading') tile.appendChild(el('span', { class: 'ph-state', text: t('ap_ph_uploading') }));
      if (p.status === 'error') tile.appendChild(el('span', { class: 'ph-state bad', text: t('ap_ph_error') }));
      if (p.status === 'done') tile.appendChild(el('span', { class: 'ph-state ok', text: '✓' }));
      if (p.status !== 'done' && p.status !== 'uploading') {
        var bar = el('div', { class: 'ph-bar' });
        if (i > 0) { var star = el('button', { type: 'button', 'aria-label': t('ap_ph_make_cover'), title: t('ap_ph_make_cover'), text: '★' }); star.onclick = function () { photos.unshift(photos.splice(i, 1)[0]); renderPhotos(); }; bar.appendChild(star); }
        var del = el('button', { type: 'button', 'aria-label': t('ap_ph_remove'), title: t('ap_ph_remove'), text: '✕' }); del.onclick = function () { URL.revokeObjectURL(p.url); photos.splice(i, 1); renderPhotos(); };
        bar.appendChild(del); tile.appendChild(bar);
      }
      g.appendChild(tile);
    });
    $('phHint').textContent = UI.fmt('ap_ph_hint', { n: MAX_PHOTOS }) + (photos.length ? ' · ' + UI.fmt('ap_ph_count', { c: photos.length, n: MAX_PHOTOS }) : '');
  }

  /* ---------- submit ---------- */
  function showErr(key) { var e = $('apErr'); e.hidden = !key; e.textContent = key ? t(key) : ''; if (key) e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  function collect() {
    var o = {}, f = $('propForm'), fd = new FormData(f);
    fd.forEach(function (v, k) { if (v === '') return; o[k] = NUM.indexOf(k) > -1 ? Number(v) : v; });
    o.furnished = !$('p_furn').disabled && $('p_furn').checked ? true : undefined; if (o.furnished === undefined) delete o.furnished;
    if (point) { o.latPrivate = point.lat; o.lngPrivate = point.lng; }
    return o;
  }
  function problem(o) {
    if (!o.title || o.title.length < 5) return 'ap_err_title';
    if (!o.description) return 'ap_err_desc';
    if (!(o.price > 0)) return 'ap_err_price';
    if (!o.governorateId) return 'ap_err_gov';
    if (o.contactPhone && !/^(\+?20|0)?1[0125][0-9]{8}$/.test(o.contactPhone.replace(/[\s-]/g, ''))) return 'ap_err_phone';
    if (!photos.length) return 'ap_err_photo';
    return null;
  }
  async function submit(e) {
    e.preventDefault(); if (busy) return;
    var o = collect(), p = pid ? null : problem(o); if (pid && !photos.length) p = 'ap_err_photo';
    showErr(p); if (p) return;
    busy = true; $('apSubmit').disabled = true;
    try {
      if (!pid) { $('apStatus').textContent = t('ap_creating'); pid = (await BX.call('property.create', o)).id; }
      var todo = photos.filter(function (x) { return x.status !== 'done'; }), n = 0, failed = 0, lastErr = null;
      for (var i = 0; i < todo.length; i++) {
        var ph = todo[i]; ph.status = 'uploading'; renderPhotos(); $('apStatus').textContent = UI.fmt('ap_uploading', { n: ++n, t: todo.length });
        try { await BX.call('property.addImage', { propertyId: pid, data: await toBase64(ph.blob) }); ph.status = 'done'; }
        catch (err) { ph.status = 'error'; failed++; lastErr = err; if (err && (err.code === 'IMAGE_LIMIT' || err.code === 'UNAUTHENTICATED')) break; }
        renderPhotos();
      }
      if (failed) { UI.toast(UI.fmt('ap_partial', { n: failed }) + ' ' + UI.errText(lastErr), true); $('apSubmit').textContent = t('ap_retry'); $('apSubmit').setAttribute('data-i18n', 'ap_retry'); $('apStatus').textContent = ''; }
      else { $('apStatus').textContent = ''; UI.toast(UI.fmt('ap_done', { s: UI.label('st', 'pending_review') })); setTimeout(function () { location.href = 'account.html'; }, 1400); }
    } catch (err) { $('apStatus').textContent = ''; UI.toast(UI.errText(err), true); }
    finally { busy = false; $('apSubmit').disabled = false; }
  }

  function contactNote() { $('contactNote').textContent = me && me.phone ? UI.fmt('ap_contact_note', { p: me.phone }) : t('ap_contact_note2'); }
  function rerender() { renderPhotos(); locHint(); priceShow(); contactNote(); var sel = $('govSel'); sel.options[0].textContent = t('ap_choose'); }

  document.addEventListener('DOMContentLoaded', async function () {
    fillGov(); applyType(); renderPhotos(); priceShow(); UI.applyLang(); initMap(); locHint();
    $('p_pt').addEventListener('change', applyType); $('p_price').addEventListener('input', priceShow);
    $('p_files').addEventListener('change', function (e) { addFiles(e.target.files); });
    var drop = $('drop');
    ['dragenter', 'dragover'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer && e.dataTransfer.files); });
    $('propForm').addEventListener('submit', submit);
    try { me = await BX.Auth.me(); } catch (e) { /* guarded by login redirect elsewhere */ }
    contactNote();
  });
  document.addEventListener('bx:lang', rerender);
})();

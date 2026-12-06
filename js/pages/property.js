(function () {
  var id = new URLSearchParams(location.search).get('id'), $ = function (i) { return document.getElementById(i); };
  var P = null, cur = 0, el = UI.el, t = UI.t;

  function renderGallery() {
    var g = $('gallery'); if (!P) return;
    var imgs = P.images || []; g.textContent = '';
    g.hidden = false; g.setAttribute('role', 'region'); g.setAttribute('aria-label', t('pp_gallery_aria'));
    if (!imgs.length) { g.classList.add('empty'); g.appendChild(el('div', { class: 'g-none' }, [UI.icon('home', 40), el('p', { text: t('pp_nophotos') })])); return; }
    g.classList.remove('empty'); cur = Math.min(cur, imgs.length - 1);
    var main = el('div', { class: 'g-main' }, [el('img', { src: imgs[cur].url, alt: P.title + ' - ' + UI.fmt('pp_photo_n', { i: cur + 1, n: imgs.length }), decoding: 'async' })]);
    if (imgs.length > 1) {
      var go = function (d) { cur = (cur + d + imgs.length) % imgs.length; renderGallery(); };
      var prev = el('button', { type: 'button', class: 'g-nav prev', 'aria-label': t('prev'), text: '‹' }), next = el('button', { type: 'button', class: 'g-nav next', 'aria-label': t('next'), text: '›' });
      prev.onclick = function () { go(-1); }; next.onclick = function () { go(1); };
      main.appendChild(prev); main.appendChild(next); main.appendChild(el('span', { class: 'g-count', text: UI.fmt('pp_photo_n', { i: cur + 1, n: imgs.length }) }));
    }
    g.appendChild(main);
    if (imgs.length > 1) {
      var strip = el('div', { class: 'g-strip' });
      imgs.forEach(function (im, i) {
        var b = el('button', { type: 'button', class: i === cur ? 'on' : '', 'aria-label': UI.fmt('pp_thumb_aria', { i: i + 1 }) }, [el('img', { src: im.thumb, alt: '', loading: 'lazy' })]);
        b.onclick = function () { cur = i; renderGallery(); }; strip.appendChild(b);
      });
      g.appendChild(strip);
    }
  }
  function renderDetail() {
    if (!P) return;
    var box = $('detail'); box.removeAttribute('data-i18n'); box.textContent = '';
    box.appendChild(el('h2', { text: P.title }));
    box.appendChild(el('p', { class: 'price', text: UI.num(P.price) + ' ' + t('egp') }));
    var rows = [['pp_type', UI.label('ts', P.propertyType)], ['pp_deal', P.listingType ? t(P.listingType === 'rent' ? 'rent' : 'sale') : ''], ['pp_gov', P.governorateId ? UI.govName(P.governorateId) : ''],
      ['pp_size', P.sizeM2 ? UI.num(P.sizeM2) + ' ' + t('m2') : ''], ['pp_beds', P.bedrooms !== '' && P.bedrooms != null ? UI.num(P.bedrooms) : ''], ['pp_baths', P.bathrooms !== '' && P.bathrooms != null ? UI.num(P.bathrooms) : ''],
      ['pp_floor', P.floor !== '' && P.floor != null ? UI.num(P.floor) : ''], ['pp_fin', P.finishing ? UI.label('fin', P.finishing) : ''], ['pp_furn', P.furnished ? t('pp_yes') : '']];
    var dl = el('dl', { class: 'facts-grid' });
    rows.filter(function (r) { return r[1] !== '' && r[1] != null; }).forEach(function (r) { dl.appendChild(el('div', {}, [el('dt', { text: t(r[0]) }), el('dd', { text: String(r[1]) })])); });
    box.appendChild(dl);
    box.appendChild(el('p', { class: 'desc', text: P.description }));
  }
  function renderAll() { renderGallery(); renderDetail(); }
  document.addEventListener('DOMContentLoaded', async function () {
    P = await UI.guard(function () { return BX.call('property.get', { id: id }); });
    if (!P) return;
    renderAll();
    if (P.latPublic !== '' && P.latPublic != null && window.L) { // approximate position only (rounded to ~1 km)
      var m = L.map('map').setView([P.latPublic, P.lngPublic], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(m);
      L.circle([P.latPublic, P.lngPublic], { radius: 1000 }).addTo(m);
      $('map').setAttribute('role', 'img'); $('map').setAttribute('data-i18n-aria', 'pp_map'); UI.applyLang();
    } else $('map').hidden = true;
    if (!BX.Auth.isLoggedIn()) return;
    $('actions').hidden = false;
    $('favBtn').onclick = function () { UI.guard(async function () { var r = await BX.call('favorite.toggle', { propertyId: id }); UI.toast(t(r.favorite ? 'pp_fav_on' : 'pp_fav_off')); }); };
    $('reqForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { await BX.call('request.create', { propertyId: id, type: $('rtype').value, message: $('rmsg').value }); UI.toast(t('pp_sent')); $('rmsg').value = ''; }); };
  });
  document.addEventListener('bx:lang', renderAll);
})();

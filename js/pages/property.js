(function () {
  var id = new URLSearchParams(location.search).get('id'), $ = function (i) { return document.getElementById(i); };
  document.addEventListener('DOMContentLoaded', async function () {
    var p = await UI.guard(function () { return BX.call('property.get', { id: id }); });
    if (!p) return;
    var box = $('detail'); box.textContent = '';
    box.appendChild(UI.el('h2', { text: p.title }));
    box.appendChild(UI.el('p', { class: 'price', text: Number(p.price).toLocaleString() + ' ' + UI.t('egp') }));
    box.appendChild(UI.el('p', { text: p.description }));
    box.appendChild(UI.el('p', { class: 'meta', text: [p.propertyType, p.bedrooms ? p.bedrooms + ' ' + UI.t('beds') : '', p.sizeM2 ? p.sizeM2 + ' m²' : ''].filter(Boolean).join(' · ') }));
    if (p.latPublic !== '' && p.latPublic != null && window.L) { // approximate position only (rounded to ~1 km)
      var m = L.map('map').setView([p.latPublic, p.lngPublic], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(m);
      L.circle([p.latPublic, p.lngPublic], { radius: 1000 }).addTo(m);
    } else $('map').hidden = true;
    if (!BX.Auth.isLoggedIn()) return;
    $('actions').hidden = false;
    $('favBtn').onclick = function () { UI.guard(async function () { var r = await BX.call('favorite.toggle', { propertyId: id }); UI.toast(r.favorite ? '♥' : '♡'); }); };
    $('reqForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { await BX.call('request.create', { propertyId: id, type: $('rtype').value, message: $('rmsg').value }); UI.toast('OK'); $('rmsg').value = ''; }); };
  });
})();

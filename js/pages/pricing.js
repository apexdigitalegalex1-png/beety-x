(function () {
  document.addEventListener('DOMContentLoaded', async function () {
    var d = await UI.guard(function () { return BX.call('plan.list'); }); if (!d) return;
    var box = document.getElementById('plans'); box.textContent = '';
    d.items.forEach(function (p) {
      var c = UI.el('div', { class: 'card' }, [UI.el('h3', { text: p.name }), UI.el('p', { class: 'price', text: p.priceEgp + ' ' + UI.t('egp') }), UI.el('p', { class: 'meta', text: p.durationDays + ' days · ' + p.listingLimit + ' listings' })]);
      var b = UI.el('button', { class: 'primary', text: UI.t('send') });
      b.onclick = function () { if (!BX.Auth.isLoggedIn()) { location.href = 'login.html'; return; } var f = document.getElementById('payForm'); f.hidden = false; f.elements.planId.value = p.id; };
      c.appendChild(b); box.appendChild(c);
    });
    if (!d.items.length) box.appendChild(UI.el('p', { class: 'muted', text: UI.t('noResults') }));
    document.getElementById('payForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () {
      var o = {}; new FormData(e.target).forEach(function (v, k) { if (v !== '') o[k] = v; });
      var r = await BX.call('payment.submit', o); UI.toast('Submitted: ' + r.amount + ' EGP, ' + r.status); }); };
  });
})();

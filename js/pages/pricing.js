(function () {
  var items = [];
  function render() {
    var box = document.getElementById('plans'); box.textContent = '';
    items.forEach(function (p) {
      var c = UI.el('div', { class: 'card' }, [UI.el('h3', { text: p.name }), UI.el('p', { class: 'price', text: UI.num(p.priceEgp) + ' ' + UI.t('egp') }), UI.el('p', { class: 'meta', text: UI.fmt('pr_meta', { d: UI.num(p.durationDays), l: UI.num(p.listingLimit) }) })]);
      var b = UI.el('button', { class: 'primary', text: UI.t('pr_subscribe') });
      b.onclick = function () { if (!BX.Auth.isLoggedIn()) { location.href = 'login.html'; return; } var f = document.getElementById('payForm'); f.hidden = false; f.elements.planId.value = p.id; };
      c.appendChild(b); box.appendChild(c);
    });
    if (!items.length) box.appendChild(UI.el('p', { class: 'muted', text: UI.t('noResults') }));
  }
  document.addEventListener('DOMContentLoaded', async function () {
    var d = await UI.guard(function () { return BX.call('plan.list'); }); if (!d) return;
    items = d.items; render();
    document.getElementById('payForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () {
      var o = {}; new FormData(e.target).forEach(function (v, k) { if (v !== '') o[k] = v; });
      var r = await BX.call('payment.submit', o); UI.toast(UI.fmt('pr_done', { a: UI.num(r.amount), s: UI.label('st', r.status) })); }); };
  });
  document.addEventListener('bx:lang', render);
})();

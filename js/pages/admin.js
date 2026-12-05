(function () {
  var $ = function (i) { return document.getElementById(i); };
  async function load() {
    var s = await UI.guard(function () { return BX.call('admin.stats'); });
    if (!s) { return; }
    $('stats').textContent = 'Users: ' + s.users + ' · Open tickets: ' + s.openTickets + ' · Pending payments: ' + s.pendingPayments + ' · ' + JSON.stringify(s.propertiesByStatus);
    var p = await UI.guard(function () { return BX.call('admin.property.pending'); });
    var box = $('pending'); box.textContent = '';
    (p ? p.items : []).forEach(function (x) {
      var row = UI.el('div', { class: 'row' }, [UI.el('span', { text: x.title + ' · ' + x.price + ' · ' + x.addressPrivate })]);
      ['approve', 'reject'].forEach(function (d) { var b = UI.el('button', { class: 'primary', text: d }); b.onclick = function () { UI.guard(async function () { await BX.call('admin.property.moderate', { id: x.id, decision: d, verified: d === 'approve' }); load(); }); }; row.appendChild(b); });
      box.appendChild(row);
    });
    var pay = await UI.guard(function () { return BX.call('admin.payment.pending'); });
    var pb = $('pays'); pb.textContent = '';
    (pay ? pay.items : []).forEach(function (x) {
      var row = UI.el('div', { class: 'row' }, [UI.el('span', { text: x.amount + ' EGP · ref ' + x.gatewayRef })]);
      ['approve', 'reject'].forEach(function (d) { var b = UI.el('button', { class: 'primary', text: d }); b.onclick = function () { UI.guard(async function () { await BX.call('admin.payment.review', { paymentId: x.id, decision: d }); load(); }); }; row.appendChild(b); });
      pb.appendChild(row);
    });
  }
  document.addEventListener('DOMContentLoaded', load);
})();

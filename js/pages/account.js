(function () {
  if (!BX.Auth.isLoggedIn()) { location.href = 'login.html'; return; }
  var $ = function (i) { return document.getElementById(i); };
  function fill(id, items, render) { var n = $(id); n.textContent = ''; items.forEach(function (i) { n.appendChild(render(i)); }); if (!items.length) n.appendChild(UI.el('p', { class: 'muted', text: '—' })); }
  document.addEventListener('DOMContentLoaded', async function () {
    var me = await UI.guard(function () { return BX.Auth.me(); });
    if (!me) { location.href = 'login.html'; return; }
    $('me').textContent = me.name + ' (' + me.role + ')';
    if (me.role === 'admin' || me.role === 'super_admin') $('me').appendChild(UI.el('a', { href: 'admin.html', text: ' · ' + UI.t('admin') }));
    var mine = await UI.guard(function () { return BX.call('property.mine'); });
    if (mine) fill('mine', mine.items, function (p) { var c = UI.propertyCard(p); c.appendChild(UI.el('p', { class: 'meta', text: p.status })); return c; });
    var fav = await UI.guard(function () { return BX.call('favorite.list'); });
    if (fav) fill('favs', fav.items, UI.propertyCard);
    var rq = await UI.guard(function () { return BX.call('request.list'); });
    if (rq) fill('reqs', rq.received, function (r) {
      var row = UI.el('div', { class: 'row' }, [UI.el('span', { text: r.type + ': ' + r.message + ' [' + r.status + ']' })]);
      if (r.status === 'open') ['accepted', 'declined'].forEach(function (s) { var b = UI.el('button', { class: 'primary', text: s }); b.onclick = function () { UI.guard(async function () { await BX.call('request.respond', { id: r.id, status: s }); location.reload(); }); }; row.appendChild(b); });
      return row; });
    var nt = await UI.guard(function () { return BX.call('notification.list'); });
    if (nt) fill('notes', nt.items, function (n) { return UI.el('p', { text: n.title + (n.readAt ? '' : ' •') }); });
    $('pwForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { var o = {}; new FormData(e.target).forEach(function (v, k) { o[k] = v; }); await BX.Auth.changePassword(o); UI.toast('OK'); e.target.reset(); }); };
    $('out').onclick = async function () { await UI.guard(function () { return BX.Auth.logout(); }); location.href = 'index.html'; };
  });
})();

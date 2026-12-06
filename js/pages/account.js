(function () {
  if (!BX.Auth.isLoggedIn()) { location.href = 'login.html'; return; }
  var $ = function (i) { return document.getElementById(i); };
  var D = {}; // last fetched data, so a language switch re-renders without refetching
  function fill(id, items, render) { var n = $(id); n.textContent = ''; items.forEach(function (i) { n.appendChild(render(i)); }); if (!items.length) n.appendChild(UI.el('p', { class: 'muted', text: '—' })); }
  function respond(id, status) { return function () { UI.guard(async function () { await BX.call('request.respond', { id: id, status: status }); location.reload(); }); }; }

  function render() {
    if (D.me) {
      $('me').textContent = D.me.name + ' (' + UI.label('role', D.me.role) + ')';
      if (D.me.role === 'admin' || D.me.role === 'super_admin') $('me').appendChild(UI.el('a', { href: 'admin.html', text: ' · ' + UI.t('admin') }));
    }
    if (D.mine) fill('mine', D.mine, function (p) { var c = UI.propertyCard(p); c.appendChild(UI.el('p', { class: 'meta', text: UI.label('st', p.status) })); return c; });
    if (D.favs) fill('favs', D.favs, UI.propertyCard);
    if (D.reqs) fill('reqs', D.reqs, function (r) {
      var row = UI.el('div', { class: 'row' }, [UI.el('span', { text: UI.label('rq', r.type) + ': ' + r.message + ' [' + UI.label('st', r.status) + ']' })]);
      if (r.status === 'open') [['accepted', 'accept'], ['declined', 'decline']].forEach(function (s) { var b = UI.el('button', { class: 'primary', text: UI.t(s[1]) }); b.onclick = respond(r.id, s[0]); row.appendChild(b); });
      return row;
    });
    if (D.notes) fill('notes', D.notes, function (n) { return UI.el('p', { text: (UI.has('nt:' + n.title) ? UI.t('nt:' + n.title) : n.title) + (n.readAt ? '' : ' •') }); });
    UI.applyLang();
  }

  document.addEventListener('DOMContentLoaded', async function () {
    D.me = await UI.guard(function () { return BX.Auth.me(); });
    if (!D.me) { location.href = 'login.html'; return; }
    render();
    var mine = await UI.guard(function () { return BX.call('property.mine'); }); if (mine) D.mine = mine.items;
    var fav = await UI.guard(function () { return BX.call('favorite.list'); }); if (fav) D.favs = fav.items;
    var rq = await UI.guard(function () { return BX.call('request.list'); }); if (rq) D.reqs = rq.received;
    var nt = await UI.guard(function () { return BX.call('notification.list'); }); if (nt) D.notes = nt.items;
    render();
    $('pwForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { var o = {}; new FormData(e.target).forEach(function (v, k) { o[k] = v; }); await BX.Auth.changePassword(o); UI.toast(UI.t('ok')); e.target.reset(); }); };
    $('out').onclick = async function () { await UI.guard(function () { return BX.Auth.logout(); }); location.href = 'index.html'; };
  });
  document.addEventListener('bx:lang', render);
})();

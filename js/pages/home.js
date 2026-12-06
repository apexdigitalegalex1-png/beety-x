(function () {
  'use strict';
  var page = 1, size = 12, last = null, $ = function (id) { return document.getElementById(id); };
  var D = window.BX_DATA || { governorates: [], types: [] };
  function lang() { return UI.lang(); }
  function opt(v, label) { var o = document.createElement('option'); o.value = v; o.textContent = label; return o; }

  function fillSelects() {
    ['pt', 'hpt'].forEach(function (id) { D.types.forEach(function (t) { var o = opt(t.id, lang() === 'ar' ? t.ar : t.en); o.setAttribute('data-i18n', 't_' + t.id); $(id).appendChild(o); }); });
    ['gv', 'hgov'].forEach(function (id) { D.governorates.forEach(function (g) { var o = opt(g.id, lang() === 'ar' ? g.ar : g.en); o.setAttribute('data-gov', g.id); $(id).appendChild(o); }); });
  }
  function tiles() {
    var tt = $('typeTiles'), gt = $('govTiles');
    D.types.forEach(function (t) {
      var a = UI.el('button', { type: 'button', class: 'tile' }, [UI.el('span', { class: 'ico' }), UI.el('strong', { 'data-i18n': 't_' + t.id })]);
      a.firstChild.appendChild(UI.icon(t.id === 'land' ? 'pin' : (t.id === 'shop' || t.id === 'office') ? 'key' : 'home', 26));
      a.onclick = function () { $('pt').value = t.id; apply(); };
      tt.appendChild(a);
    });
    D.governorates.forEach(function (g) {
      var c = UI.el('button', { type: 'button', class: 'chip', 'data-gov': g.id, text: g.ar });
      c.onclick = function () { $('gv').value = g.id; apply(); };
      gt.appendChild(c);
    });
    [['w1', 'shield'], ['w2', 'lock'], ['w3', 'key'], ['w4', 'chat']].forEach(function (x) { $(x[0]).appendChild(UI.icon(x[1], 26)); });
  }
  function scrollToResults() { var r = $('results'); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  function apply() { page = 1; load(); scrollToResults(); }

  function skeletons(n) { var l = $('list'); l.textContent = ''; for (var i = 0; i < n; i++) l.appendChild(UI.el('div', { class: 'card sk' }, [UI.el('div', { class: 'thumb' }), UI.el('div', { class: 'pbody' }, [UI.el('p', { class: 'ln' }), UI.el('p', { class: 'ln s' })])])); }

  async function load() {
    var f = { page: page, pageSize: size, sort: $('sort').value };
    if ($('q').value.trim()) f.q = $('q').value.trim();
    if ($('lt').value) f.listingType = $('lt').value;
    if ($('pt').value) f.propertyType = $('pt').value;
    if ($('gv').value) f.governorateId = $('gv').value;
    if ($('min').value) f.minPrice = Number($('min').value);
    if ($('max').value) f.maxPrice = Number($('max').value);
    skeletons(6);
    var d = await UI.guard(function () { return BX.call('property.search', f); });
    if (!d) { $('list').textContent = ''; return; }
    last = d; render();
  }
  // built from data, so it is re-rendered (without refetching) when the language changes
  function render() {
    var list = $('list'); list.textContent = '';
    if (!last) return;
    if (!last.items.length) list.appendChild(UI.el('p', { class: 'empty-state', 'data-i18n': 'empty', text: UI.t('empty') }));
    last.items.forEach(function (p) { list.appendChild(UI.propertyCard(p)); });
    UI.applyLang(); UI.reveal(list);
    $('pg').textContent = UI.num(page) + ' / ' + UI.num(Math.max(1, Math.ceil(last.total / size)));
    $('prev').disabled = page <= 1; $('next').disabled = page * size >= last.total;
  }
  document.addEventListener('bx:lang', render);

  var reload = UI.debounce(function () { page = 1; load(); }, 350);
  ['q', 'lt', 'pt', 'gv', 'min', 'max', 'sort'].forEach(function (id) { $(id).addEventListener('input', reload); });
  $('prev').onclick = function () { page--; load(); }; $('next').onclick = function () { page++; load(); };

  $('heroForm').onsubmit = function (e) {
    e.preventDefault();
    var lt = document.querySelector('input[name="hlt"]:checked');
    $('lt').value = lt ? lt.value : ''; $('q').value = $('hq').value.trim(); $('pt').value = $('hpt').value; $('gv').value = $('hgov').value;
    apply();
  };
  document.addEventListener('DOMContentLoaded', function () { fillSelects(); tiles(); UI.applyLang(); load(); });
})();

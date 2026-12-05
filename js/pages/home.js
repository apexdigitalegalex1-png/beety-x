(function () {
  var page = 1, size = 12, $ = function (id) { return document.getElementById(id); };
  async function load() {
    var f = { page: page, pageSize: size, sort: $('sort').value };
    if ($('q').value.trim()) f.q = $('q').value.trim();
    if ($('lt').value) f.listingType = $('lt').value;
    if ($('pt').value) f.propertyType = $('pt').value;
    if ($('min').value) f.minPrice = Number($('min').value);
    if ($('max').value) f.maxPrice = Number($('max').value);
    var d = await UI.guard(function () { return BX.call('property.search', f); });
    if (!d) return;
    var list = $('list'); list.textContent = '';
    if (!d.items.length) list.appendChild(UI.el('p', { class: 'muted', text: UI.t('noResults') }));
    d.items.forEach(function (p) { list.appendChild(UI.propertyCard(p)); });
    $('pg').textContent = page + ' / ' + Math.max(1, Math.ceil(d.total / size));
    $('prev').disabled = page <= 1; $('next').disabled = page * size >= d.total;
  }
  var reload = UI.debounce(function () { page = 1; load(); }, 350);
  ['q', 'lt', 'pt', 'min', 'max', 'sort'].forEach(function (id) { $(id).addEventListener('input', reload); });
  $('prev').onclick = function () { page--; load(); }; $('next').onclick = function () { page++; load(); };
  document.addEventListener('DOMContentLoaded', load);
})();

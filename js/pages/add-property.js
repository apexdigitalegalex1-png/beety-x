(function () {
  if (!BX.Auth.isLoggedIn()) location.href = 'login.html';
  var NUM = ['price', 'bedrooms', 'bathrooms', 'sizeM2', 'latPrivate', 'lngPrivate'];
  document.getElementById('propForm').onsubmit = function (e) {
    e.preventDefault();
    UI.guard(async function () {
      var o = {}; new FormData(e.target).forEach(function (v, k) { if (v !== '') o[k] = NUM.indexOf(k) > -1 ? Number(v) : v; });
      var r = await BX.call('property.create', o);
      UI.toast('Submitted for review (' + r.status + ')'); setTimeout(function () { location.href = 'account.html'; }, 1200);
    });
  };
})();

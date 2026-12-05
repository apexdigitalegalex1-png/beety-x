(function () {
  var $ = function (i) { return document.getElementById(i); }, pending = null, pendingPw = null;
  function data(f) { var o = {}; new FormData(f).forEach(function (v, k) { if (v !== '') o[k] = v; }); return o; }
  function device() { return navigator.userAgent.slice(0, 100); }
  $('loginForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { var p = data(e.target); p.device = device(); await BX.Auth.login(p); location.href = 'account.html'; }); };
  $('regForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () {
    var p = data(e.target); var r = await BX.Auth.register(p); pending = p.phone; pendingPw = p.password; $('otpForm').hidden = false;
    UI.toast(r.devOtp ? 'DEV code: ' + r.devOtp : 'Code sent'); }); };
  $('otpForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { await BX.Auth.verify({ phone: pending, password: pendingPw, code: data(e.target).code, device: device() }); location.href = 'account.html'; }); };
  var fphone = null;
  $('forgotForm').onsubmit = function (e) { e.preventDefault(); UI.guard(async function () { fphone = data(e.target).phone; var r = await BX.Auth.forgot({ phone: fphone }); $('resetBox').hidden = false; UI.toast(r.devOtp ? 'DEV code: ' + r.devOtp : 'If the account exists, a code was sent'); }); };
  $('resetBtn').onclick = function () { UI.guard(async function () { var f = $('forgotForm'); var d = data(f); await BX.Auth.reset({ phone: fphone, code: d.code, newPassword: d.newPassword }); UI.toast('Password changed. Log in again.'); }); };
})();

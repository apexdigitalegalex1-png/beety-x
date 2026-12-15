/* Login / register page. All text is inserted with textContent (no HTML injection). */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var forms = ['loginForm', 'regForm', 'otpForm', 'forgotForm', 'mfaForm', 'recoveryBox', 'pwForm'];
  var chal = null, mfaKind = null, afterRecovery = null;   // staff 2FA state (the challenge token proves the password step)
  var pending = null, pendingPw = null, fphone = null, femail = null;
  var mode = 'none', emailHint = '', cdTimer = null, cdLeft = 0;   // mode comes from the server (auth.config)

  var T = UI.t;
  // backend field-error code -> message key suffix
  var CODE_KEY = { required: 'required', format: 'format', pattern: 'format', bad_format: 'format', bad_phone: 'format', bad_email: 'format', bad_username: 'format', bad_id: 'format',
    min: 'short', too_short: 'short', too_small: 'short', max: 'long', too_long: 'long', too_large: 'long', unknown_field: 'unknown', not_allowed: 'unknown',
    type: 'type', type_bool: 'type', type_int: 'type', type_number: 'type', type_string: 'type', weak: 'weak', reserved_username: 'reserved' };
  function fieldMsg(d) {
    var byName = UI.has('fe_' + d.field) ? T('fe_' + d.field) : null;
    if (d.code === 'reserved_username') return T('fc_reserved');
    if (byName && d.code !== 'required') return byName;
    var k = CODE_KEY[d.code]; return (k && T('fc_' + k)) || byName || T('fc_invalid');
  }

  function show(id) {
    forms.forEach(function (f) { $(f).hidden = f !== id; });
    var isTab = id === 'loginForm' || id === 'regForm';
    document.querySelector('.tabs').hidden = !isTab;
    $('tabLogin').classList.toggle('active', id === 'loginForm'); $('tabLogin').setAttribute('aria-selected', String(id === 'loginForm'));
    $('tabReg').classList.toggle('active', id === 'regForm'); $('tabReg').setAttribute('aria-selected', String(id === 'regForm'));
    clearErrors();
  }
  function clearErrors() {
    $('formMsg').hidden = true; $('formMsg').textContent = '';
    document.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
    document.querySelectorAll('.field input').forEach(function (i) { i.classList.remove('invalid'); });
  }
  function message(text, ok) {
    var m = $('formMsg'); m.textContent = text; m.hidden = false; m.className = 'form-msg' + (ok ? ' ok' : '');
  }
  function fieldError(form, field, text) {
    var slot = form.querySelector('.err[data-for="' + field + '"]'); if (!slot) return false;
    slot.textContent = text; var inp = form.querySelector('[name="' + field + '"]'); if (inp) inp.classList.add('invalid'); return true;
  }
  var lastErr = null; // re-rendered when the language changes
  function showError(form, e) {
    clearErrors(); lastErr = { form: form, e: e };
    if (e && e.code === 'USERNAME_TAKEN' && fieldError(form, 'username', T('e_USERNAME_TAKEN'))) { setStatus('', ''); return; }
    if (e && e.code === 'PHONE_TAKEN' && fieldError(form, 'phone', T('e_PHONE_TAKEN'))) return;
    if (e && e.code === 'EMAIL_TAKEN' && fieldError(form, 'email', T('e_EMAIL_TAKEN'))) return;
    if (e && e.code === 'ACCOUNT_INACTIVE' && mode === 'email' && form.id === 'loginForm') { message(T('login_unverified')); return; }
    if (e && e.code === 'VALIDATION_FAILED' && Array.isArray(e.details)) e.details.forEach(function (d) { if (form.id === 'loginForm' && (d.field === 'phone' || d.field === 'username')) d.field = 'identifier'; });
    if (e && e.code === 'VALIDATION_FAILED' && Array.isArray(e.details) && e.details.length) {
      var general = true;
      e.details.forEach(function (d) {
        var slot = form.querySelector('.err[data-for="' + d.field + '"]');
        if (slot) { slot.textContent = fieldMsg(d); var inp = form.querySelector('[name="' + d.field + '"]'); if (inp) inp.classList.add('invalid'); general = false; }
      });
      if (general) message(T('e_VALIDATION_FAILED') + '.');
      return;
    }
    message(UI.errText(e));
  }
  function data(f) { var o = {}; new FormData(f).forEach(function (v, k) { if (v !== '') o[k] = String(v).trim(); }); return o; }
  function home(r) { var role = r && r.user && r.user.role; return (role === 'admin' || role === 'super_admin' || role === 'staff') ? 'admin.html' : 'account.html'; }
  function device() { return navigator.userAgent.slice(0, 100); }

  async function submit(form, btn, work) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = T('working'); clearErrors();
    try { await work(); } catch (e) { showError(form, e); } finally { btn.disabled = false; btn.textContent = label; if (btn.id === 'resendBtn') renderResend(); }
  }
  function sub(form) { return form.querySelector('button.primary[type="submit"]'); }

  $('tabLogin').onclick = function () { show('loginForm'); };
  $('tabReg').onclick = function () { show('regForm'); };
  $('showForgot').onclick = function (e) { e.preventDefault(); show('forgotForm'); };
  $('backToLogin').onclick = function (e) { e.preventDefault(); show('loginForm'); };
  function syncEyes() { document.querySelectorAll('[data-eye]').forEach(function (b) { var shown = $(b.getAttribute('data-eye')).type !== 'password'; b.textContent = T(shown ? 'hide' : 'show'); b.setAttribute('aria-label', T(shown ? 'eye_hide_aria' : 'eye_show_aria')); }); }
  document.querySelectorAll('[data-eye]').forEach(function (b) {
    b.onclick = function () { var i = $(b.getAttribute('data-eye')); i.type = i.type === 'password' ? 'text' : 'password'; syncEyes(); };
  });

  $('loginForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var f = data(e.target), id = (f.identifier || '').trim();
      var p = { password: f.password, device: device() };
      if (/^[+\d\u0660-\u0669\u06F0-\u06F9][\d\s\-+()\u0660-\u0669\u06F0-\u06F9]*$/.test(id)) p.phone = id; else p.username = id.toLowerCase();
      var r = await BX.Auth.login(p);
      if (r && r.mfa) { await startMfa(r); return; }   // staff: password is only step 1
      location.href = home(r);
    });
  };

  $('regForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var p = data(e.target); p.device = device(); p.lang = UI.lang();
      var r = await BX.Auth.register(p);
      if (r && r.session) { location.href = home(r); return; }          // verification switched off on the server
      pending = p.phone; pendingPw = p.password; show('otpForm');
      if (r && r.channel === 'email') { emailHint = r.emailHint || p.email || ''; renderOtpIntro(); startCountdown(r.cooldownSec || 60); message(T('otp_sent_email'), true); }
      else { emailHint = ''; renderOtpIntro(); message(r && r.devOtp ? T('dev_otp') + r.devOtp : T('otp_sent'), true); }
    });
  };

  // ---------- staff two-factor ----------
  async function startMfa(r) {
    chal = r.challenge; mfaKind = r.mfa; show('mfaForm'); $('m_code').value = '';
    var enroll = r.mfa === 'enroll';
    $('mfaSetup').hidden = !enroll; $('mfaTitle').textContent = T(enroll ? 'mfa_title_enroll' : 'mfa_title_verify');
    $('mfaIntro').hidden = enroll; $('m_code').maxLength = enroll ? 6 : 9;
    if (enroll) {
      var s = await BX.Auth.mfaEnrollStart({ challenge: chal });
      $('mfaSecret').textContent = s.secret; $('mfaLink').href = s.otpauthUri;
    }
    $('m_code').focus();
  }
  function afterSignIn(r) {
    if (r && r.mustChangePassword) { show('pwForm'); return; }
    location.href = home(r);
  }
  $('mfaForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var code = (data(e.target).code || '').trim(), r;
      if (mfaKind === 'enroll') {
        r = await BX.Auth.mfaEnrollConfirm({ challenge: chal, code: code, device: device() });
        $('recoveryList').textContent = (r.recoveryCodes || []).join('\n');
        afterRecovery = function () { afterSignIn(r); };
        show('recoveryBox');
        return;
      }
      r = await BX.Auth.mfaVerify({ challenge: chal, code: code, device: device() });
      afterSignIn(r);
    });
  };
  $('mfaCancel').onclick = function (ev) { ev.preventDefault(); chal = null; BX.setToken(null); show('loginForm'); };
  $('recoverySaved').onclick = function () { if (afterRecovery) afterRecovery(); };
  $('pwForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var f = data(e.target); await BX.Auth.changePassword({ currentPassword: f.currentPassword, newPassword: f.newPassword });
      location.href = 'admin.html';
    });
  };

  function renderOtpIntro() {
    var emailMode = !!emailHint;
    $('otp_p').textContent = emailMode ? T('otp_p_email').replace('{email}', emailHint) : T('otp_p');
    $('otpEmailTools').hidden = !emailMode;
  }
  function renderResend() {
    var b = $('resendBtn'); b.disabled = cdLeft > 0;
    b.textContent = cdLeft > 0 ? T('otp_resend_in').replace('{s}', String(cdLeft)) : T('otp_resend');
  }
  function startCountdown(sec) {
    clearInterval(cdTimer); cdLeft = Math.max(0, Math.ceil(sec)); renderResend();
    if (!cdLeft) return;
    cdTimer = setInterval(function () { cdLeft--; renderResend(); if (cdLeft <= 0) clearInterval(cdTimer); }, 1000);
  }
  $('resendBtn').onclick = function () {
    if (cdLeft > 0) return;
    submit($('otpForm'), $('resendBtn'), async function () {
      try {
        var r = await BX.Auth.resend({ phone: pending, password: pendingPw, lang: UI.lang() });
        emailHint = r.emailHint || emailHint; renderOtpIntro(); startCountdown(r.cooldownSec || 60); message(T('otp_sent_email'), true);
      } catch (e) {
        if (e && e.code === 'EMAIL_COOLDOWN' && e.details && e.details.retryAfterSec) startCountdown(e.details.retryAfterSec);
        throw e;
      }
    });
  };
  $('otpBack').onclick = function (ev) { ev.preventDefault(); clearInterval(cdTimer); show('regForm'); };

  $('otpForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      await BX.Auth.verify({ phone: pending, password: pendingPw, code: data(e.target).code, device: device() });
      location.href = 'account.html';
    });
  };

  $('forgotForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var d = data(e.target), r;
      if (mode === 'email') { femail = (d.email || '').toLowerCase(); r = await BX.Auth.forgot({ email: femail, lang: UI.lang() }); }
      else { fphone = d.phone; r = await BX.Auth.forgot({ phone: fphone }); }
      $('resetBox').hidden = false;
      message(mode === 'email' ? T('fg_sent_email') : (r && r.devOtp ? T('dev_otp') + r.devOtp : T('fg_sent')), true);
    });
  };
  $('resetBtn').onclick = function () {
    var f = $('forgotForm'), d = data(f);
    submit(f, $('resetBtn'), async function () {
      await BX.Auth.reset(mode === 'email' ? { email: femail, code: d.code, newPassword: d.newPassword } : { phone: fphone, code: d.code, newPassword: d.newPassword });
      show('loginForm'); message(T('pw_changed'), true);
    });
  };

  // live username check: lowercase as you type, validate locally, then ask the server (debounced)
  var uTimer = null, uSeq = 0, uInput = $('r_user'), uStatus = $('userStatus');
  var statusKey = '', statusCls = '';
  function setStatus(key, cls) { statusKey = key; statusCls = cls || ''; uStatus.textContent = key ? T(key) : ''; uStatus.className = 'status ' + statusCls; }
  uInput.addEventListener('input', function () {
    var v = uInput.value.toLowerCase().replace(/\s/g, ''); if (v !== uInput.value) uInput.value = v;
    clearTimeout(uTimer); uInput.classList.remove('invalid');
    var slot = document.querySelector('.err[data-for="username"]'); if (slot) slot.textContent = '';
    if (!v) return setStatus('', '');
    if (!/^[a-z][a-z0-9_]{2,19}$/.test(v)) return setStatus('u_bad', 'bad');
    setStatus('u_checking', '');
    var seq = ++uSeq;
    uTimer = setTimeout(async function () {
      try { var r = await BX.call('auth.checkUsername', { username: v }); if (seq !== uSeq) return; setStatus(r.available ? 'u_ok' : 'u_taken', r.available ? 'good' : 'bad'); }
      catch (err) { if (seq === uSeq) setStatus('', ''); }
    }, 450);
  });

  // language switch: re-translate everything that was built from JS
  document.addEventListener('bx:lang', function () {
    syncEyes(); setStatus(statusKey, statusCls); renderOtpIntro(); renderResend(); applyMode();
    var msg = $('formMsg'); if (!msg.hidden && lastErr) showError(lastErr.form, lastErr.e); else if (!msg.hidden) msg.hidden = true;
  });
  // The server decides how accounts are verified; the page adapts (falls back to the classic form if the call fails).
  function applyMode() {
    var email = mode === 'email';
    $('r_email').required = email; $('r_email_opt').hidden = email;
    $('r_fine').textContent = T(email ? 'r_fine_email' : 'r_fine');
    $('fgPhone').hidden = email; $('fgEmail').hidden = !email;
    $('f_phone').disabled = email; $('f_email').disabled = !email;
  }
  applyMode();
  BX.Auth.config().then(function (c) { mode = (c && c.verification) || 'none'; applyMode(); }).catch(function () {});
  syncEyes();
  show('loginForm');
})();

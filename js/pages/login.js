/* Login / register page. All text is inserted with textContent (no HTML injection). */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var forms = ['loginForm', 'regForm', 'otpForm', 'forgotForm'];
  var pending = null, pendingPw = null, fphone = null;

  var MSG = {
    LOGIN_FAILED: 'رقم الهاتف أو كلمة المرور غير صحيحة.',
    ACCOUNT_LOCKED: 'تم إيقاف المحاولات مؤقتًا بسبب كثرة الأخطاء. حاول لاحقًا.',
    ACCOUNT_INACTIVE: 'هذا الحساب غير مفعّل أو موقوف.',
    PHONE_TAKEN: 'هذا الرقم مسجّل بالفعل. جرّب تسجيل الدخول.',
    USERNAME_TAKEN: 'اسم المستخدم مستخدم بالفعل. اختر اسمًا آخر.',
    RATE_LIMITED: 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.',
    OTP_INVALID: 'الرمز غير صحيح أو انتهت صلاحيته.',
    SMS_NOT_CONFIGURED: 'خدمة الرسائل غير مفعّلة حاليًا.',
    CONFIG: 'الموقع غير مرتبط بالخادم بعد (config.js).',
    BAD_RESPONSE: 'تعذّر قراءة رد الخادم. حاول مرة أخرى.',
    PAYLOAD_TOO_LARGE: 'البيانات المدخلة كبيرة جدًا.'
  };
  var FIELD = {
    required: 'هذا الحقل مطلوب.', format: 'الصيغة غير صحيحة.', min: 'القيمة قصيرة جدًا.', max: 'القيمة طويلة جدًا.',
    pattern: 'الصيغة غير صحيحة.', unknown_field: 'حقل غير مسموح.', type: 'قيمة غير صالحة.', weak: 'كلمة المرور ضعيفة.'
  };
  var FIELD_BY_NAME = {
    phone: 'رقم الهاتف غير صحيح. اكتب رقمًا مصريًا مثل 01012345678.',
    email: 'البريد الإلكتروني غير صحيح.',
    password: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حروف وأرقام.',
    name: 'اكتب اسمك (حرفان على الأقل).',
    username: 'اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا صغيرًا أو أرقامًا أو _ ، ويبدأ بحرف.',
    identifier: 'اكتب رقم الهاتف أو اسم المستخدم.'
  };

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
  function showError(form, e) {
    clearErrors();
    if (e && e.code === 'USERNAME_TAKEN' && fieldError(form, 'username', MSG.USERNAME_TAKEN)) { setStatus('', ''); return; }
    if (e && e.code === 'PHONE_TAKEN' && fieldError(form, 'phone', MSG.PHONE_TAKEN)) return;
    if (e && e.code === 'VALIDATION_FAILED' && Array.isArray(e.details)) e.details.forEach(function (d) { if (form.id === 'loginForm' && (d.field === 'phone' || d.field === 'username')) d.field = 'identifier'; if (d.code === 'reserved_username') d.reserved = true; });
    if (e && e.code === 'VALIDATION_FAILED' && Array.isArray(e.details) && e.details.length) {
      var general = true;
      e.details.forEach(function (d) {
        var slot = form.querySelector('.err[data-for="' + d.field + '"]');
        if (slot) {
          slot.textContent = d.reserved ? 'هذا الاسم محجوز. اختر اسمًا آخر.' : FIELD_BY_NAME[d.field] && d.code !== 'required' ? FIELD_BY_NAME[d.field] : (FIELD[d.code] || FIELD_BY_NAME[d.field] || 'قيمة غير صالحة.');
          var inp = form.querySelector('[name="' + d.field + '"]'); if (inp) inp.classList.add('invalid');
          general = false;
        }
      });
      if (general) message('تحقق من البيانات المدخلة.');
      return;
    }
    if (e && (e.name === 'TypeError' || /fetch|network/i.test(e.message || ''))) return message('تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.');
    message(MSG[e && e.code] || 'حدث خطأ غير متوقع. حاول مرة أخرى.');
  }
  function data(f) { var o = {}; new FormData(f).forEach(function (v, k) { if (v !== '') o[k] = String(v).trim(); }); return o; }
  function home(r) { var role = r && r.user && r.user.role; return (role === 'admin' || role === 'super_admin') ? 'admin.html' : 'account.html'; }
  function device() { return navigator.userAgent.slice(0, 100); }

  async function submit(form, btn, work) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = 'جارٍ التنفيذ...'; clearErrors();
    try { await work(); } catch (e) { showError(form, e); } finally { btn.disabled = false; btn.textContent = label; }
  }
  function sub(form) { return form.querySelector('button.primary[type="submit"]'); }

  $('tabLogin').onclick = function () { show('loginForm'); };
  $('tabReg').onclick = function () { show('regForm'); };
  $('showForgot').onclick = function (e) { e.preventDefault(); show('forgotForm'); };
  $('backToLogin').onclick = function (e) { e.preventDefault(); show('loginForm'); };
  document.querySelectorAll('[data-eye]').forEach(function (b) {
    b.onclick = function () { var i = $(b.getAttribute('data-eye')), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'إخفاء' : 'إظهار'; };
  });

  $('loginForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var f = data(e.target), id = (f.identifier || '').trim();
      var p = { password: f.password, device: device() };
      if (/^[+\d\u0660-\u0669\u06F0-\u06F9][\d\s\-+()\u0660-\u0669\u06F0-\u06F9]*$/.test(id)) p.phone = id; else p.username = id.toLowerCase();
      var r = await BX.Auth.login(p); location.href = home(r);
    });
  };

  $('regForm').onsubmit = function (e) {
    e.preventDefault();
    submit(e.target, sub(e.target), async function () {
      var p = data(e.target); p.device = device();
      var r = await BX.Auth.register(p);
      if (r && r.session) { location.href = home(r); return; }          // SMS code switched off on the server
      pending = p.phone; pendingPw = p.password; show('otpForm');             // SMS code required
      message(r && r.devOtp ? 'رمز التجربة: ' + r.devOtp : 'تم إرسال الرمز إلى هاتفك.', true);
    });
  };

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
      fphone = data(e.target).phone;
      var r = await BX.Auth.forgot({ phone: fphone }); $('resetBox').hidden = false;
      message(r && r.devOtp ? 'رمز التجربة: ' + r.devOtp : 'إذا كان الرقم مسجّلًا فسيصلك رمز.', true);
    });
  };
  $('resetBtn').onclick = function () {
    var f = $('forgotForm'), d = data(f);
    submit(f, $('resetBtn'), async function () {
      await BX.Auth.reset({ phone: fphone, code: d.code, newPassword: d.newPassword });
      show('loginForm'); message('تم تغيير كلمة المرور. سجّل الدخول من جديد.', true);
    });
  };

  // live username check: lowercase as you type, validate locally, then ask the server (debounced)
  var uTimer = null, uSeq = 0, uInput = $('r_user'), uStatus = $('userStatus');
  function setStatus(text, cls) { uStatus.textContent = text; uStatus.className = 'status ' + (cls || ''); }
  uInput.addEventListener('input', function () {
    var v = uInput.value.toLowerCase().replace(/\s/g, ''); if (v !== uInput.value) uInput.value = v;
    clearTimeout(uTimer); uInput.classList.remove('invalid');
    var slot = document.querySelector('.err[data-for="username"]'); if (slot) slot.textContent = '';
    if (!v) return setStatus('', '');
    if (!/^[a-z][a-z0-9_]{2,19}$/.test(v)) return setStatus('الصيغة غير صحيحة بعد', 'bad');
    setStatus('جارٍ التحقق...', '');
    var seq = ++uSeq;
    uTimer = setTimeout(async function () {
      try { var r = await BX.call('auth.checkUsername', { username: v }); if (seq !== uSeq) return; setStatus(r.available ? '✓ الاسم متاح' : '✕ الاسم مستخدم بالفعل', r.available ? 'good' : 'bad'); }
      catch (err) { if (seq === uSeq) setStatus('', ''); }
    }, 450);
  });

  show('loginForm');
})();

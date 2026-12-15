/* Admin dashboard. All data is inserted with textContent. Permissions are enforced by the server (auth:'admin'); this page only hides what the server would refuse. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var el = function (t, a, c) { return UI.el(t, a, c); };
  var current = 'overview';

  var STATUS_AR = { pending_review: 'قيد المراجعة', approved: 'معتمد', rejected: 'مرفوض', draft: 'مسودة', active: 'نشط', suspended: 'موقوف', pending: 'معلّق', open: 'مفتوحة', closed: 'مغلقة', sold: 'تم البيع', rented: 'تم التأجير', deleted: 'محذوف' };
  var ROLE_AR = { user: 'مستخدم', admin: 'أدمن (قديم)', staff: 'موظف', super_admin: 'مدير عام' };
  var TYPE_AR = { apartment: 'شقة', villa: 'فيلا', land: 'أرض', office: 'مكتب', shop: 'محل', chalet: 'شاليه', building: 'عمارة', other: 'أخرى' };
  // audit log: action / target codes written by the backend -> Arabic (admin dashboard is Arabic-only)
  var ACTION_AR = { 'auth.changePassword': 'تغيير كلمة المرور', 'auth.resetPassword': 'استعادة كلمة المرور', 'property.create': 'إضافة عقار', 'property.approve': 'اعتماد عقار', 'property.reject': 'رفض عقار',
    'payment.approve': 'تأكيد دفعة', 'payment.reject': 'رفض دفعة', 'user.active': 'تفعيل مستخدم', 'user.suspended': 'إيقاف مستخدم', 'settings.upsert': 'حفظ إعداد', 'plan.create': 'إضافة باقة', 'coupon.create': 'إنشاء كوبون' };
  var TARGET_AR = { User: 'مستخدم', Property: 'عقار', Payment: 'دفعة', SiteSettings: 'إعدادات', Plan: 'باقة', Coupon: 'كوبون' };
  // [key, title, permission(s) that make the item VISIBLE]. Visibility is cosmetic: every call is authorised again by the server.
  var SECTIONS = [
    ['overview', 'نظرة عامة', 'dashboard.view'], ['listings', 'مراجعة العقارات', 'properties.read'], ['payments', 'المدفوعات', 'payments.read'], ['users', 'المستخدمون', 'users.read'],
    ['plans', 'الباقات', 'plans.manage'], ['coupons', 'الكوبونات', 'coupons.manage'], ['settings', 'إعدادات الموقع', 'settings.manage'], ['audit', 'سجل الإجراءات القديم', 'audit.read']
  ];
  var me = null;
  function can(perm) {
    if (!perm) return true; if (!me || !me.staff || !me.staff.active) return false; if (me.staff.isSuper) return true;
    var have = me.staff.permissions || []; return (Array.isArray(perm) ? perm : [perm]).some(function (p) { return have.indexOf(p) !== -1; });
  }

  function ar(map, k) { return map[k] || k || '—'; }
  function money(n) { return Number(n || 0).toLocaleString('ar-EG') + ' ج.م'; }
  function gov(id) { return id ? UI.govName(id, 'ar') : ''; }
  function when(iso) { if (!iso) return '—'; var d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }); }
  function badge(text, kind) { return el('span', { class: 'badge ' + (kind || ''), text: text }); }
  function empty(msg) { return el('p', { class: 'empty', text: msg }); }
  function card(title, kids) { return el('section', { class: 'box adm-card' }, [el('h2', { text: title })].concat(kids || [])); }
  function msg(text, bad) { UI.toast(text, bad); }
  function errMsg(e) {
    var m = { RATE_LIMITED: 'محاولات كثيرة، انتظر دقيقة.', VALIDATION_FAILED: 'تحقق من القيم المدخلة.' };
    // never show the server's English message: map the error code through the Arabic dictionary
    return m[e && e.code] || (window.BX_I18N && BX_I18N.ar['e_' + (e && e.code)]) || 'حدث خطأ.';
  }
  async function run(fn) { try { return await fn(); } catch (e) { if (e.code === 'UNAUTHENTICATED') { location.href = 'login.html'; return null; } msg(errMsg(e), true); return null; } }
  function field(label, input) { return el('div', { class: 'field' }, [el('label', { text: label }), input]); }
  function input(name, type, ph, extra) { var i = el('input', Object.assign({ name: name, type: type || 'text', placeholder: ph || '' }, extra || {})); return i; }
  function table(heads, rows) {
    var thead = el('thead', {}, [el('tr', {}, heads.map(function (h) { return el('th', { text: h }); }))]);
    var tbody = el('tbody', {}, rows.map(function (r) { return el('tr', {}, r.map(function (c) { var td = el('td'); if (c && c.nodeType) td.appendChild(c); else td.textContent = c == null || c === '' ? '—' : c; return td; })); }));
    return el('div', { class: 'tbl-wrap' }, [el('table', { class: 'tbl' }, [thead, tbody])]);
  }
  function btn(text, cls, fn) { var b = el('button', { type: 'button', class: cls || 'ghost', text: text }); b.onclick = function () { b.disabled = true; Promise.resolve(fn()).finally(function () { b.disabled = false; }); }; return b; }

  // ---------- sections ----------
  var VIEWS = {};

  VIEWS.overview = async function (root) {
    var s = await run(function () { return BX.call('admin.stats'); }); if (!s) return;
    var by = s.propertiesByStatus || {}, total = Object.keys(by).reduce(function (a, k) { return a + by[k]; }, 0);
    var grid = el('div', { class: 'stats' });
    [['المستخدمون', s.users], ['إجمالي العقارات', total], ['بانتظار المراجعة', by.pending_review || 0], ['مدفوعات معلّقة', s.pendingPayments], ['تذاكر مفتوحة', s.openTickets]].forEach(function (x) {
      grid.appendChild(el('div', { class: 'stat' }, [el('strong', { text: String(x[1] == null ? 0 : x[1]) }), el('span', { text: x[0] })]));
    });
    root.appendChild(grid);
    var rows = Object.keys(by).map(function (k) { return [badge(ar(STATUS_AR, k), k), String(by[k])]; });
    root.appendChild(card('العقارات حسب الحالة', [rows.length ? table(['الحالة', 'العدد'], rows) : empty('لا توجد عقارات بعد.')]));
    if ((by.pending_review || 0) > 0 || s.pendingPayments > 0) {
      var todo = el('div', { class: 'row' });
      if (by.pending_review) todo.appendChild(btn('مراجعة ' + by.pending_review + ' عقار', 'primary', function () { go('listings'); }));
      if (s.pendingPayments) todo.appendChild(btn('مراجعة ' + s.pendingPayments + ' دفعة', 'primary', function () { go('payments'); }));
      root.appendChild(card('مطلوب منك', [todo]));
    }
  };

  VIEWS.listings = async function (root) {
    var r = await run(function () { return BX.call('admin.property.pending'); }); if (!r) return;
    if (!r.items.length) { root.appendChild(card('العقارات المعلّقة', [empty('لا توجد عقارات بانتظار المراجعة.')])); return; }
    r.items.forEach(function (p) {
      var note = el('input', { type: 'text', maxlength: '500', placeholder: 'ملاحظة للمالك (مطلوبة عند الرفض)' });
      var ver = el('input', { type: 'checkbox', id: 'v_' + p.id });
      var line = function (k, v) { return el('div', { class: 'kv' }, [el('span', { class: 'muted', text: k }), el('span', { text: v == null || v === '' ? '—' : String(v) })]); };
      var decide = function (d) {
        return async function () {
          if (d === 'reject' && !note.value.trim()) { msg('اكتب سبب الرفض أولًا.', true); return; }
          var ok = await run(function () { return BX.call('admin.property.moderate', { id: p.id, decision: d, note: note.value.trim() || undefined, verified: d === 'approve' && ver.checked }); });
          if (ok) { msg(d === 'approve' ? 'تم اعتماد العقار.' : 'تم رفض العقار.'); render(); }
        };
      };
      root.appendChild(el('article', { class: 'box adm-card' }, [
        el('h2', { text: p.title }),
        el('div', { class: 'kvs' }, [line('النوع', ar(TYPE_AR, p.propertyType) + ' · ' + (p.listingType === 'rent' ? 'إيجار' : 'بيع')), line('السعر', money(p.price)), line('المحافظة', gov(p.governorateId)), line('الغرف', p.bedrooms), line('المساحة', p.sizeM2 ? p.sizeM2 + ' م²' : ''), line('الدور', p.floor), line('رقم التواصل (خاص)', p.contactPhone), line('العنوان (خاص)', p.addressPrivate), line('تاريخ الإضافة', when(p.createdAt))]),
        (p.images && p.images.length) ? el('div', { class: 'adm-ph' }, p.images.map(function (im) { return el('a', { href: im.url, target: '_blank', rel: 'noopener' }, [el('img', { src: im.thumb, alt: p.title, loading: 'lazy' })]); })) : el('p', { class: 'muted', text: 'لا توجد صور مرفوعة' }),
        el('p', { class: 'desc', text: p.description || '' }),
        el('div', { class: 'row gap' }, [el('label', { class: 'chk', for: 'v_' + p.id }, [ver, el('span', { text: ' تم التحقق من المستندات (شارة التوثيق)' })])]),
        note,
        el('div', { class: 'row gap' }, [btn('اعتماد ونشر', 'primary', decide('approve')), btn('رفض', 'danger', decide('reject'))])
      ]));
    });
  };

  VIEWS.payments = async function (root) {
    var r = await run(function () { return BX.call('admin.payment.pending'); }); if (!r) return;
    if (!r.items.length) { root.appendChild(card('المدفوعات المعلّقة', [empty('لا توجد مدفوعات بانتظار المراجعة.')])); return; }
    var rows = r.items.map(function (x) {
      var act = el('div', { class: 'row' }, [
        btn('تأكيد', 'primary', async function () { if (await run(function () { return BX.call('admin.payment.review', { paymentId: x.id, decision: 'approve' }); })) { msg('تم تأكيد الدفع وتفعيل الاشتراك.'); render(); } }),
        btn('رفض', 'danger', async function () { if (await run(function () { return BX.call('admin.payment.review', { paymentId: x.id, decision: 'reject' }); })) { msg('تم رفض الدفعة.'); render(); } })
      ]);
      return [x.userName, x.userPhone, x.planName, money(x.amount), x.gatewayRef, when(x.createdAt), act];
    });
    root.appendChild(card('المدفوعات المعلّقة', [table(['العميل', 'الهاتف', 'الباقة', 'المبلغ', 'المرجع', 'التاريخ', 'إجراء'], rows)]));
  };

  VIEWS.users = async function (root) {
    var q = el('input', { type: 'search', placeholder: 'ابحث بالاسم أو رقم الهاتف', maxlength: '80' });
    var out = el('div');
    async function load() {
      var r = await run(function () { return BX.call('admin.user.list', { q: q.value.trim() || undefined, limit: 100 }); }); if (!r) return;
      out.textContent = '';
      if (!r.items.length) { out.appendChild(empty('لا يوجد مستخدمون مطابقون.')); return; }
      out.appendChild(el('p', { class: 'muted', text: 'الإجمالي: ' + r.total + (r.total > r.items.length ? ' (يعرض أول ' + r.items.length + ')' : '') }));
      out.appendChild(table(['الاسم', 'الهاتف', 'البريد', 'الدور', 'الحالة', 'التسجيل', 'إجراء'], r.items.map(function (u) {
        var protectedRow = u.role === 'super_admin';
        var next = u.status === 'suspended' ? 'active' : 'suspended';
        var b = protectedRow ? el('span', { class: 'muted', text: '—' }) : btn(next === 'suspended' ? 'إيقاف' : 'تفعيل', next === 'suspended' ? 'danger' : 'primary', async function () {
          if (await run(function () { return BX.call('admin.user.setStatus', { userId: u.id, status: next }); })) { msg('تم التحديث.'); load(); }
        });
        return [u.name, u.phone, u.email, ar(ROLE_AR, u.role), badge(ar(STATUS_AR, u.status), u.status), when(u.createdAt), b];
      })));
    }
    q.oninput = UI.debounce(load, 350);
    root.appendChild(card('المستخدمون', [q, out])); load();
  };

  VIEWS.plans = async function (root) {
    var r = await run(function () { return BX.call('plan.list'); });
    var items = (r && r.items) || [];
    root.appendChild(card('الباقات الحالية', [items.length ? table(['الاسم', 'السعر', 'المدة', 'حد العقارات', 'الحالة'], items.map(function (p) { return [p.name, money(p.priceEgp), p.durationDays + ' يوم', p.listingLimit, badge(p.active === false || p.active === 'FALSE' ? 'متوقفة' : 'نشطة', 'active')]; })) : empty('لا توجد باقات. أضف أول باقة من النموذج.')]));
    var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [
      field('اسم الباقة', input('name', 'text', 'مثال: الباقة الذهبية', { required: 'required', maxlength: '60' })),
      field('السعر (ج.م)', input('priceEgp', 'number', '0', { min: '0', step: '0.01', required: 'required' })),
      field('المدة (أيام)', input('durationDays', 'number', '30', { min: '1', required: 'required' })),
      field('عدد العقارات المسموح', input('listingLimit', 'number', '10', { min: '1', required: 'required' })),
      el('button', { type: 'submit', class: 'primary', text: 'إضافة الباقة' })
    ]);
    f.onsubmit = async function (e) {
      e.preventDefault(); var d = new FormData(f);
      var p = { name: String(d.get('name')).trim(), priceEgp: Number(d.get('priceEgp')), durationDays: parseInt(d.get('durationDays'), 10), listingLimit: parseInt(d.get('listingLimit'), 10), active: true };
      if (!p.name || isNaN(p.priceEgp) || isNaN(p.durationDays) || isNaN(p.listingLimit)) { msg('أكمل كل الحقول بقيم صحيحة.', true); return; }
      if (await run(function () { return BX.call('admin.plan.create', p); })) { msg('تمت إضافة الباقة.'); render(); }
    };
    root.appendChild(card('إضافة باقة', [f]));
  };

  VIEWS.coupons = async function (root) {
    var r = await run(function () { return BX.call('admin.coupon.list'); });
    var items = (r && r.items) || [];
    root.appendChild(card('الكوبونات', [items.length ? table(['الكود', 'النوع', 'القيمة', 'الحد الأقصى', 'ينتهي', 'الحالة'], items.map(function (c) { return [c.code, c.discountType === 'percent' ? 'نسبة %' : 'مبلغ ثابت', c.discountValue, Number(c.maxUses) ? c.maxUses : 'بلا حد', c.expiresAt ? when(c.expiresAt) : 'بلا انتهاء', badge(c.active === false || c.active === 'FALSE' ? 'معطّل' : 'فعّال', 'active')]; })) : empty('لا توجد كوبونات.')]));
    var type = el('select', { name: 'discountType' }, [el('option', { value: 'percent', text: 'نسبة مئوية %' }), el('option', { value: 'fixed', text: 'مبلغ ثابت (ج.م)' })]);
    var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [
      field('الكود (حروف إنجليزية كبيرة وأرقام)', input('code', 'text', 'WELCOME10', { required: 'required', maxlength: '40', dir: 'ltr' })),
      field('نوع الخصم', type),
      field('قيمة الخصم', input('discountValue', 'number', '10', { min: '0', step: '0.01', required: 'required' })),
      field('أقصى عدد استخدامات (0 = بلا حد)', input('maxUses', 'number', '0', { min: '0' })),
      field('تاريخ الانتهاء (اختياري)', input('expiresAt', 'date', '')),
      el('button', { type: 'submit', class: 'primary', text: 'إنشاء الكوبون' })
    ]);
    f.onsubmit = async function (e) {
      e.preventDefault(); var d = new FormData(f), code = String(d.get('code')).trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,40}$/.test(code)) { msg('الكود: 3 أحرف على الأقل، حروف إنجليزية كبيرة وأرقام فقط.', true); return; }
      var v = Number(d.get('discountValue')); if (isNaN(v) || v <= 0 || (d.get('discountType') === 'percent' && v > 100)) { msg('قيمة الخصم غير صحيحة.', true); return; }
      var p = { code: code, discountType: String(d.get('discountType')), discountValue: v, maxUses: parseInt(d.get('maxUses') || '0', 10) || 0, active: true };
      if (d.get('expiresAt')) p.expiresAt = new Date(d.get('expiresAt') + 'T23:59:59').toISOString();
      if (await run(function () { return BX.call('admin.coupon.create', p); })) { msg('تم إنشاء الكوبون.'); render(); }
    };
    root.appendChild(card('كوبون جديد', [f]));
  };

  VIEWS.settings = async function (root) {
    var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [
      el('p', { class: 'muted', text: 'أضف أو عدّل إعدادًا بالمفتاح. أمثلة: freeListingLimit (عدد العقارات المجانية)، siteName، contactPhone. الإعدادات "العامة" تظهر للزوار.' }),
      field('المفتاح', input('key', 'text', 'freeListingLimit', { required: 'required', maxlength: '60', dir: 'ltr' })),
      field('القيمة', input('value', 'text', '2', { maxlength: '1000' })),
      el('label', { class: 'chk' }, [el('input', { type: 'checkbox', name: 'isPublic' }), el('span', { text: ' إعداد عام (يظهر للزوار)' })]),
      el('button', { type: 'submit', class: 'primary', text: 'حفظ الإعداد' })
    ]);
    f.onsubmit = async function (e) {
      e.preventDefault(); var d = new FormData(f), k = String(d.get('key')).trim();
      if (!/^[a-zA-Z0-9_.]{2,60}$/.test(k)) { msg('المفتاح: حروف إنجليزية وأرقام و _ . فقط.', true); return; }
      if (await run(function () { return BX.call('admin.settings.upsert', { key: k, value: String(d.get('value') || ''), isPublic: d.get('isPublic') === 'on' }); })) { msg('تم الحفظ.'); f.reset(); }
    };
    root.appendChild(card('إعدادات الموقع', [f]));
  };

  VIEWS.audit = async function (root) {
    var r = await run(function () { return BX.call('admin.audit.list', { limit: 100 }); }); if (!r) return;
    root.appendChild(card('آخر 100 إجراء إداري', [r.items.length ? table(['الوقت', 'الإجراء', 'الهدف', 'المعرّف', 'المنفّذ'], r.items.map(function (a) { return [when(a.createdAt), ar(ACTION_AR, a.action), ar(TARGET_AR, a.targetType), a.targetId, a.actorId]; })) : empty('لا يوجد نشاط مسجّل.')]));
  };

  // ---------- shell ----------
  async function render() {
    var root = $('panel'); root.textContent = ''; root.appendChild(el('div', { class: 'skeleton' }));
    var fresh = el('div');
    await VIEWS[current](fresh);
    root.textContent = ''; root.appendChild(fresh);
    $('title').textContent = (SECTIONS.filter(function (s) { return s[0] === current; })[0] || [])[1] || '';
    Array.prototype.forEach.call($('nav').children, function (b) { b.classList.toggle('active', b.getAttribute('data-k') === current); });
  }
  function go(k, params) { current = k; BXAdmin.params = params || {}; try { history.replaceState(null, '', '#' + k); } catch (e) {} $('side').classList.remove('open'); render(); }

  async function boot() {
    if (!BX.Auth.isLoggedIn()) { location.href = 'login.html'; return; }
    try { me = await BX.Auth.me(); } catch (e) { location.href = 'login.html'; return; }
    if (!me || !me.staff || !me.staff.active) { $('denied').hidden = false; document.querySelector('.adm').hidden = true; return; }   // not an active staff principal (or no 2FA / no role): the server would refuse anyway
    BXAdmin.me = me;
    $('who').textContent = me.name + ' · ' + (BXAdmin.roleLabel ? BXAdmin.roleLabel(me.staff.roleKey) : ar(ROLE_AR, me.role)) + (me.staff.employeeId ? ' · ' + me.staff.employeeId : '');
    var allowed = SECTIONS.filter(function (s) { return can(s[2]); });
    if (!allowed.length) allowed = [['mine', 'حسابي', null]];
    allowed.forEach(function (s) { var b = el('button', { type: 'button', class: 'nav-item', 'data-k': s[0], text: s[1] }); b.onclick = function () { go(s[0]); }; $('nav').appendChild(b); });
    current = allowed[0][0];
    $('menu').onclick = function () { $('side').classList.toggle('open'); };
    $('refresh').onclick = render;
    $('out').onclick = async function () { try { await BX.Auth.logout(); } catch (e) {} location.href = 'index.html'; };
    var h = (location.hash || '').slice(1); if (VIEWS[h] && allowed.some(function (s) { return s[0] === h; })) current = h;
    window.addEventListener('hashchange', function () { var k = (location.hash || '').slice(1); if (k !== current && VIEWS[k] && allowed.some(function (s) { return s[0] === k; })) { current = k; $('side').classList.remove('open'); render(); } });   // deep links / back button
    render();
  }
  // Helpers + registry for admin-staff.js (employee management screens), which is loaded right after this file.
  var BXAdmin = window.BXAdmin = { $: $, el: el, card: card, table: table, btn: btn, field: field, input: input, msg: msg, run: run, when: when, badge: badge, empty: empty, ar: ar, money: money,
    VIEWS: VIEWS, SECTIONS: SECTIONS, go: go, render: render, can: can, me: null, params: {}, current: function () { return current; } };
  document.addEventListener('DOMContentLoaded', boot);
})();

/* Admin dashboard: Employee Management & Staff Permissions screens.
 * All text is inserted with textContent. Hiding a button here is NOT security: every call below is authorised again by the server
 * (permission per route, who-may-act-on-whom, maker-checker). This file only avoids showing actions the server would refuse. */
(function () {
  'use strict';
  var A = window.BXAdmin; if (!A) return;
  var el = A.el, card = A.card, table = A.table, btn = A.btn, field = A.field, msg = A.msg, run = A.run, when = A.when, badge = A.badge, empty = A.empty, can = A.can;
  var call = function (a, p) { return BX.call(a, p || {}); };
  var isSuper = function () { return !!(A.me && A.me.staff && A.me.staff.isSuper); };

  var ROLE_AR = { super_admin: 'مدير عام', property_manager: 'مدير العقارات', verification_officer: 'مسؤول التوثيق', support_agent: 'موظف دعم العملاء', sales_agent: 'موظف مبيعات', finance_officer: 'موظف مالي', marketing_manager: 'مدير التسويق',
    technical_support: 'موظف الدعم الفني', content_manager: 'مدير المحتوى', moderator: 'مشرف المحتوى', operations_manager: 'مدير العمليات', hr_manager: 'مدير الموارد البشرية', support_lead: 'مشرف الدعم', finance_manager: 'مدير مالي',
    property_moderator: 'مراجع العقارات (قديم)', document_verifier: 'مسؤول توثيق المستندات (قديم)' };
  var TIER_AR = { default: 'الأدوار الافتراضية العشرة', optional: 'أدوار اختيارية', custom: 'أدوار مخصّصة' };
  A.roleLabel = function (k) { return ROLE_AR[k] || (k ? String(k).replace(/^custom_/, '') : 'موظف'); };
  var ROLE_DESC_AR = { super_admin: 'تحكّم كامل. الدور الوحيد الذي يدير الموظفين والأدوار والصلاحيات، ولا يُمنح من نماذج الموظفين.', property_manager: 'يراجع العقارات ويعتمدها (مع العنوان الخاص) ويدير مكتب طلبات العملاء: يرى كل الطلبات ويُسندها ويعيد إسنادها ويغيّر حالة أي طلب.',
    verification_officer: 'يراجع مستندات ملكية العقارات. بلا أموال وبلا بيانات تواصل العملاء.', support_agent: 'يرد على تذاكر الدعم ويعمل على طلبات العملاء المسندة إليه. بلا هاتف أو بريد أو مستندات أو أموال.',
    sales_agent: 'يعمل على طلبات العملاء (العملاء المحتملين) المسندة إليه، ويرى بيانات تواصل صاحب الطلب في طلباته فقط. قراءة فقط على العقارات.', finance_officer: 'يراجع الدفعات والإثباتات ويطلب الاستردادات (المُنشئ).',
    marketing_manager: 'الباقات والكوبونات. بلا بيانات عملاء أو مالية.', technical_support: 'يعالج تذاكر الدعم الفني (رد وإغلاق). بلا مستندات أو أموال أو مكتب الطلبات.', content_manager: 'إعدادات الموقع والمحتوى (غير المالية) فقط.',
    moderator: 'يعتمد العقارات أو يرفضها. لا يرى العنوان الخاص ولا المستندات ولا الطلبات ولا الأموال.', operations_manager: 'يدير العمليات اليومية: العقارات والمستندات والتذاكر وطلبات العملاء والمهام وطلبات الفريق.',
    hr_manager: 'ملفات الموظفين والأقسام والإيقاف والمهام والطلبات. لا يضيف موظفين ولا يغيّر الأدوار.', support_lead: 'يُسند التذاكر ويغلقها ويُسند طلبات العملاء ويرى بيانات تواصل العملاء وأداء الفريق.',
    finance_manager: 'الاعتماد النهائي للدفعات والاستردادات (المُراجع). لا يعتمد ما بدأه بنفسه عند تفعيل الاعتماد المزدوج.' };
  var STATUS = { active: 'نشط', suspended: 'موقوف', terminated: 'منتهي', todo: 'قيد الانتظار', in_progress: 'جارية', done: 'مكتملة', cancelled: 'ملغاة', pending: 'معلّق', approved: 'معتمد', rejected: 'مرفوض',
    open: 'مفتوحة', closed: 'مغلقة', ok: 'نجح', denied: 'مرفوض', error: 'فشل', verified: 'موثّق', pending_approval: 'بانتظار الاعتماد', awaiting_approval: 'بانتظار الاعتماد', pending_review: 'قيد المراجعة', refunded: 'مُسترد' };
  var PRIORITY = { low: 'منخفضة', normal: 'عادية', high: 'عالية', urgent: 'عاجلة' };
  var REQ_TYPE = { access: 'صلاحية', leave: 'إجازة', equipment: 'معدات', other: 'أخرى' };
  var APPROVAL_TYPE = { payment_approval: 'اعتماد دفعة', refund: 'استرداد' };
  var st = function (k) { return STATUS[k] || k || '—'; };
  var ACTIONS = { 'access.denied': 'محاولة مرفوضة', 'route.failed': 'عملية فاشلة', 'data.read.sensitive': 'قراءة بيانات حساسة', 'staff.create': 'إضافة موظف', 'staff.update': 'تعديل موظف', 'staff.suspend': 'إيقاف موظف', 'staff.reactivate': 'إعادة تفعيل موظف',
    'staff.terminate': 'إنهاء حساب موظف', 'staff.resetPassword': 'إعادة تعيين كلمة مرور موظف', 'staff.resetMfa': 'إعادة تعيين التحقق بخطوتين', 'staff.role.assign': 'تغيير دور موظف', 'role.create': 'إنشاء دور', 'role.update': 'تعديل دور', 'role.delete': 'حذف دور',
    'role.escalationBlocked': 'منع تصعيد صلاحيات', 'department.create': 'إنشاء قسم', 'department.update': 'تعديل قسم', 'task.create': 'إسناد مهمة', 'task.update': 'تعديل مهمة', 'task.status': 'تغيير حالة مهمة', 'task.update.denied': 'محاولة على مهمة غيرك',
    'request.create': 'طلب موظف', 'request.decide': 'البتّ في طلب', 'ticket.assign': 'إسناد تذكرة', 'ticket.reply': 'رد على تذكرة', 'ticket.status': 'حالة تذكرة', 'document.verified': 'توثيق مستند', 'document.rejected': 'رفض مستند',
    'refund.request': 'طلب استرداد', 'approval.approve': 'اعتماد مالي', 'approval.reject': 'رفض اعتماد مالي', 'approval.makerChecker': 'منع الاعتماد الذاتي', 'finance.makerChecker': 'تغيير نظام الاعتماد المزدوج', 'payment.approve': 'تأكيد دفعة',
    'payment.reject': 'رفض دفعة', 'payment.approvalRequested': 'طلب اعتماد دفعة', 'auth.login.staff': 'دخول موظف', 'auth.mfa.enrolled': 'تفعيل التحقق بخطوتين', 'auth.mfa.failed': 'رمز تحقق خاطئ', 'auth.mfa.recoveryUsed': 'استخدام رمز استرداد',
    'custreq.assign': 'إسناد طلب عميل', 'custreq.reassign': 'إعادة إسناد طلب عميل', 'custreq.status': 'حالة طلب عميل', 'custreq.status.denied': 'محاولة على طلب غير مسند', 'custreq.history.denied': 'محاولة اطّلاع على سجل طلب', 'audit.verify': 'فحص سلامة السجل', 'owner.resetStaffMfa': 'استرجاع التحقق بخطوتين (المالك)', 'owner.resetDefaultRoles': 'إعادة الأدوار الافتراضية (المالك)', 'guard.selfModification': 'محاولة تعديل الذات', 'guard.lastSuperAdmin': 'حماية آخر مدير عام', 'guard.customerRouteOnStaff': 'محاولة على حساب موظف' };
  var PERM_AR = { 'dashboard.view': 'رؤية لوحة المؤشرات', 'users.read': 'قائمة العملاء (بدون الهاتف والبريد)', 'users.sensitive.read': 'هاتف وبريد العملاء', 'users.suspend': 'إيقاف حسابات العملاء', 'properties.read': 'العقارات المعلّقة', 'properties.private.read': 'العنوان الخاص للعقار',
    'properties.moderate': 'اعتماد/رفض العقارات', 'documents.read': 'مستندات العقارات', 'documents.verify': 'توثيق المستندات', 'payments.read': 'المدفوعات (بدون الإثباتات)', 'payments.proofs.read': 'إثباتات الدفع', 'payments.review': 'مراجعة الدفعات (المُنشئ)',
    'payments.approve': 'الاعتماد النهائي للدفعات (المُراجع)', 'refunds.read': 'المستردات', 'refunds.request': 'طلب استرداد (المُنشئ)', 'refunds.approve': 'اعتماد الاستردادات (المُراجع)', 'finance.records.read': 'الفواتير والسجلات المالية', 'tickets.read': 'تذاكر الدعم',
    'tickets.reply': 'الرد على التذاكر', 'tickets.assign': 'إسناد التذاكر', 'tickets.close': 'إغلاق التذاكر', 'tasks.read.all': 'كل المهام', 'tasks.assign': 'إسناد المهام', 'tasks.manage': 'تعديل أي مهمة', 'requests.read.all': 'كل طلبات الموظفين', 'requests.decide': 'البتّ في طلبات الموظفين',
    'staff.read': 'قائمة الموظفين', 'staff.update': 'تعديل بيانات الموظف', 'staff.suspend': 'إيقاف/تفعيل الموظفين', 'departments.read': 'الأقسام', 'departments.manage': 'إدارة الأقسام', 'roles.read': 'رؤية الأدوار', 'audit.read': 'سجل نشاط الموظفين',
    'performance.read.all': 'أداء كل الموظفين', 'plans.manage': 'الباقات', 'coupons.manage': 'الكوبونات', 'settings.manage': 'إعدادات الموقع (غير المالية)', 'staff.create': 'إضافة موظفين', 'staff.role.assign': 'تغيير دور موظف', 'staff.terminate': 'إنهاء حساب موظف',
    'staff.reset': 'إعادة تعيين كلمة المرور/التحقق', 'custreq.read': 'كل طلبات العملاء والعقارات 🔒', 'custreq.assign': 'إسناد طلبات العملاء', 'custreq.handle': 'العمل على الطلبات المسندة إليه', 'custreq.manage': 'تغيير حالة أي طلب وإغلاقه', 'roles.manage': 'إدارة الأدوار والصلاحيات', 'finance.settings': 'إعدادات الاعتماد المزدوج' };
  var GROUP_AR = { General: 'عام', Customers: 'العملاء', Properties: 'العقارات', Documents: 'المستندات', Finance: 'المالية', Support: 'الدعم', Tasks: 'المهام', Requests: 'الطلبات', Employees: 'الموظفون', Departments: 'الأقسام', Roles: 'الأدوار', Audit: 'التدقيق والأداء', Content: 'المحتوى', 'Customer requests': 'طلبات العملاء' };

  // ---------- helpers ----------
  function select(name, options, value, extra) {
    var s = el('select', Object.assign({ name: name }, extra || {}), options.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    s.value = value == null ? '' : value; return s;
  }
  function row(kids) { return el('div', { class: 'row' }, kids); }
  function kv(k, v) { return el('div', { class: 'kv' }, [el('span', { class: 'muted', text: k }), el('span', { text: v == null || v === '' ? '—' : String(v) })]); }
  function confirmBtn(text, cls, question, fn) { return btn(text, cls, function () { if (!window.confirm(question)) return Promise.resolve(); return fn(); }); }
  function secretBox(title, lines) {
    return el('div', { class: 'warn-box' }, [el('strong', { text: title })].concat(lines.map(function (l) { return el('div', { class: 'mono', dir: 'ltr', text: l }); }),
      [el('p', { class: 'muted', text: 'تظهر هذه البيانات مرة واحدة فقط ولا تُحفظ في أي مكان. سلّمها للموظف بشكل آمن؛ سيُطلب منه تغيير كلمة المرور وتفعيل التحقق بخطوتين عند أول دخول.' })]));
  }
  async function loadEmployees(extra) { var r = can('staff.read') ? await call('staff.employee.list', Object.assign({ limit: 200 }, extra || {})) : { items: [] }; return r.items; }
  async function loadRoles() { return can('roles.read') ? (await call('staff.role.list')).items : []; }
  async function loadDepartments() { return can('departments.read') ? (await call('staff.department.list')).items : []; }
  function reg(key, title, perm, view) { A.SECTIONS.push([key, title, perm]); A.VIEWS[key] = view; }

  // ================= 1. Employees list =================
  reg('employees', 'قائمة الموظفين', 'staff.read', async function (root) {
    var emps, deps;
    var q = el('input', { type: 'search', placeholder: 'بحث بالاسم أو الرقم الوظيفي', maxlength: '80' });
    var dep = select('dep', [['', 'كل الأقسام']]), sta = select('sta', [['', 'كل الحالات'], ['active', 'نشط'], ['suspended', 'موقوف'], ['terminated', 'منتهي']]);
    var holder = el('div');
    deps = await run(loadDepartments); if (!deps) return;
    deps.forEach(function (d) { dep.appendChild(el('option', { value: d.id, text: d.name })); });
    async function draw() {
      var r = await run(function () { return call('staff.employee.list', { q: q.value.trim() || undefined, departmentId: dep.value || undefined, status: sta.value || undefined, limit: 200 }); }); if (!r) return;
      holder.textContent = '';
      if (!r.items.length) { holder.appendChild(empty('لا يوجد موظفون مطابقون.')); return; }
      holder.appendChild(table(['الرقم الوظيفي', 'الاسم', 'الدور', 'القسم', 'الحالة', '2FA', 'آخر دخول', ''], r.items.map(function (e) {
        var acts = el('div', { class: 'row' });
        if (!e.isSuperAdmin && can('staff.update')) acts.appendChild(btn('تعديل', 'ghost', function () { A.go('employee_edit', { userId: e.userId }); }));
        return [e.employeeId, e.name, A.roleLabel(e.roleKey), e.departmentName || '—', badge(st(e.status), e.status), e.mfaEnrolled ? 'مفعّل' : 'غير مفعّل', when(e.lastLoginAt), acts];
      })));
    }
    var bar = row([q, dep, sta, btn('بحث', 'primary', draw)]); q.onkeydown = function (e) { if (e.key === 'Enter') draw(); };
    if (isSuper()) bar.appendChild(btn('+ إضافة موظف', 'ghost', function () { A.go('employee_add'); }));
    root.appendChild(card('الموظفون', [bar, holder])); await draw();
  });

  // ================= 2. Add employee (Super Admin only) =================
  reg('employee_add', 'إضافة موظف', 'staff.create', async function (root) {
    if (!isSuper()) { root.appendChild(card('إضافة موظف', [empty('إضافة الموظفين وتحديد أدوارهم متاحة للمدير العام فقط.')])); return; }
    var roles = await run(loadRoles), deps = await run(loadDepartments), emps = await run(function () { return loadEmployees(); }); if (!roles || !deps || !emps) return;
    var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [
      field('الاسم الكامل', el('input', { name: 'name', required: 'required', maxlength: '80' })),
      field('رقم الهاتف (حساب مستقل، غير مرتبط بحساب عميل)', el('input', { name: 'phone', required: 'required', dir: 'ltr', inputmode: 'tel', placeholder: '01012345678' })),
      field('البريد الإلكتروني (اختياري)', el('input', { name: 'email', type: 'email', dir: 'ltr' })),
      field('الدور', select('roleId', [['', 'اختر الدور']].concat(roles.filter(function (r) { return r.key !== 'super_admin' && r.status !== 'disabled'; }).map(function (r) { return [r.id, A.roleLabel(r.key) === r.key ? r.name : A.roleLabel(r.key)]; })))),
      field('القسم', select('departmentId', [['', 'بدون قسم']].concat(deps.filter(function (d) { return d.status === 'active'; }).map(function (d) { return [d.id, d.name]; })))),
      field('المسمى الوظيفي', el('input', { name: 'jobTitle', maxlength: '80' })),
      field('المدير المباشر', select('managerUserId', [['', 'بدون']].concat(emps.filter(function (e) { return e.status === 'active'; }).map(function (e) { return [e.userId, e.employeeId + ' · ' + e.name]; })))),
      el('p', { class: 'muted', text: 'دور «مدير عام» لا يُمنح من هذا النموذج. التحقق بخطوتين إجباري على كل موظف.' }),
      el('button', { type: 'submit', class: 'primary', text: 'إنشاء الحساب' })
    ]);
    var out = el('div');
    f.onsubmit = async function (e) {
      e.preventDefault(); var d = new FormData(f), p = {};
      ['name', 'phone', 'email', 'roleId', 'departmentId', 'jobTitle', 'managerUserId'].forEach(function (k) { var v = String(d.get(k) || '').trim(); if (v) p[k] = v; });
      if (!p.name || !p.phone || !p.roleId) { msg('الاسم والهاتف والدور مطلوبة.', true); return; }
      var r = await run(function () { return call('staff.employee.create', p); }); if (!r) return;
      f.reset(); out.textContent = '';
      out.appendChild(secretBox('تم إنشاء الحساب', ['الرقم الوظيفي: ' + r.employeeId, 'اسم الدخول: ' + r.username, 'كلمة المرور المؤقتة: ' + r.temporaryPassword]));
      msg('تم إنشاء الموظف.');
    };
    root.appendChild(card('موظف جديد', [f])); root.appendChild(out);
  });

  // ================= 3. Edit employee =================
  reg('employee_edit', 'تعديل موظف', 'staff.update', async function (root) {
    var emps = await run(function () { return loadEmployees(); }); if (!emps) return;
    var editable = emps.filter(function (e) { return !e.isSuperAdmin && e.status !== 'terminated' && e.userId !== (A.me && A.me.id); });
    var pick = select('u', [['', 'اختر موظفًا']].concat(editable.map(function (e) { return [e.userId, e.employeeId + ' · ' + e.name]; })), (A.params && A.params.userId) || '');
    var body = el('div');
    root.appendChild(card('اختيار الموظف', [pick, el('p', { class: 'muted', text: 'لا يمكنك تعديل حسابك بنفسك، ولا حسابات المدير العام من هنا.' })]));
    root.appendChild(body);
    var roles = isSuper() ? await run(loadRoles) : [], deps = await run(loadDepartments); if (!deps) return;
    async function draw() {
      body.textContent = ''; if (!pick.value) return;
      var e = await run(function () { return call('staff.employee.get', { userId: pick.value }); }); if (!e) return;
      var rows = [field('الاسم', el('input', { name: 'name', value: e.name, maxlength: '80' })), field('المسمى الوظيفي', el('input', { name: 'jobTitle', value: e.jobTitle || '', maxlength: '80' })),
        field('القسم', select('departmentId', [['', '—']].concat(deps.map(function (d) { return [d.id, d.name]; })), e.departmentId)),
        field('المدير المباشر', select('managerUserId', [['', '—']].concat(emps.filter(function (x) { return x.userId !== e.userId && x.status === 'active'; }).map(function (x) { return [x.userId, x.employeeId + ' · ' + x.name]; })), e.managerUserId))];
      if (isSuper()) rows.push(field('الدور (المدير العام فقط)', select('roleId', roles.filter(function (r) { return r.key !== 'super_admin'; }).map(function (r) { return [r.id, A.roleLabel(r.key) === r.key ? r.name : A.roleLabel(r.key)]; }), e.roleId)));
      else rows.push(kv('الدور', A.roleLabel(e.roleKey) + ' (يغيّره المدير العام فقط)'));
      rows.push(el('button', { type: 'submit', class: 'primary', text: 'حفظ التعديلات' }));
      var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, rows);
      f.onsubmit = async function (ev) {
        ev.preventDefault(); var d = new FormData(f), p = { userId: e.userId };
        ['name', 'jobTitle'].forEach(function (k) { var v = String(d.get(k) || '').trim(); if (v !== String(e[k] || '')) p[k] = v; });
        ['departmentId', 'managerUserId'].forEach(function (k) { var v = String(d.get(k) || ''); if (v && v !== String(e[k] || '')) p[k] = v; });
        if (isSuper()) { var rid = String(d.get('roleId') || ''); if (rid && rid !== e.roleId) p.roleId = rid; }
        if (Object.keys(p).length === 1) { msg('لا توجد تغييرات.', true); return; }
        if (p.roleId && !window.confirm('تغيير الدور يغيّر صلاحيات الموظف فورًا. متابعة؟')) return;
        if (await run(function () { return call('staff.employee.update', p); })) { msg('تم الحفظ.'); draw(); }
      };
      body.appendChild(card(e.employeeId + ' · ' + e.name, [kv('الحالة', st(e.status)), kv('التحقق بخطوتين', e.mfaEnrolled ? 'مفعّل' : 'لم يُفعّل بعد'), f]));
      if (isSuper()) {
        var tools = el('div', { class: 'row' }), out = el('div');
        tools.appendChild(confirmBtn('إعادة تعيين كلمة المرور', 'ghost', 'سيتم إنهاء كل جلسات الموظف وإنشاء كلمة مرور مؤقتة. متابعة؟', async function () {
          var r = await run(function () { return call('staff.employee.resetPassword', { userId: e.userId }); }); if (r) { out.textContent = ''; out.appendChild(secretBox('كلمة المرور المؤقتة', [r.temporaryPassword])); }
        }));
        tools.appendChild(confirmBtn('إعادة تعيين التحقق بخطوتين', 'ghost', 'سيُطلب من الموظف إعداد التحقق بخطوتين من جديد. متابعة؟', async function () {
          if (await run(function () { return call('staff.employee.resetMfa', { userId: e.userId }); })) { msg('تمت إعادة التعيين.'); draw(); }
        }));
        tools.appendChild(confirmBtn('إنهاء الحساب', 'danger', 'إنهاء الحساب نهائي ولا يمكن إعادة تفعيله (يبقى السجل). متابعة؟', async function () {
          if (await run(function () { return call('staff.employee.terminate', { userId: e.userId }); })) { msg('تم إنهاء الحساب.'); A.params = {}; A.render(); }
        }));
        body.appendChild(card('إجراءات المدير العام', [tools, out]));
      }
    }
    pick.onchange = draw; await draw();
  });

  // ================= 4. Departments =================
  reg('departments', 'الأقسام', 'departments.read', async function (root) {
    var deps = await run(loadDepartments), emps = await run(function () { return loadEmployees(); }); if (!deps || !emps) return;
    var manage = can('departments.manage');
    root.appendChild(card('الأقسام', [deps.length ? table(['القسم', 'الوصف', 'الموظفون', 'رئيس القسم', 'الحالة', ''], deps.map(function (d) {
      var acts = el('div', { class: 'row' });
      if (manage) {
        var head = select('h', [['', 'رئيس القسم']].concat(emps.filter(function (e) { return e.status === 'active' && e.departmentId === d.id; }).map(function (e) { return [e.userId, e.name]; })), d.headUserId);
        acts.appendChild(head); acts.appendChild(btn('تعيين', 'ghost', async function () { if (!head.value) return; if (await run(function () { return call('staff.department.update', { id: d.id, headUserId: head.value }); })) { msg('تم.'); A.render(); } }));
        acts.appendChild(btn(d.status === 'active' ? 'تعطيل' : 'تفعيل', 'ghost', async function () { if (await run(function () { return call('staff.department.update', { id: d.id, status: d.status === 'active' ? 'inactive' : 'active' }); })) { A.render(); } }));
      }
      return [d.name, d.description || '—', String(d.employees), d.headName || '—', badge(d.status === 'active' ? 'نشط' : 'معطّل', d.status === 'active' ? 'active' : 'suspended'), acts];
    })) : empty('لا توجد أقسام.')]));
    if (manage) {
      var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [field('اسم القسم', el('input', { name: 'name', required: 'required', maxlength: '60' })), field('الوصف', el('input', { name: 'description', maxlength: '200' })), el('button', { type: 'submit', class: 'primary', text: 'إضافة قسم' })]);
      f.onsubmit = async function (e) { e.preventDefault(); var d = new FormData(f), n = String(d.get('name')).trim(); if (n.length < 2) { msg('اكتب اسم القسم.', true); return; }
        if (await run(function () { return call('staff.department.create', { name: n, description: String(d.get('description') || '').trim() || undefined }); })) { msg('تمت الإضافة.'); A.render(); } };
      root.appendChild(card('قسم جديد', [f]));
    }
  });

  // ================= 5. Roles & permissions =================
  reg('roles', 'الأدوار والصلاحيات', 'roles.read', async function (root) {
    var roles = await run(loadRoles), cat = await run(function () { return call('staff.role.catalog'); }); if (!roles || !cat) return;
    var groups = {}; cat.items.forEach(function (p) { (groups[p.group] = groups[p.group] || []).push(p); });
    var sup = isSuper(), holder = el('div');
    var listBox = el('div', { class: 'role-list' });
    function permGrid(selected, editable) {
      var grid = el('div', { class: 'perm-grid' });
      Object.keys(groups).forEach(function (g) {
        var box = el('div', { class: 'perm-group' }, [el('strong', { text: GROUP_AR[g] || g })]);
        groups[g].forEach(function (p) {
          var cb = el('input', { type: 'checkbox', value: p.key }); cb.checked = selected.indexOf(p.key) !== -1;
          var locked = !p.grantable; cb.disabled = !editable || locked;
          var label = (PERM_AR[p.key] || p.key) + (p.sensitive ? ' 🔒' : '') + (locked ? ' (للمدير العام فقط)' : '');
          box.appendChild(el('label', { class: 'chk' }, [cb, el('span', { text: ' ' + label })]));
        });
        grid.appendChild(box);
      });
      return grid;
    }
    function picked(grid) { return Array.prototype.filter.call(grid.querySelectorAll('input[type=checkbox]'), function (c) { return c.checked && !c.disabled; }).map(function (c) { return c.value; }); }
    function showRole(r) {
      holder.textContent = '';
      var isSA = r.key === 'super_admin', editable = sup && !isSA, grid = permGrid(isSA ? Object.keys(cat.items.reduce(function (o, p) { o[p.key] = 1; return o; }, {})) : r.permissions, editable);
      var acts = el('div', { class: 'row' });
      if (editable) {
        acts.appendChild(btn('حفظ الصلاحيات', 'primary', async function () { if (await run(function () { return call('staff.role.update', { id: r.id, permissions: picked(grid) }); })) { msg('تم الحفظ. تسري التغييرات فورًا على كل موظفي الدور.'); A.render(); } }));
        acts.appendChild(btn(r.status === 'disabled' ? 'تفعيل الدور' : 'تعطيل الدور', 'ghost', async function () { if (await run(function () { return call('staff.role.update', { id: r.id, status: r.status === 'disabled' ? 'active' : 'disabled' }); })) A.render(); }));
        if (!r.isSystem) acts.appendChild(confirmBtn('حذف الدور', 'danger', 'حذف هذا الدور؟', async function () { if (await run(function () { return call('staff.role.delete', { id: r.id }); })) { msg('تم الحذف.'); A.render(); } }));
      }
      holder.appendChild(card((A.roleLabel(r.key) === r.key ? r.name : A.roleLabel(r.key)) + ' · ' + r.members + ' موظف', [el('p', { class: 'muted', text: ROLE_DESC_AR[r.key] || r.description || '' }), grid, acts,
        sup ? null : el('p', { class: 'muted', text: 'عرض فقط: تعديل الأدوار والصلاحيات للمدير العام فقط.' })].filter(Boolean)));
    }
    ['default', 'optional', 'custom'].forEach(function (tier) {
      var of = roles.filter(function (r) { return r.tier === tier; }); if (!of.length) return;
      listBox.appendChild(el('div', { class: 'tier-head', text: TIER_AR[tier] + ' (' + of.length + ')' }));
      of.forEach(function (r) { listBox.appendChild(btn((A.roleLabel(r.key) === r.key ? r.name : A.roleLabel(r.key)) + ' (' + r.members + ')' + (r.status === 'disabled' ? ' ⛔' : ''), 'ghost', function () { showRole(r); })); });
    });
    root.appendChild(card('الأدوار', [el('p', { class: 'muted', text: 'الأدوار الاختيارية لا تحلّ محلّ الأدوار الافتراضية العشرة ويمكن تجاهلها.' }), listBox])); root.appendChild(holder); showRole(roles.filter(function (r) { return r.key !== 'super_admin'; })[0] || roles[0]);
    if (sup) {
      var newGrid = permGrid([], true);
      var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [field('اسم الدور (إنجليزي أو عربي)', el('input', { name: 'name', required: 'required', maxlength: '60' })), field('الاسم بالعربية', el('input', { name: 'nameAr', maxlength: '60' })), field('الوصف', el('input', { name: 'description', maxlength: '300' })), newGrid, el('button', { type: 'submit', class: 'primary', text: 'إنشاء الدور' })]);
      f.onsubmit = async function (e) { e.preventDefault(); var d = new FormData(f), n = String(d.get('name')).trim(); if (n.length < 2) { msg('اكتب اسم الدور.', true); return; }
        if (await run(function () { return call('staff.role.create', { name: n, nameAr: String(d.get('nameAr') || '').trim() || undefined, description: String(d.get('description') || '').trim() || undefined, permissions: picked(newGrid) }); })) { msg('تم إنشاء الدور.'); A.render(); } };
      root.appendChild(card('دور مخصّص جديد', [el('p', { class: 'muted', text: 'الصلاحيات الخاصة بالمدير العام لا تظهر كخيارات: لا يمكن منحها لأي دور. 🔒 = بيانات حساسة.' }), f]));
    }
  });

  // ================= 6. Employee activity logs =================
  var logState = { offset: 0 };
  reg('activity', 'سجل نشاط الموظفين', 'audit.read', async function (root) {
    var emps = await run(function () { return loadEmployees(); }); if (!emps) return;
    var who = select('a', [['', 'كل الموظفين']].concat(emps.map(function (e) { return [e.userId, e.employeeId + ' · ' + e.name]; })));
    var res = select('r', [['', 'كل النتائج'], ['ok', 'نجح'], ['denied', 'مرفوض'], ['error', 'فشل']]), act = el('input', { type: 'search', placeholder: 'بداية اسم الإجراء (مثل staff.)', dir: 'ltr', maxlength: '60' });
    var from = el('input', { type: 'date' }), to = el('input', { type: 'date' }), holder = el('div'), pager = el('div', { class: 'row' }), LIM = 50;
    async function draw() {
      var p = { limit: LIM, offset: logState.offset }; if (who.value) p.actorId = who.value; if (res.value) p.result = res.value; if (act.value.trim()) p.action = act.value.trim();
      if (from.value) p.from = from.value; if (to.value) p.to = to.value + 'T23:59:59Z';
      var r = await run(function () { return call('staff.audit.list', p); }); if (!r) return;
      holder.textContent = ''; pager.textContent = '';
      holder.appendChild(r.items.length ? table(['الوقت', 'الموظف', 'الدور', 'الإجراء', 'الهدف', 'النتيجة', 'الصلاحية'], r.items.map(function (a) {
        return [when(a.createdAt), (a.employeeId ? a.employeeId + ' · ' : '') + (a.actorName || '—'), A.roleLabel(a.actorRole), ACTIONS[a.action] || a.action, (a.targetType || '') + (a.targetId ? ' ' + String(a.targetId).slice(0, 12) : ''), badge(st(a.result), a.result === 'ok' ? 'approved' : 'rejected'), a.permission || '—'];
      })) : empty('لا توجد سجلات.'));
      pager.appendChild(el('span', { class: 'muted', text: 'الإجمالي: ' + r.total }));
      if (logState.offset > 0) pager.appendChild(btn('السابق', 'ghost', function () { logState.offset = Math.max(0, logState.offset - LIM); return draw(); }));
      if (logState.offset + LIM < r.total) pager.appendChild(btn('التالي', 'ghost', function () { logState.offset += LIM; return draw(); }));
    }
    var integrity = el('p', { class: 'muted' });
    var verifyBtn = isSuper() ? btn('فحص سلامة السجل', 'ghost', async function () { var v = await run(function () { return call('staff.audit.verify'); }); if (!v) return; integrity.textContent = v.ok ? 'السجل سليم: ' + v.chained + ' صفًّا مترابطًا' + (v.legacy ? ' (و' + v.legacy + ' قديمًا غير قابل للفحص)' : '') + '.' : 'تحذير: السجل غير سليم عند الصف ' + (v.firstBreak ? v.firstBreak.index : '?') + ' (' + (v.firstBreak ? v.firstBreak.reason : '') + ').'; }) : null;
    root.appendChild(card('سجل النشاط', [row([who, res, act, from, to, btn('تطبيق', 'primary', function () { logState.offset = 0; return draw(); })].concat(verifyBtn ? [verifyBtn] : [])), integrity, el('p', { class: 'muted', text: 'لا تظهر هنا أرقام هواتف أو بريد أو مبالغ أو كلمات مرور أو رموز: تُحذف قبل الحفظ.' }), holder, pager])); await draw();
  });

  // ================= 7. Assigned tasks (+ my requests) =================
  reg('tasks', 'المهام المسندة', null, async function (root) {
    var mine = await run(function () { return call('staff.task.mine'); }); if (!mine) return;
    var NEXT = { todo: [['in_progress', 'ابدأ'], ['done', 'إنجاز']], in_progress: [['done', 'إنجاز'], ['todo', 'إرجاع']], done: [], cancelled: [] };
    root.appendChild(card('مهامي', [mine.items.length ? table(['المهمة', 'الأولوية', 'الاستحقاق', 'الحالة', ''], mine.items.map(function (t) {
      var acts = el('div', { class: 'row' }); (NEXT[t.status] || []).forEach(function (n) { acts.appendChild(btn(n[1], 'ghost', async function () { if (await run(function () { return call('staff.task.setMine', { id: t.id, status: n[0] }); })) A.render(); })); });
      return [t.title, PRIORITY[t.priority] || t.priority, t.dueAt ? when(t.dueAt) : '—', badge(st(t.status), t.status), acts];
    })) : empty('لا توجد مهام مسندة إليك.')]));
    if (can('tasks.assign')) {
      var emps = await run(function () { return loadEmployees({ status: 'active' }); }); if (!emps) return;
      var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [field('عنوان المهمة', el('input', { name: 'title', required: 'required', maxlength: '120' })), field('الوصف', el('input', { name: 'description', maxlength: '1000' })),
        field('إسناد إلى', select('assigneeId', [['', 'اختر موظفًا']].concat(emps.filter(function (e) { return !e.isSuperAdmin; }).map(function (e) { return [e.userId, e.employeeId + ' · ' + e.name]; })))),
        field('الأولوية', select('priority', [['low', 'منخفضة'], ['normal', 'عادية'], ['high', 'عالية'], ['urgent', 'عاجلة']], 'normal')), field('تاريخ الاستحقاق', el('input', { name: 'dueAt', type: 'date' })),
        el('button', { type: 'submit', class: 'primary', text: 'إسناد المهمة' })]);
      f.onsubmit = async function (e) { e.preventDefault(); var d = new FormData(f), p = { title: String(d.get('title')).trim(), assigneeId: String(d.get('assigneeId')), priority: String(d.get('priority')) };
        if (p.title.length < 2 || !p.assigneeId) { msg('اكتب العنوان واختر الموظف.', true); return; } var desc = String(d.get('description') || '').trim(); if (desc) p.description = desc; if (d.get('dueAt')) p.dueAt = String(d.get('dueAt'));
        if (await run(function () { return call('staff.task.create', p); })) { msg('تم إسناد المهمة.'); A.render(); } };
      root.appendChild(card('إسناد مهمة', [f]));
    }
    if (can('tasks.read.all')) {
      var all = await run(function () { return call('staff.task.list', { limit: 100 }); }); if (!all) return;
      root.appendChild(card('كل المهام', [all.items.length ? table(['المهمة', 'المنفّذ', 'القسم', 'الأولوية', 'الاستحقاق', 'الحالة', ''], all.items.map(function (t) {
        var acts = el('div', { class: 'row' }); if (can('tasks.manage') && t.status !== 'cancelled' && t.status !== 'done') acts.appendChild(confirmBtn('إلغاء', 'ghost', 'إلغاء هذه المهمة؟', async function () { if (await run(function () { return call('staff.task.update', { id: t.id, status: 'cancelled' }); })) A.render(); }));
        return [t.title, (t.assigneeEmployeeId ? t.assigneeEmployeeId + ' · ' : '') + t.assigneeName, t.departmentName || '—', PRIORITY[t.priority] || t.priority, t.dueAt ? when(t.dueAt) : '—', badge(st(t.status), t.status), acts];
      })) : empty('لا توجد مهام.')]));
    }
  });

  // ================= 8. Account status =================
  reg('account_status', 'حالة الحسابات', 'staff.read', async function (root) {
    var emps = await run(function () { return loadEmployees(); }); if (!emps) return;
    var count = function (s) { return emps.filter(function (e) { return e.status === s; }).length; };
    var grid = el('div', { class: 'stats' }); [['نشط', count('active')], ['موقوف', count('suspended')], ['منتهي', count('terminated')], ['بدون 2FA', emps.filter(function (e) { return !e.mfaEnrolled && e.status === 'active'; }).length]].forEach(function (x) { grid.appendChild(el('div', { class: 'stat' }, [el('strong', { text: String(x[1]) }), el('span', { text: x[0] })])); });
    root.appendChild(grid);
    var canSuspend = can('staff.suspend');
    root.appendChild(card('إيقاف وإعادة تفعيل الحسابات', [table(['الرقم الوظيفي', 'الاسم', 'الدور', 'الحالة', ''], emps.filter(function (e) { return !e.isSuperAdmin || isSuper(); }).map(function (e) {
      var acts = el('div', { class: 'row' }), self = A.me && e.userId === A.me.id;
      if (canSuspend && !self && e.status === 'active') acts.appendChild(confirmBtn('إيقاف', 'danger', 'إيقاف الحساب ينهي كل جلسات الموظف فورًا. متابعة؟', async function () { if (await run(function () { return call('staff.employee.setStatus', { userId: e.userId, status: 'suspended' }); })) { msg('تم الإيقاف.'); A.render(); } }));
      if (canSuspend && !self && e.status === 'suspended') acts.appendChild(btn('إعادة تفعيل', 'ghost', async function () { if (await run(function () { return call('staff.employee.setStatus', { userId: e.userId, status: 'active' }); })) { msg('تمت إعادة التفعيل.'); A.render(); } }));
      return [e.employeeId, e.name, A.roleLabel(e.roleKey), badge(st(e.status), e.status), acts];
    })), el('p', { class: 'muted', text: 'لا يمكن إيقاف حسابك بنفسك، ولا إيقاف آخر مدير عام نشط. الإنهاء النهائي من شاشة «تعديل موظف» للمدير العام فقط.' })]));
  });

  // ================= extra: requests, tickets, documents, finance, performance =================
  reg('requests', 'طلبات الموظفين', null, async function (root) {
    var mine = await run(function () { return call('staff.request.mine'); }); if (!mine) return;
    var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [field('النوع', select('type', [['access', 'صلاحية'], ['leave', 'إجازة'], ['equipment', 'معدات'], ['other', 'أخرى']], 'other')), field('الموضوع', el('input', { name: 'subject', required: 'required', maxlength: '120' })), field('التفاصيل', el('input', { name: 'body', maxlength: '1000' })), el('button', { type: 'submit', class: 'primary', text: 'إرسال الطلب' })]);
    f.onsubmit = async function (e) { e.preventDefault(); var d = new FormData(f), p = { type: String(d.get('type')), subject: String(d.get('subject')).trim() }; if (p.subject.length < 3) { msg('اكتب موضوع الطلب.', true); return; } var b = String(d.get('body') || '').trim(); if (b) p.body = b;
      if (await run(function () { return call('staff.request.create', p); })) { msg('تم إرسال الطلب.'); A.render(); } };
    root.appendChild(card('طلب جديد', [f]));
    root.appendChild(card('طلباتي', [mine.items.length ? table(['النوع', 'الموضوع', 'الحالة', 'ملاحظة'], mine.items.map(function (r) { return [REQ_TYPE[r.type] || r.type, r.subject, badge(st(r.status), r.status), r.decisionNote || '—']; })) : empty('لا توجد طلبات.')]));
    if (can('requests.read.all')) {
      var all = await run(function () { return call('staff.request.list', { status: 'pending', limit: 100 }); }); if (!all) return;
      root.appendChild(card('طلبات بانتظار القرار', [all.items.length ? table(['الموظف', 'النوع', 'الموضوع', 'التفاصيل', ''], all.items.map(function (r) {
        var acts = el('div', { class: 'row' });
        if (can('requests.decide') && r.requesterId !== (A.me && A.me.id)) {
          acts.appendChild(btn('موافقة', 'primary', async function () { if (await run(function () { return call('staff.request.decide', { id: r.id, decision: 'approve' }); })) A.render(); }));
          acts.appendChild(btn('رفض', 'ghost', async function () { if (await run(function () { return call('staff.request.decide', { id: r.id, decision: 'reject' }); })) A.render(); }));
        }
        return [r.requesterName, REQ_TYPE[r.type] || r.type, r.subject, r.body || '—', acts];
      })) : empty('لا توجد طلبات معلّقة.')]));
    }
  });

  reg('tickets', 'تذاكر الدعم', 'tickets.read', async function (root) {
    var r = await run(function () { return call('staff.ticket.list', { limit: 100 }); }); if (!r) return;
    var emps = can('tickets.assign') ? await run(function () { return loadEmployees({ status: 'active' }); }) : []; if (!emps) return;
    var holder = el('div');
    async function open(t) {
      var d = await run(function () { return call('staff.ticket.get', { id: t.id }); }); if (!d) return; holder.textContent = '';
      var msgs = el('div', {}, d.messages.map(function (m) { return el('div', { class: 'kv' }, [el('span', { class: 'muted', text: (m.isStaff ? 'الدعم' : 'العميل') + ' · ' + when(m.createdAt) }), el('span', { text: m.body })]); }));
      var kids = [kv('العميل', d.customerName + (d.customerPhone ? ' · ' + d.customerPhone : '')), kv('الحالة', st(d.status)), kv('أول رد', d.firstResponseAt ? when(d.firstResponseAt) : 'لم يُرد بعد'), msgs];
      if (can('tickets.reply') && d.status !== 'closed') { var body = el('input', { type: 'text', maxlength: '2000', placeholder: 'اكتب الرد' }); kids.push(row([body, btn('إرسال الرد', 'primary', async function () { if (!body.value.trim()) return; if (await run(function () { return call('staff.ticket.reply', { id: d.id, body: body.value.trim() }); })) { msg('تم الإرسال.'); open(t); } })])); }
      if (can('tickets.assign')) { var as = select('as', [['', 'إسناد إلى…']].concat(emps.map(function (e) { return [e.userId, e.employeeId + ' · ' + e.name]; }))); kids.push(row([as, btn('إسناد', 'ghost', async function () { if (!as.value) return; if (await run(function () { return call('staff.ticket.assign', { id: d.id, assigneeId: as.value }); })) { msg('تم الإسناد.'); open(t); } })])); }
      if (can('tickets.close')) kids.push(btn(d.status === 'closed' ? 'إعادة فتح' : 'إغلاق التذكرة', 'ghost', async function () { if (await run(function () { return call('staff.ticket.setStatus', { id: d.id, status: d.status === 'closed' ? 'open' : 'closed' }); })) { msg('تم.'); A.render(); } }));
      holder.appendChild(card(d.subject, kids));
    }
    root.appendChild(card('التذاكر', [r.items.length ? table(['الموضوع', 'العميل', 'الحالة', 'المسؤول', ''], r.items.map(function (t) { return [t.subject, t.customerName, badge(st(t.status), t.status), t.assignedName || '—', btn('فتح', 'ghost', function () { return open(t); })]; })) : empty('لا توجد تذاكر.')]));
    root.appendChild(holder);
  });

  reg('documents', 'مستندات العقارات', 'documents.read', async function (root) {
    var r = await run(function () { return call('staff.document.list', { limit: 100 }); }); if (!r) return;
    var verify = can('documents.verify');
    root.appendChild(card('مستندات الملكية (بيانات حساسة، كل اطّلاع مُسجَّل)', [r.items.length ? table(['العقار', 'النوع', 'الحالة', ''], r.items.map(function (d) {
      var acts = el('div', { class: 'row' }); if (d.storageKey) acts.appendChild(el('a', { href: d.storageKey, target: '_blank', rel: 'noopener noreferrer', text: 'فتح الملف' }));
      if (verify && d.verificationStatus === 'pending') { acts.appendChild(btn('توثيق', 'primary', async function () { if (await run(function () { return call('staff.document.verify', { id: d.id, decision: 'verified' }); })) A.render(); })); acts.appendChild(btn('رفض', 'ghost', async function () { if (await run(function () { return call('staff.document.verify', { id: d.id, decision: 'rejected' }); })) A.render(); })); }
      return [String(d.propertyId).slice(0, 12), d.docType || '—', badge(st(d.verificationStatus), d.verificationStatus), acts];
    })) : empty('لا توجد مستندات.')]));
  });

  reg('finance', 'الاعتمادات المالية', ['payments.approve', 'payments.review', 'refunds.approve', 'refunds.request', 'refunds.read', 'finance.records.read', 'payments.proofs.read', 'finance.settings'], async function (root) {
    var ap = can(['payments.approve', 'payments.review', 'refunds.approve', 'refunds.request']) ? await run(function () { return call('staff.approval.list', { status: 'pending', limit: 100 }); }) : { items: [], makerChecker: null };
    if (!ap) return;
    if (isSuper()) {
      var on = !!ap.makerChecker;
      root.appendChild(card('الاعتماد المزدوج (Maker-Checker)', [el('p', { text: 'الحالة: ' + (on ? 'مُفعّل: لا يعتمد أحد عملية بدأها بنفسه.' : 'غير مُفعّل: يكفي اعتماد شخص واحد. يُنصح بتفعيله عند وجود موظفَين ماليَّين على الأقل.') }),
        confirmBtn(on ? 'إيقاف الاعتماد المزدوج' : 'تفعيل الاعتماد المزدوج', on ? 'ghost' : 'primary', 'تغيير نظام الاعتماد المالي. متابعة؟', async function () { if (await run(function () { return call('staff.finance.setMakerChecker', { enabled: !on }); })) { msg('تم التغيير.'); A.render(); } })]));
    }
    var mineId = A.me && A.me.id;
    root.appendChild(card('بانتظار الاعتماد', [ap.items.length ? table(['النوع', 'المبلغ', 'بدأها', ''], ap.items.map(function (a) {
      var acts = el('div', { class: 'row' }), needs = a.type === 'refund' ? 'refunds.approve' : 'payments.approve';
      if (can(needs)) {
        var blocked = ap.makerChecker && a.requestedBy === mineId;
        if (blocked) acts.appendChild(el('span', { class: 'muted', text: 'بدأتَها أنت: يلزم شخص آخر' }));
        else { acts.appendChild(btn('اعتماد', 'primary', async function () { if (await run(function () { return call('staff.approval.decide', { id: a.id, decision: 'approve' }); })) { msg('تم الاعتماد.'); A.render(); } })); acts.appendChild(btn('رفض', 'ghost', async function () { if (await run(function () { return call('staff.approval.decide', { id: a.id, decision: 'reject' }); })) A.render(); })); }
      }
      return [APPROVAL_TYPE[a.type] || a.type, A.money(a.amount), a.requestedByName || '—', acts];
    })) : empty('لا توجد عمليات بانتظار الاعتماد.')]));
    if (can('refunds.request')) {
      var f = el('form', { class: 'adm-form', novalidate: 'novalidate' }, [field('رقم الدفعة', el('input', { name: 'paymentId', required: 'required', dir: 'ltr' })), field('المبلغ (ج.م)', el('input', { name: 'amount', type: 'number', step: '0.01', min: '0.01', required: 'required' })), field('السبب', el('input', { name: 'reason', required: 'required', maxlength: '300' })), el('button', { type: 'submit', class: 'primary', text: 'طلب استرداد' })]);
      f.onsubmit = async function (e) { e.preventDefault(); var d = new FormData(f), p = { paymentId: String(d.get('paymentId')).trim(), amount: Number(d.get('amount')), reason: String(d.get('reason')).trim() };
        if (!p.paymentId || !(p.amount > 0) || p.reason.length < 3) { msg('أكمل البيانات.', true); return; } if (await run(function () { return call('staff.refund.request', p); })) { msg('تم إرسال طلب الاسترداد للاعتماد.'); A.render(); } };
      root.appendChild(card('طلب استرداد (يحتاج اعتماد شخص آخر)', [f]));
    }
    if (can('refunds.read')) { var rf = await run(function () { return call('staff.refund.list', { limit: 50 }); }); if (rf) root.appendChild(card('المستردات', [rf.items.length ? table(['الدفعة', 'المبلغ', 'السبب', 'الحالة'], rf.items.map(function (x) { return [String(x.paymentId).slice(0, 12), A.money(x.amount), x.reason, badge(st(x.status), x.status)]; })) : empty('لا توجد مستردات.')])); }
    if (can('payments.proofs.read')) { var pr = await run(function () { return call('staff.proof.list', { limit: 50 }); }); if (pr) root.appendChild(card('إثباتات الدفع (بيانات حساسة، كل اطّلاع مُسجَّل)', [pr.items.length ? table(['الدفعة', 'الحالة', ''], pr.items.map(function (x) { return [String(x.paymentId).slice(0, 12), badge(st(x.status), x.status), x.storageKey ? el('a', { href: x.storageKey, target: '_blank', rel: 'noopener noreferrer', text: 'فتح الإثبات' }) : '—']; })) : empty('لا توجد إثباتات.')])); }
    if (can('finance.records.read')) { var inv = await run(function () { return call('staff.finance.invoices', { limit: 50 }); }); if (inv) root.appendChild(card('الفواتير', [inv.items.length ? table(['الرقم', 'المبلغ', 'التاريخ', 'الحالة'], inv.items.map(function (x) { return [x.number, A.money(x.amount), when(x.issuedAt), st(x.status)]; })) : empty('لا توجد فواتير.')])); }
  });

  // ================= customer / property requests desk (separate from staff requests and support tickets) =================
  var HSTAT = { new: 'جديد', assigned: 'مُسند', in_progress: 'جارٍ العمل', waiting_customer: 'بانتظار العميل', resolved: 'تم الحل', closed: 'مغلق' };
  var CRTYPE = { inquiry: 'استفسار', visit: 'طلب معاينة', offer: 'عرض سعر' }, CUSTSTAT = { open: 'مفتوح', accepted: 'مقبول من المالك', declined: 'مرفوض من المالك' };
  reg('custreq', 'طلبات العملاء والعقارات', ['custreq.read', 'custreq.handle', 'custreq.assign', 'custreq.manage'], async function (root) {
    var holder = el('div');
    async function history(r) {
      var h = await run(function () { return call('staff.custreq.history', { id: r.id }); }); if (!h) return; holder.textContent = '';
      holder.appendChild(card('سجل الطلب: ' + (h.request.propertyTitle || r.id), [h.items.length ? table(['الوقت', 'الحدث', 'من', 'إلى', 'بواسطة', 'ملاحظة'], h.items.map(function (x) {
        var kind = x.kind === 'assigned' ? 'إسناد' : x.kind === 'reassigned' ? 'إعادة إسناد' : 'تغيير حالة', conv = function (v, id) { return x.kind === 'status' ? (HSTAT[v] || v || '—') : ((id ? id + ' · ' : '') + (v || '—')); };
        return [when(x.createdAt), kind, conv(x.from, x.fromEmployeeId), conv(x.to, x.toEmployeeId), (x.byEmployeeId ? x.byEmployeeId + ' · ' : '') + x.by, x.note || '—'];
      })) : empty('لا توجد أحداث بعد.')]));
    }
    function statusButtons(r, manage) {
      var acts = el('div', { class: 'row' }), opts = [['in_progress', 'بدء'], ['waiting_customer', 'بانتظار العميل'], ['resolved', 'تم الحل']];
      if (manage) opts.push(['closed', 'إغلاق']);
      opts.forEach(function (o) { if (o[0] !== r.handlingStatus && (r.assignedTo || o[0] === 'closed')) acts.appendChild(btn(o[1], 'ghost', async function () { if (await run(function () { return call('staff.custreq.setStatus', { id: r.id, status: o[0] }); })) { msg('تم تحديث الحالة.'); A.render(); } })); });
      return acts;
    }
    if (can('custreq.handle')) {
      var mine = await run(function () { return call('staff.custreq.mine'); }); if (!mine) return;
      root.appendChild(card('طلباتي المسندة', [mine.items.length ? table(['العقار', 'النوع', 'الرسالة', 'صاحب الطلب', 'الحالة', ''], mine.items.map(function (r) {
        var acts = statusButtons(r, can('custreq.manage')); acts.appendChild(btn('السجل', 'ghost', function () { return history(r); }));
        return [r.propertyTitle || '—', CRTYPE[r.type] || r.type, r.message, r.requesterName + ' · ' + r.requesterPhone, badge(HSTAT[r.handlingStatus] || r.handlingStatus, r.handlingStatus), acts];
      })) : empty('لا توجد طلبات مسندة إليك.')]));
    }
    if (can('custreq.read')) {
      var assignees = can('custreq.assign') ? await run(function () { return call('staff.custreq.assignees'); }) : { items: [] }; if (!assignees) return;
      var hs = select('hs', [['', 'كل الحالات']].concat(Object.keys(HSTAT).map(function (k) { return [k, HSTAT[k]]; }))), ty = select('ty', [['', 'كل الأنواع'], ['inquiry', 'استفسار'], ['visit', 'معاينة'], ['offer', 'عرض']]);
      var un = el('input', { type: 'checkbox' }), tbl = el('div');
      async function draw() {
        var p = { limit: 100 }; if (hs.value) p.handlingStatus = hs.value; if (ty.value) p.type = ty.value; if (un.checked) p.unassigned = true;
        var r = await run(function () { return call('staff.custreq.list', p); }); if (!r) return; tbl.textContent = '';
        tbl.appendChild(r.items.length ? table(['العقار', 'النوع', 'الرسالة', 'صاحب الطلب', 'رد المالك', 'الحالة', 'المسؤول', ''], r.items.map(function (x) {
          var acts = el('div', { class: 'row' });
          if (can('custreq.assign') && x.handlingStatus !== 'closed') {
            var as = select('as', [['', 'إسناد إلى…']].concat(assignees.items.filter(function (e) { return e.userId !== x.assignedTo; }).map(function (e) { return [e.userId, e.employeeId + ' · ' + e.name + ' (' + e.openRequests + ')']; })));
            acts.appendChild(as); acts.appendChild(btn(x.assignedTo ? 'إعادة إسناد' : 'إسناد', 'primary', async function () { if (!as.value) return; if (await run(function () { return call('staff.custreq.assign', { id: x.id, assigneeId: as.value }); })) { msg('تم الإسناد.'); A.render(); } }));
          }
          if (can('custreq.manage')) { var sb = statusButtons(x, true); Array.prototype.slice.call(sb.children).forEach(function (c) { acts.appendChild(c); }); }
          acts.appendChild(btn('السجل', 'ghost', function () { return history(x); }));
          return [x.propertyTitle || '—', CRTYPE[x.type] || x.type, x.message, x.requesterName + ' · ' + x.requesterPhone, CUSTSTAT[x.status] || x.status, badge(HSTAT[x.handlingStatus] || x.handlingStatus, x.handlingStatus), x.assignedName ? (x.assignedEmployeeId + ' · ' + x.assignedName) : '—', acts];
        })) : empty('لا توجد طلبات.'));
      }
      var lab = el('label', { class: 'chk' }, [un, el('span', { text: ' غير المسندة فقط' })]);
      root.appendChild(card('كل طلبات العملاء والعقارات (بيانات حساسة، كل اطّلاع مُسجَّل)', [row([hs, ty, lab, btn('تطبيق', 'primary', draw)]), el('p', { class: 'muted', text: 'هذه الطلبات منفصلة عن طلبات الموظفين الداخلية وعن تذاكر الدعم. حالة «رد المالك» لا يغيّرها الموظفون.' }), tbl])); await draw();
    }
    root.appendChild(holder);
  });

  reg('performance', 'مؤشرات الأداء', null, async function (root) {
    var mine = await run(function () { return call('staff.performance.get'); }); if (!mine) return;
    function num(v, suffix) { return v == null ? '—' : v + (suffix || ''); }
    function metricsRows(m) { return [['مهام مسندة', m.tasksAssigned], ['مكتملة', m.tasksCompleted], ['مفتوحة', m.tasksOpen], ['متأخرة', m.tasksOverdue], ['نسبة الإنجاز', num(m.completionRate, '%')], ['الالتزام بالموعد', num(m.onTimeRate, '%')], ['متوسط زمن الإنجاز (ساعة)', num(m.avgCompletionHours)], ['تذاكر مُسندة', m.ticketsAssigned], ['تذاكر تم الرد عليها', m.ticketsAnswered], ['متوسط أول رد (دقيقة)', num(m.avgFirstResponseMinutes)]]; }
    root.appendChild(card('أدائي', [table(['المؤشر', 'القيمة'], metricsRows(mine.metrics))]));
    if (can('performance.read.all')) {
      var team = await run(function () { return call('staff.performance.team'); }); if (!team) return;
      root.appendChild(card('أداء الفريق', [team.items.length ? table(['الموظف', 'القسم', 'مهام مكتملة/مسندة', 'الالتزام بالموعد', 'متأخرة', 'تذاكر تم الرد عليها', 'متوسط أول رد (د)'], team.items.map(function (x) {
        return [x.employeeId + ' · ' + x.name, x.departmentName || '—', x.metrics.tasksCompleted + '/' + x.metrics.tasksAssigned, num(x.metrics.onTimeRate, '%'), String(x.metrics.tasksOverdue), String(x.metrics.ticketsAnswered), num(x.metrics.avgFirstResponseMinutes)];
      })) : empty('لا يوجد موظفون.'), el('p', { class: 'muted', text: 'المؤشرات محسوبة من المهام المكتملة وأزمنة الرد على التذاكر فقط.' })]));
    }
  });
  A.VIEWS.mine = A.VIEWS.tasks;   // fallback landing for an account with no visible sections
})();

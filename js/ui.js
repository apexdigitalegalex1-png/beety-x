/* Shared UI: theme, language, header, safe DOM helpers. Data is always inserted with textContent. */
(function () {
  'use strict';
  var I18N = {
    ar: { brand: 'بيتي إكس', home: 'الرئيسية', pricing: 'الباقات', login: 'دخول', account: 'حسابي', add: 'أضف عقار', logout: 'خروج', admin: 'الإدارة',
      search: 'بحث', sale: 'للبيع', rent: 'للإيجار', all: 'الكل', noResults: 'لا توجد نتائج', price: 'السعر', beds: 'غرف', egp: 'جنيه', next: 'التالي', prev: 'السابق', loading: 'جاري التحميل...',
      details: 'التفاصيل', send: 'إرسال', fav: 'المفضلة', contact: 'تواصل مع المالك',
      s_new: 'الأحدث', s_asc: 'الأقل سعرًا', s_desc: 'الأعلى سعرًا', browse: 'تصفح', allGov: 'كل المحافظات', anyType: 'كل الأنواع', searchBtn: 'ابحث الآن', ph_q: 'ابحث بالمنطقة أو العنوان...', ph_min: 'أقل سعر', ph_max: 'أعلى سعر',
      h_badge: 'منصة العقارات المصرية', h_title: 'اعثر على بيتك القادم بثقة', h_sub: 'عقارات للبيع والإيجار في كل محافظات مصر، بإعلانات تُراجَع قبل النشر وبياناتك محمية.',
      s_types: 'تصفح حسب نوع العقار', s_gov: 'تصفح حسب المحافظة', s_latest: 'أحدث العقارات', s_latest_sub: 'إعلانات تمت مراجعتها واعتمادها',
      s_why: 'لماذا BEETY X؟', why1t: 'إعلانات مراجَعة', why1d: 'كل إعلان يمر على فريق المراجعة قبل ظهوره للجمهور.', why2t: 'خصوصية حقيقية', why2d: 'رقم هاتفك وموقع العقار الدقيق لا يظهران لأي زائر.', why3t: 'حساب واحد', why3d: 'بِع واشترِ وأجّر من نفس الحساب بدون تعقيد.', why4t: 'تواصل منظّم', why4d: 'طلبات استفسار برقم مرجعي ومتابعة لحالة كل طلب.',
      cta_t: 'عندك عقار للبيع أو الإيجار؟', cta_d: 'أضف إعلانك في دقائق وسيصل لآلاف الباحثين عن عقار.', cta_b: 'أضف عقارك الآن', empty: 'لا توجد عقارات منشورة بعد. كن أول من يضيف عقارًا!', photoSoon: 'الصور قريبًا',
      f_about: 'منصة عقارية مصرية تجمع البائع والمشتري والمستأجر.', f_links: 'روابط', f_rights: 'جميع الحقوق محفوظة', m_home: 'الرئيسية', m_browse: 'تصفح', m_add: 'أضف', m_me: 'حسابي', loginShort: 'دخول',
      t_apartment: 'شقق', t_villa: 'فيلات', t_land: 'أراضٍ', t_shop: 'محلات', t_office: 'مكاتب', t_chalet: 'شاليهات', t_other: 'أخرى' },
    en: { brand: 'BEETY X', home: 'Home', pricing: 'Plans', login: 'Login', account: 'Account', add: 'Add property', logout: 'Logout', admin: 'Admin',
      search: 'Search', sale: 'For sale', rent: 'For rent', all: 'All', noResults: 'No results', price: 'Price', beds: 'Beds', egp: 'EGP', next: 'Next', prev: 'Previous', loading: 'Loading...',
      details: 'Details', send: 'Send', fav: 'Favorites', contact: 'Contact owner',
      s_new: 'Newest', s_asc: 'Lowest price', s_desc: 'Highest price', browse: 'Browse', allGov: 'All governorates', anyType: 'All types', searchBtn: 'Search now', ph_q: 'Search by area or address...', ph_min: 'Min price', ph_max: 'Max price',
      h_badge: 'Egyptian real estate platform', h_title: 'Find your next home with confidence', h_sub: 'Properties for sale and rent across Egypt, with listings reviewed before publishing and your data protected.',
      s_types: 'Browse by property type', s_gov: 'Browse by governorate', s_latest: 'Latest properties', s_latest_sub: 'Reviewed and approved listings',
      s_why: 'Why BEETY X?', why1t: 'Reviewed listings', why1d: 'Every listing is checked by our team before the public sees it.', why2t: 'Real privacy', why2d: 'Your phone number and the exact property location are never shown to visitors.', why3t: 'One account', why3d: 'Buy, sell and rent from the same account.', why4t: 'Organised contact', why4d: 'Inquiries get a reference number and a trackable status.',
      cta_t: 'Have a property to sell or rent?', cta_d: 'Add your listing in minutes and reach thousands of property seekers.', cta_b: 'Add your property', empty: 'No published properties yet. Be the first to add one!', photoSoon: 'Photos coming soon',
      f_about: 'An Egyptian real estate platform connecting sellers, buyers and tenants.', f_links: 'Links', f_rights: 'All rights reserved', m_home: 'Home', m_browse: 'Browse', m_add: 'Add', m_me: 'Account', loginShort: 'Login',
      t_apartment: 'Apartments', t_villa: 'Villas', t_land: 'Land', t_shop: 'Shops', t_office: 'Offices', t_chalet: 'Chalets', t_other: 'Other' }
  };
  var lang = localStorage.getItem('bx_lang') || 'ar';
  function govName(id) { var g = (window.BX_DATA ? window.BX_DATA.governorates : []).filter(function (x) { return x.id === id; })[0]; return g ? (lang === 'ar' ? g.ar : g.en) : id; }
  function t(k) { return (I18N[lang] || I18N.ar)[k] || k; }
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    document.querySelectorAll('[data-gov]').forEach(function (el) { el.textContent = govName(el.getAttribute('data-gov')); });
  }
  function setLang(l) { lang = l; localStorage.setItem('bx_lang', l); applyLang(); }
  function applyTheme() { document.documentElement.setAttribute('data-theme', localStorage.getItem('bx_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')); }
  function toggleTheme() { var n = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; localStorage.setItem('bx_theme', n); applyTheme(); }

  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (children || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function toast(msg, bad) { var d = el('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status', text: msg }); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4000); }
  function errText(e) {
    if (e.code === 'VALIDATION_FAILED' && e.details) return e.details.map(function (d) { return d.field + ': ' + d.code; }).join(', ');
    return e.message || 'Error';
  }
  async function guard(fn) { try { return await fn(); } catch (e) { toast(errText(e), true); return null; } }
  function debounce(fn, ms) { var h; return function () { var a = arguments, s = this; clearTimeout(h); h = setTimeout(function () { fn.apply(s, a); }, ms); }; }

  var NS = 'http://www.w3.org/2000/svg';
  var ICONS = { home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', search: 'M11 4a7 7 0 1 0 4.4 12.4l4.3 4.3 1.4-1.4-4.3-4.3A7 7 0 0 0 11 4z', plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z', bed: 'M3 18V7h2v6h14v-2a3 3 0 0 0-3-3h-6v5H5V7M3 18h18v-3H3z', pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z', shield: 'M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z', lock: 'M6 10V8a6 6 0 1 1 12 0v2h1v12H5V10zm2 0h8V8a4 4 0 1 0-8 0z', chat: 'M4 4h16v12H8l-4 4z', key: 'M14 3a6 6 0 0 0-5.7 7.9L2 17v5h5v-3h3v-3l2.1-2.1A6 6 0 1 0 14 3zm2 4a1.5 1.5 0 1 1 0 .01z' };
  function icon(name, size) {
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size || 20); svg.setAttribute('height', size || 20); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'ic');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[name] || ''); p.setAttribute('fill', 'currentColor'); svg.appendChild(p); return svg;
  }
  function logoImg(cls, size) { return el('img', { src: 'img/logo.png', alt: 'BEETY X', class: cls || 'logo', width: String(size || 40), height: String(size || 40), decoding: 'async' }); }

  function header() {
    var h = document.getElementById('site-header'); if (!h) return;
    h.textContent = ''; h.classList.add('site-header');
    var nav = el('nav', { class: 'nav' }, [
      el('a', { href: 'index.html', class: 'brand', 'aria-label': 'BEETY X' }, [logoImg('logo', 40), el('span', { 'data-i18n': 'brand' })]),
      el('div', { class: 'nav-links' }, [el('a', { href: 'index.html', 'data-i18n': 'home' }), el('a', { href: 'index.html#results', 'data-i18n': 'browse' }), el('a', { href: 'pricing.html', 'data-i18n': 'pricing' })])
    ]);
    var right = el('div', { class: 'nav-end' });
    if (BX.Auth.isLoggedIn()) { right.appendChild(el('a', { href: 'add-property.html', class: 'btn-s', 'data-i18n': 'add' })); right.appendChild(el('a', { href: 'account.html', class: 'btn-g', 'data-i18n': 'account' })); }
    else right.appendChild(el('a', { href: 'login.html', class: 'btn-s', 'data-i18n': 'login' }));
    var th = el('button', { type: 'button', 'aria-label': 'theme', class: 'icon-btn', text: '◐' }); th.onclick = toggleTheme;
    var lg = el('button', { type: 'button', 'aria-label': 'language', class: 'icon-btn', text: 'ع/EN' }); lg.onclick = function () { setLang(lang === 'ar' ? 'en' : 'ar'); };
    right.appendChild(th); right.appendChild(lg); nav.appendChild(right);
    h.appendChild(nav);
    window.addEventListener('scroll', function () { h.classList.toggle('scrolled', window.scrollY > 8); }, { passive: true });
    bottomNav(); footer(); applyLang();
  }

  function bottomNav() {
    if (document.getElementById('bnav')) return;
    var logged = BX.Auth.isLoggedIn();
    var items = [['index.html', 'home', 'm_home'], ['index.html#results', 'search', 'm_browse'], ['add-property.html', 'plus', 'm_add'], [logged ? 'account.html' : 'login.html', 'user', logged ? 'm_me' : 'loginShort']];
    var nav = el('nav', { id: 'bnav', class: 'bnav', 'aria-label': 'main' });
    var here = location.pathname.split('/').pop() || 'index.html';
    items.forEach(function (i) { var a = el('a', { href: i[0], class: i[0].split('#')[0] === here && i[0].indexOf('#') === -1 ? 'on' : '' }); a.appendChild(icon(i[1], 22)); a.appendChild(el('span', { 'data-i18n': i[2] })); nav.appendChild(a); });
    document.body.appendChild(nav);
  }
  function footer() {
    if (document.getElementById('site-footer') || document.body.classList.contains('admin-page')) return;
    var f = el('footer', { id: 'site-footer', class: 'site-footer' }, [
      el('div', { class: 'foot-in' }, [
        el('div', {}, [el('a', { href: 'index.html', class: 'brand' }, [logoImg('logo', 36), el('span', { 'data-i18n': 'brand' })]), el('p', { class: 'muted', 'data-i18n': 'f_about' })]),
        el('div', {}, [el('h4', { 'data-i18n': 'f_links' }), el('a', { href: 'index.html', 'data-i18n': 'home' }), el('a', { href: 'pricing.html', 'data-i18n': 'pricing' }), el('a', { href: 'add-property.html', 'data-i18n': 'add' })])
      ]),
      el('p', { class: 'copy' }, [el('span', { text: '© ' + new Date().getFullYear() + ' BEETY X · ' }), el('span', { 'data-i18n': 'f_rights' })])
    ]);
    document.body.appendChild(f);
  }

  function propertyCard(p) {
    var thumb = el('div', { class: 'thumb t-' + p.propertyType }, [icon(p.propertyType === 'land' ? 'pin' : 'home', 34), el('small', { 'data-i18n': 'photoSoon' })]);
    var tag = el('span', { class: 'tag ' + (p.listingType === 'rent' ? 'rent' : 'sale'), 'data-i18n': p.listingType === 'rent' ? 'rent' : 'sale' });
    thumb.appendChild(tag);
    if (p.verificationStatus === 'verified') thumb.appendChild(el('span', { class: 'verified', title: 'Verified', text: '✔' }));
    var meta = el('p', { class: 'meta' }, [el('span', { 'data-i18n': 't_' + p.propertyType }), el('span', { text: ' · ' }), el('span', { 'data-gov': p.governorateId, text: p.governorateId || '' })]);
    var facts = el('p', { class: 'facts' });
    if (p.bedrooms) facts.appendChild(el('span', { text: p.bedrooms + ' ' + t('beds') }));
    if (p.sizeM2) facts.appendChild(el('span', { text: p.sizeM2 + ' م²' }));
    return el('a', { class: 'card pcard reveal', href: 'property.html?id=' + encodeURIComponent(p.id) }, [
      thumb, el('div', { class: 'pbody' }, [el('p', { class: 'price', text: Number(p.price).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US') + ' ' + t('egp') }), el('h3', { text: p.title }), meta, facts])
    ]);
  }

  // scroll reveal (IntersectionObserver); content stays visible without JS or when motion is reduced
  var io = null;
  function reveal(scope) {
    var nodes = (scope || document).querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { nodes.forEach(function (n) { n.classList.add('in'); }); return; }
    if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    nodes.forEach(function (n, i) { n.style.transitionDelay = Math.min(i % 6, 5) * 60 + 'ms'; io.observe(n); });
  }

  // loading screen with the logo, once per browser session
  function loader() {
    var seen = false; try { seen = sessionStorage.getItem('bx_intro') === '1'; } catch (e) {}
    if (seen || !document.body) return;
    var box = el('div', { id: 'bx-loader', class: 'loader', 'aria-hidden': 'true' }, [logoImg('loader-logo', 120), el('div', { class: 'loader-bar' }, [el('i')])]);
    document.body.appendChild(box);
    var born = Date.now(), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, min = reduce ? 0 : 900;
    function done() { setTimeout(function () { box.classList.add('done'); try { sessionStorage.setItem('bx_intro', '1'); } catch (e) {} setTimeout(function () { box.remove(); }, 500); }, Math.max(0, min - (Date.now() - born))); }
    if (document.readyState === 'complete') done(); else window.addEventListener('load', done);
    setTimeout(done, 4000);
  }

  applyTheme();
  window.UI = { icon: icon, reveal: reveal, govName: govName, lang: function () { return lang; }, t: t, el: el, toast: toast, guard: guard, header: header, debounce: debounce, propertyCard: propertyCard, applyLang: applyLang, errText: errText };
  document.documentElement.classList.add('js');
  document.addEventListener('DOMContentLoaded', function () { loader(); header(); reveal(); });
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

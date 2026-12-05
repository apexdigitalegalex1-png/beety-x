/* Shared UI: theme, language, header, safe DOM helpers. Data is always inserted with textContent. */
(function () {
  'use strict';
  var I18N = {
    ar: { brand: 'بيتي إكس', home: 'الرئيسية', pricing: 'الباقات', login: 'دخول', account: 'حسابي', add: 'أضف عقار', logout: 'خروج', admin: 'الإدارة',
      search: 'بحث', sale: 'للبيع', rent: 'للإيجار', all: 'الكل', noResults: 'لا توجد نتائج', price: 'السعر', beds: 'غرف', egp: 'جنيه', next: 'التالي', prev: 'السابق', loading: 'جاري التحميل...',
      details: 'التفاصيل', send: 'إرسال', fav: 'المفضلة', contact: 'تواصل مع المالك' },
    en: { brand: 'BEETY X', home: 'Home', pricing: 'Plans', login: 'Login', account: 'Account', add: 'Add property', logout: 'Logout', admin: 'Admin',
      search: 'Search', sale: 'For sale', rent: 'For rent', all: 'All', noResults: 'No results', price: 'Price', beds: 'Beds', egp: 'EGP', next: 'Next', prev: 'Previous', loading: 'Loading...',
      details: 'Details', send: 'Send', fav: 'Favorites', contact: 'Contact owner' }
  };
  var lang = localStorage.getItem('bx_lang') || 'ar';
  function t(k) { return (I18N[lang] || I18N.ar)[k] || k; }
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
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

  function header() {
    var h = document.getElementById('site-header'); if (!h) return;
    h.textContent = '';
    var nav = el('nav', { class: 'nav' }, [
      el('a', { href: 'index.html', class: 'brand', 'data-i18n': 'brand' }), el('a', { href: 'index.html', 'data-i18n': 'home' }), el('a', { href: 'pricing.html', 'data-i18n': 'pricing' })
    ]);
    if (BX.Auth.isLoggedIn()) { nav.appendChild(el('a', { href: 'add-property.html', 'data-i18n': 'add' })); nav.appendChild(el('a', { href: 'account.html', 'data-i18n': 'account' })); }
    else nav.appendChild(el('a', { href: 'login.html', 'data-i18n': 'login' }));
    var th = el('button', { type: 'button', 'aria-label': 'theme', text: '◐' }); th.onclick = toggleTheme;
    var lg = el('button', { type: 'button', 'aria-label': 'language', text: 'ع/EN' }); lg.onclick = function () { setLang(lang === 'ar' ? 'en' : 'ar'); };
    nav.appendChild(th); nav.appendChild(lg);
    h.appendChild(nav); applyLang();
  }

  function propertyCard(p) {
    var a = el('a', { class: 'card', href: 'property.html?id=' + encodeURIComponent(p.id) }, [
      el('h3', { text: p.title }), el('p', { class: 'price', text: Number(p.price).toLocaleString() + ' ' + t('egp') }),
      el('p', { class: 'meta', text: (p.listingType === 'rent' ? t('rent') : t('sale')) + ' · ' + p.propertyType + (p.bedrooms ? ' · ' + p.bedrooms + ' ' + t('beds') : '') + (p.verificationStatus === 'verified' ? ' · ✔' : '') })
    ]);
    return a;
  }
  applyTheme();
  window.UI = { t: t, el: el, toast: toast, guard: guard, header: header, debounce: debounce, propertyCard: propertyCard, applyLang: applyLang, errText: errText };
  document.addEventListener('DOMContentLoaded', header);
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

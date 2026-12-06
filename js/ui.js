/* Shared UI: theme, language, header, safe DOM helpers. Data is always inserted with textContent. */
(function () {
  'use strict';
  var I18N = window.BX_I18N || { ar: {}, en: {} };
  var lang = 'ar'; try { lang = localStorage.getItem('bx_lang') === 'en' ? 'en' : 'ar'; } catch (e) {}
  function locale() { return lang === 'ar' ? 'ar-EG' : 'en-US'; }
  function govName(id, force) { var l = force || lang; var g = (window.BX_DATA ? window.BX_DATA.governorates : []).filter(function (x) { return x.id === id; })[0]; return g ? (l === 'ar' ? g.ar : g.en) : (id || ''); }
  function has(k) { return Object.prototype.hasOwnProperty.call(I18N[lang] || {}, k); }
  function t(k) { var d = I18N[lang] || I18N.ar; return d[k] != null ? d[k] : (I18N.ar[k] != null ? I18N.ar[k] : k); }
  /* t() with {placeholders}: fmt('pr_meta', { d: 30, l: 5 }) */
  function fmt(k, vars) { return t(k).replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] != null ? vars[n] : m; }); }
  /* translated label for a backend value (status, role, type...); unknown values are shown as-is */
  function label(prefix, v) { var k = prefix + '_' + v; return has(k) ? t(k) : (v == null ? '' : String(v)); }
  function num(n) { return Number(n).toLocaleString(locale()); }
  function dateTime(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }); }
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    [['ph', 'placeholder'], ['aria', 'aria-label'], ['alt', 'alt'], ['title', 'title'], ['content', 'content']].forEach(function (p) {
      document.querySelectorAll('[data-i18n-' + p[0] + ']').forEach(function (el) { el.setAttribute(p[1], t(el.getAttribute('data-i18n-' + p[0]))); });
    });
    document.querySelectorAll('[data-gov]').forEach(function (el) { el.textContent = govName(el.getAttribute('data-gov')); });
  }
  /* pages that build text from data in JS listen for this and re-render */
  function setLang(l) { lang = l === 'en' ? 'en' : 'ar'; try { localStorage.setItem('bx_lang', lang); } catch (e) {} applyLang(); document.dispatchEvent(new CustomEvent('bx:lang', { detail: lang })); }
  function applyTheme() { document.documentElement.setAttribute('data-theme', localStorage.getItem('bx_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')); }
  function toggleTheme() { var n = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; localStorage.setItem('bx_theme', n); applyTheme(); }

  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (children || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function toast(msg, bad) { var d = el('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status', text: msg }); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4000); }
  /* Always returns text in the current language. Server messages are English, so in Arabic they are never shown: the error code is mapped instead. */
  function errText(e) {
    e = e || {};
    if (e.code === 'VALIDATION_FAILED' && Array.isArray(e.details) && e.details.length) {
      var names = []; e.details.forEach(function (d) { var n = has('f_' + d.field) ? t('f_' + d.field) : d.field; if (names.indexOf(n) < 0) names.push(n); });
      return t('e_VALIDATION_FAILED') + ': ' + names.join(t('sep'));
    }
    if (has('e_' + e.code)) return t('e_' + e.code);
    if (e.name === 'TypeError' || /fetch|network/i.test(e.message || '')) return t('e_NETWORK');
    return lang === 'en' && e.message ? e.message : t('e_UNKNOWN');
  }
  async function guard(fn) { try { return await fn(); } catch (e) { toast(errText(e), true); return null; } }
  function debounce(fn, ms) { var h; return function () { var a = arguments, s = this; clearTimeout(h); h = setTimeout(function () { fn.apply(s, a); }, ms); }; }

  var NS = 'http://www.w3.org/2000/svg';
  var ICONS = { home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', search: 'M11 4a7 7 0 1 0 4.4 12.4l4.3 4.3 1.4-1.4-4.3-4.3A7 7 0 0 0 11 4z', plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z', user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z', bed: 'M3 18V7h2v6h14v-2a3 3 0 0 0-3-3h-6v5H5V7M3 18h18v-3H3z', pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z', shield: 'M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z', lock: 'M6 10V8a6 6 0 1 1 12 0v2h1v12H5V10zm2 0h8V8a4 4 0 1 0-8 0z', chat: 'M4 4h16v12H8l-4 4z', key: 'M14 3a6 6 0 0 0-5.7 7.9L2 17v5h5v-3h3v-3l2.1-2.1A6 6 0 1 0 14 3zm2 4a1.5 1.5 0 1 1 0 .01z' };
  function icon(name, size) {
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size || 20); svg.setAttribute('height', size || 20); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'ic');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[name] || ''); p.setAttribute('fill', 'currentColor'); svg.appendChild(p); return svg;
  }
  function logoImg(cls, size) { return el('img', { src: 'img/logo.png', alt: t('brand'), 'data-i18n-alt': 'brand', class: cls || 'logo', width: String(size || 40), height: String(size || 40), decoding: 'async' }); }

  function header() {
    var h = document.getElementById('site-header'); if (!h) return;
    h.textContent = ''; h.classList.add('site-header');
    var nav = el('nav', { class: 'nav' }, [
      el('a', { href: 'index.html', class: 'brand', 'data-i18n-aria': 'brand' }, [logoImg('logo', 40), el('span', { 'data-i18n': 'brand' })]),
      el('div', { class: 'nav-links' }, [el('a', { href: 'index.html', 'data-i18n': 'home' }), el('a', { href: 'index.html#results', 'data-i18n': 'browse' }), el('a', { href: 'pricing.html', 'data-i18n': 'pricing' })])
    ]);
    var right = el('div', { class: 'nav-end' });
    if (BX.Auth.isLoggedIn()) { right.appendChild(el('a', { href: 'add-property.html', class: 'btn-s', 'data-i18n': 'add' })); right.appendChild(el('a', { href: 'account.html', class: 'btn-g', 'data-i18n': 'account' })); }
    else right.appendChild(el('a', { href: 'login.html', class: 'btn-s', 'data-i18n': 'login' }));
    var th = el('button', { type: 'button', 'data-i18n-aria': 'theme_aria', class: 'icon-btn', text: '◐' }); th.onclick = toggleTheme;
    var lg = el('button', { type: 'button', 'data-i18n-aria': 'lang_aria', class: 'icon-btn', text: 'ع/EN' }); lg.onclick = function () { setLang(lang === 'ar' ? 'en' : 'ar'); };
    right.appendChild(th); right.appendChild(lg); nav.appendChild(right);
    h.appendChild(nav);
    window.addEventListener('scroll', function () { h.classList.toggle('scrolled', window.scrollY > 8); }, { passive: true });
    bottomNav(); footer(); applyLang();
  }

  function bottomNav() {
    if (document.getElementById('bnav')) return;
    var logged = BX.Auth.isLoggedIn();
    var items = [['index.html', 'home', 'm_home'], ['index.html#results', 'search', 'm_browse'], ['add-property.html', 'plus', 'm_add'], [logged ? 'account.html' : 'login.html', 'user', logged ? 'm_me' : 'loginShort']];
    var nav = el('nav', { id: 'bnav', class: 'bnav', 'data-i18n-aria': 'nav_aria' });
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
      el('p', { class: 'copy' }, [el('span', { text: '© ' + new Date().getFullYear() + ' ' }), el('span', { 'data-i18n': 'brand' }), el('span', { text: ' · ' }), el('span', { 'data-i18n': 'f_rights' })])
    ]);
    document.body.appendChild(f);
  }

  function propertyCard(p) {
    var thumb = el('div', { class: 'thumb t-' + p.propertyType });
    if (p.cover) {
      var im = el('img', { class: 'thumb-img', src: p.cover, alt: p.title, loading: 'lazy', decoding: 'async' });
      im.onerror = function () { im.remove(); thumb.classList.remove('has-img'); };
      thumb.classList.add('has-img'); thumb.appendChild(im);
      if (p.imageCount > 1) thumb.appendChild(el('span', { class: 'img-count', text: num(p.imageCount) + ' ▣' }));
    }
    thumb.appendChild(icon(p.propertyType === 'land' ? 'pin' : 'home', 34)); thumb.appendChild(el('small', { 'data-i18n': 'photoSoon' }));
    var tag = el('span', { class: 'tag ' + (p.listingType === 'rent' ? 'rent' : 'sale'), 'data-i18n': p.listingType === 'rent' ? 'rent' : 'sale' });
    thumb.appendChild(tag);
    if (p.verificationStatus === 'verified') thumb.appendChild(el('span', { class: 'verified', 'data-i18n-title': 'verified', title: t('verified'), text: '✔' }));
    var meta = el('p', { class: 'meta' }, [el('span', { 'data-i18n': 't_' + p.propertyType }), el('span', { text: ' · ' }), el('span', { 'data-gov': p.governorateId, text: p.governorateId || '' })]);
    var facts = el('p', { class: 'facts' });
    if (p.bedrooms) facts.appendChild(el('span', { text: num(p.bedrooms) + ' ' + t('beds') }));
    if (p.sizeM2) facts.appendChild(el('span', { text: num(p.sizeM2) + ' ' + t('m2') }));
    return el('a', { class: 'card pcard reveal', href: 'property.html?id=' + encodeURIComponent(p.id) }, [
      thumb, el('div', { class: 'pbody' }, [el('p', { class: 'price', text: num(p.price) + ' ' + t('egp') }), el('h3', { text: p.title }), meta, facts])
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
  window.UI = { icon: icon, reveal: reveal, govName: govName, lang: function () { return lang; }, t: t, fmt: fmt, label: label, num: num, dateTime: dateTime, has: has, el: el, toast: toast, guard: guard, header: header, debounce: debounce, propertyCard: propertyCard, applyLang: applyLang, errText: errText };
  document.documentElement.classList.add('js');
  document.addEventListener('DOMContentLoaded', function () { loader(); header(); reveal(); });
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

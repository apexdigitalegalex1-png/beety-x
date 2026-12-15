/* API service layer. The UI never talks to Sheets/Drive, only to this. */
(function (root) {
  'use strict';
  var TOKEN_KEY = 'bx_session'; // sessionStorage: cleared when the tab closes; holds only an opaque revocable token

  function cfg() { return (root.BEETY_CONFIG || {}); }
  function getToken() { try { return root.sessionStorage.getItem(TOKEN_KEY) || undefined; } catch (e) { return undefined; } }
  function setToken(t) { try { t ? root.sessionStorage.setItem(TOKEN_KEY, t) : root.sessionStorage.removeItem(TOKEN_KEY); } catch (e) {} }

  async function call(action, payload) {
    var url = cfg().API_URL;
    if (!url || url.indexOf('REPLACE_WITH') !== -1) throw makeErr('CONFIG', 'API_URL is not configured (js/config.js)');
    var body = { action: action, payload: payload || {} };
    var t = getToken(); if (t) body.token = t;
    var res = await root.fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
    var json;
    try { json = await res.json(); } catch (e) { throw makeErr('BAD_RESPONSE', 'Server returned an invalid response'); }
    if (!json.ok) { if (json.error.code === 'UNAUTHENTICATED') setToken(null); throw makeErr(json.error.code, json.error.message, json.error.details); }
    return json.data;
  }
  function makeErr(code, message, details) { var e = new Error(message); e.code = code; e.details = details; return e; }

  var Auth = {
    register: async function (p) { var d = await call('auth.register', p); if (d && d.session) setToken(d.session.token); return d; },
    verify: async function (p) { var d = await call('auth.verifyRegistration', p); setToken(d.session.token); return d; },
    login: async function (p) { var d = await call('auth.login', p); if (d && d.session) setToken(d.session.token); return d; },   // staff get { mfa, challenge } instead of a session
    mfaEnrollStart: function (p) { return call('auth.mfa.enrollStart', p); },
    mfaEnrollConfirm: async function (p) { var d = await call('auth.mfa.enrollConfirm', p); setToken(d.session.token); return d; },
    mfaVerify: async function (p) { var d = await call('auth.mfa.verify', p); setToken(d.session.token); return d; },
    changePassword: function (p) { return call('auth.changePassword', p); },
    logout: async function () { try { await call('auth.logout'); } finally { setToken(null); } },
    me: function () { return call('auth.me'); },
    isLoggedIn: function () { return !!getToken(); },
    changePassword: function (p) { return call('auth.changePassword', p); },
    resend: function (p) { return call('auth.resendVerification', p); },
    config: function () { return call('auth.config', {}); },
    forgot: function (p) { return call('auth.forgotPassword', p); },
    reset: function (p) { return call('auth.resetPassword', p); }
  };
  root.BX = { call: call, Auth: Auth, setToken: setToken, getToken: getToken };
  if (typeof module !== 'undefined') module.exports = root.BX;
})(typeof window !== 'undefined' ? window : globalThis);

'use strict';
/* TradeStart shared core: settings, storage and the Supabase connector.
   Used by the app (app.js) and the admin page (admin.js).
   TradeStart: Gulf Coast trade apprenticeships.
   One file of app logic. Talks to Supabase directly with fetch (no library).
   Every permission is enforced by the database rules; the app only hides
   buttons that would be refused anyway. */

const CFG = Object.assign({
  url: 'https://lkephslogarnrmfkkiry.supabase.co',
  key: 'sb_publishable_9SZxAuGkjOlJqWWnSmpsKA_rM1DWEgq',
  support: 'info@coastlinecode.com',
  privacyUrl: 'https://biehl11b.github.io/journeyman/privacy.html',
  termsUrl: 'https://biehl11b.github.io/journeyman/terms.html'
}, window.JM_CONFIG || {});

/* ---------------- storage (wrapped: can throw in private windows) ------- */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};

/* ---------------- Supabase connector ------------------------------------ */
class ApiError extends Error {
  constructor(status, body) {
    super((body && (body.msg || body.message || body.error_description || body.error)) || ('Request failed (' + status + ')'));
    this.status = status; this.body = body;
    this.code = body && (body.error_code || body.code);
  }
}
const api = {
  session: store.get('jm.session'),
  async call(url, opts) {
    let r;
    try { r = await fetch(url, opts); }
    catch (e) { const err = new ApiError(0, { message: 'offline' }); err.offline = true; throw err; }
    const text = await r.text();
    let body = null; try { body = text ? JSON.parse(text) : null; } catch (e) { body = { message: text }; }
    if (!r.ok) throw new ApiError(r.status, body);
    return body;
  },
  auth(path, body, token, method) {
    const h = { apikey: CFG.key, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    const m = method || 'POST';
    return this.call(CFG.url + '/auth/v1/' + path, { method: m, headers: h, body: m === 'GET' || m === 'DELETE' ? undefined : JSON.stringify(body || {}) });
  },
  /* ---- passwords ---- */
  async signInPassword(email, password) { this.save(await this.auth('token?grant_type=password', { email, password })); },
  async setPassword(password) {
    const u = await this.auth('user', { password, data: { pw: true } }, await this.token(), 'PUT');
    this.keepUser(u);
  },
  hasPassword() { return !!(this.session && this.session.user.pw); },
  /* ---- the signed-in user's account details (password set? 2-factor?) ---- */
  async syncUser() { this.keepUser(await this.auth('user', null, await this.token(), 'GET')); },
  keepUser(u) {
    if (!this.session || !u) return;
    this.session.user.pw = !!(u.user_metadata && u.user_metadata.pw);
    this.session.user.factors = (u.factors || []).filter(f => f.status === 'verified').map(f => ({ id: f.id }));
    store.set('jm.session', this.session);
  },
  /* ---- two-factor (authenticator app) ---- */
  aal() {
    try { return JSON.parse(atob(this.session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal || 'aal1'; }
    catch (e) { return 'aal1'; }
  },
  hasTwoFactor() { return !!(this.session && (this.session.user.factors || []).length); },
  needsSecondStep() { return this.hasTwoFactor() && this.aal() !== 'aal2'; },
  async startTwoFactor() {
    const t = await this.token();
    // Clear any half-finished setup first, so starting over always works.
    const u = await this.auth('user', null, t, 'GET');
    for (const f of (u.factors || []).filter(x => x.status !== 'verified')) { try { await this.auth('factors/' + f.id, null, t, 'DELETE'); } catch (e) { /* ignore */ } }
    return this.auth('factors', { factor_type: 'totp', friendly_name: 'TradeStart ' + new Date().toISOString().slice(0, 16), issuer: 'TradeStart' }, t);
  },
  async checkTwoFactor(factorId, code) {
    const t = await this.token();
    const ch = await this.auth('factors/' + factorId + '/challenge', {}, t);
    const s = await this.auth('factors/' + factorId + '/verify', { challenge_id: ch.id, code }, t);
    this.save(s);
    await this.syncUser();
  },
  async stopTwoFactor() {
    const t = await this.token();
    for (const f of (this.session.user.factors || [])) await this.auth('factors/' + f.id, null, t, 'DELETE');
    await this.syncUser();
  },
  sendCode(email) { return this.auth('otp', { email, create_user: true }); },
  // Ask for a sign-in code without tripping the email limits: if a code went
  // to this address in the last minute, reuse it; if the server says "slow
  // down", the earlier code is still good, so send them to the code screen.
  async requestCode(email, force) {
    const sent = store.get('jm.sent') || {};
    const last = sent[email] || 0;
    if (!force && Date.now() - last < 60000) return { status: 'recent', at: last };
    try { await this.sendCode(email); }
    catch (e) { if (e.status === 429 || /rate limit|too many|seconds/i.test(String(e.message || ''))) return { status: 'limited', at: last || Date.now() }; throw e; }
    sent[email] = Date.now();
    Object.keys(sent).forEach(k => { if (Date.now() - sent[k] > 3600000) delete sent[k]; });
    store.set('jm.sent', sent);
    return { status: 'sent', at: sent[email] };
  },
  async verify(email, token) {
    this.save(await this.auth('verify', { type: 'email', email, token }));
    const sent = store.get('jm.sent') || {}; delete sent[email]; store.set('jm.sent', sent);   // that code is used up
  },
  save(s) {
    this.session = {
      access_token: s.access_token, refresh_token: s.refresh_token,
      expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600),
      user: { id: s.user.id, email: s.user.email }
    };
    this.keepUser(s.user);
    store.set('jm.session', this.session);
  },
  async token() {
    if (!this.session) return null;
    if (this.session.expires_at - 60 < Date.now() / 1000) {
      try { this.save(await this.auth('token?grant_type=refresh_token', { refresh_token: this.session.refresh_token })); }
      catch (e) { if (e.offline) throw e; this.clear(); const err = new ApiError(401, { message: 'signed-out' }); err.signedOut = true; throw err; }
    }
    return this.session.access_token;
  },
  clear() { this.session = null; store.del('jm.session'); },
  async signOut() {
    const t = this.session && this.session.access_token;
    this.clear();
    if (t) { try { await this.auth('logout', {}, t); } catch (e) { /* already signed out locally */ } }
  },
  async rest(method, path, body, prefer) {
    const t = await this.token();
    return this.call(CFG.url + '/rest/v1/' + path, {
      method,
      headers: { apikey: CFG.key, Authorization: 'Bearer ' + (t || CFG.key), 'Content-Type': 'application/json', Prefer: prefer || 'return=representation' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  },
  get(path) { return this.rest('GET', path); },
  insert(table, row) { return this.rest('POST', table, row); },
  // Insert into a table you can write to but not read back (feedback).
  send(table, row) { return this.rest('POST', table, row, 'return=minimal'); },
  update(path, patch) { return this.rest('PATCH', path, patch); },
  remove(path) { return this.rest('DELETE', path); },
  rpc(fn, args) { return this.rest('POST', 'rpc/' + fn, args || {}); }
};
const enc = encodeURIComponent;
const inList = ids => 'in.(' + ids.map(enc).join(',') + ')';

function friendly(e) {
  if (!e) return 'Something went wrong. Please try again.';
  if (e.offline) return 'Can\'t reach TradeStart. Check your connection and try again.';
  if (e.signedOut) return 'Please sign in again.';
  const m = String(e.message || '');
  if (e.status === 429 || /rate limit|too many/i.test(m)) return 'Too many tries in a row. Wait a few minutes, then try again.';
  if (e.code === 'invalid_credentials' || /invalid login credentials/i.test(m)) return 'That email and password don\'t match. Check them, or tap "Forgot password?"';
  if (e.code === 'weak_password' || /password should|password is too/i.test(m)) return 'Pick a stronger password: at least 8 characters.';
  if (e.code === 'same_password' || /different from the old/i.test(m)) return 'That\'s already your password. Pick a new one.';
  if (e.code === 'reauthentication_needed' || /reauthenticat/i.test(m)) return 'For your security, sign in with an emailed code first, then change your password.';
  if (e.code === 'mfa_verification_failed' || /invalid totp|mfa.*fail/i.test(m)) return 'That code didn\'t match. Use the newest 6-digit code in your authenticator app.';
  if (/aal2|mfa/i.test(m)) return 'Enter the code from your authenticator app first.';
  if (/otp|token has expired|invalid.*token|expired/i.test(m) || e.code === 'otp_expired') return 'That code didn\'t work or has expired. Check it, or send a new one.';
  if (/email.*invalid|invalid.*email/i.test(m)) return 'That email address doesn\'t look right.';
  if (/duplicate key.*applications/i.test(m)) return 'You already applied to this job.';
  if (/duplicate key.*blocks/i.test(m)) return 'You already blocked this account.';
  if (/duplicate key.*apprenticeships/i.test(m)) return 'Hours tracking is already set up for this person.';
  if (/row-level security|permission denied/i.test(m)) return 'That isn\'t allowed for your account.';
  if (/check constraint.*hours/i.test(m)) return 'Hours must be more than 0 and no more than 16 in a day.';
  if (/check constraint.*work_date/i.test(m)) return 'That date can\'t be in the future.';
  if (/check constraint/i.test(m)) return 'Something in the form is too long or missing. Check it and try again.';
  if (/^(Learners|Shops|Only the shop|Signed-off hours|Not allowed)/.test(m)) return m + '.';
  return 'Something went wrong. Please try again.';
}


/* TradeStart admin: verify shops and handle reports.
   Only accounts on the admin list can load anything; the database checks
   that on every action, so this page holds no special keys. */

const LOOKUPS = {
  sos: 'https://corp.sos.ms.gov/corpreporting/Corp/BusinessSearch3',
  msboc: 'https://search.msboc.us/ConsolidatedSearch.cfm'
};
const FREE_MAIL = /@(gmail|yahoo|hotmail|outlook|aol|icloud|me|live|msn|att|bellsouth|comcast|protonmail|ymail)\./i;
const A = { view: 'boot', tab: 'shops', email: '', resendAt: 0, busy: false, shops: [], reports: [], shopFilter: 'pending', error: null };

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = iso => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
let toastT;
const progChip = (name, v) => v === 'approved' ? `<span class="chip ok">${name}: says approved</span>` : v === 'interested' ? `<span class="chip wait">${name}: wants info</span>` : '';
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
const REASON = { scam: 'Scam or asks for money', unsafe: 'Unsafe work or situation', harassment: 'Harassment or bullying', offensive: 'Offensive content', fake: 'Fake business or person', other: 'Something else' };

async function load() {
  try {
    const ok = await api.rpc('am_i_admin');
    if (ok !== true) { A.view = 'denied'; render(); return; }
    const [shops, reports] = await Promise.all([api.rpc('admin_shops'), api.rpc('admin_reports')]);
    A.shops = shops || []; A.reports = reports || []; A.view = 'main'; A.error = null;
  } catch (e) {
    if (e.signedOut) { api.clear(); A.view = 'email'; render(); return; }
    A.error = friendly(e);
  }
  render();
}

function signIn() {
  if (A.view === 'code') {
    const wait = Math.max(0, Math.ceil((A.resendAt - Date.now()) / 1000));
    return `<div class="stack"><h1 class="h1">Check your email</h1><p class="muted">We sent a 6-digit code to <b>${esc(A.email)}</b>.</p></div>
    <form class="stack-lg" id="code-form" novalidate><div class="field"><label for="in-code">6-digit code</label><input id="in-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>
    <button class="btn block" type="submit" ${A.busy ? 'disabled' : ''}>Sign in</button></form>
    <button type="button" class="btn ghost block" data-act="resend" ${wait ? 'disabled' : ''}>${wait ? 'Send a new code in ' + wait + 's' : 'Send a new code'}</button>
    <button type="button" class="link" data-act="to-email">Use a different email</button>`;
  }
  return `<div class="stack"><p class="label">TradeStart admin</p><h1 class="h1">Sign in</h1><p class="muted">Use your TradeStart admin email. We'll send a 6-digit code.</p></div>
  <form class="stack-lg" id="email-form" novalidate><div class="field"><label for="in-email">Email</label><input id="in-email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" value="${esc(A.email)}"></div>
  <button class="btn block" type="submit" ${A.busy ? 'disabled' : ''}>Email me a code</button></form>`;
}

function shopCard(s) {
  const domain = (s.owner_email || '').split('@')[1] || '';
  const bizMail = domain && !FREE_MAIL.test(s.owner_email);
  const q = encodeURIComponent(`"${s.name}" ${s.town} MS`);
  const chip = { pending: '<span class="chip wait">Waiting</span>', verified: '<span class="chip ok">Verified</span>', rejected: '<span class="chip hot">Couldn\'t verify</span>' }[s.status];
  return `<article class="card stack" data-shop="${esc(s.id)}">
    <div class="between"><div class="grow"><h2 class="h2" style="font-size:22px">${esc(s.name)}</h2><p class="small muted">${esc(s.town)} · signed up ${when(s.created_at)}</p></div>${chip}</div>
    <div class="stack" style="gap:6px">
      <div class="between"><span class="label">Owner</span><span class="small">${esc(s.owner_name)}</span></div>
      <div class="between"><span class="label">Email</span><span class="small sel">${esc(s.owner_email)}</span></div>
      <div class="between"><span class="label">Phone</span><span class="small sel">${esc(s.phone || '—')}</span></div>
      <div class="between"><span class="label">License #</span><span class="small sel">${esc(s.license_number || 'None given')}</span></div>
      <div class="between"><span class="label">Jobs posted</span><span class="small">${Number(s.job_count || 0)}</span></div>
    </div>
    <div class="chips">${bizMail ? `<span class="chip ok">Business email @${esc(domain)}</span>` : '<span class="chip">Personal email</span>'}${s.license_number ? '<span class="chip gi">License number given</span>' : ''}${progChip('VA apprenticeship', s.va_program)}${progChip('College program', s.college_program)}</div>
    ${s.va_program === 'interested' || s.college_program === 'interested' ? `<p class="note small">Wants info on ${[s.va_program === 'interested' ? 'VA approval' : '', s.college_program === 'interested' ? 'a college / registered apprenticeship' : ''].filter(Boolean).join(' and ')}. Email ${esc(s.owner_email)}.</p>` : ''}
    <div class="stack" style="gap:8px">
      <p class="label">Look it up</p>
      <div class="row wrap">
        <a class="btn ghost sm" href="${LOOKUPS.sos}" target="_blank" rel="noopener">MS Secretary of State</a>
        <button type="button" class="btn ghost sm" data-act="copy" data-v="${esc(s.name)}">Copy name</button>
      </div>
      <div class="row wrap">
        <a class="btn ghost sm" href="${LOOKUPS.msboc}" target="_blank" rel="noopener">Contractor license</a>
        ${s.license_number ? `<button type="button" class="btn ghost sm" data-act="copy" data-v="${esc(String(s.license_number).replace(/\D/g, ''))}">Copy license #</button>` : ''}
      </div>
      <div class="row wrap">
        <a class="btn ghost sm" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Google this shop</a>
        ${bizMail ? `<a class="btn ghost sm" href="https://${esc(domain)}" target="_blank" rel="noopener">Open ${esc(domain)}</a>` : ''}
      </div>
    </div>
    <div class="row wrap">
      ${s.status !== 'verified' ? `<button type="button" class="btn" data-act="shop" data-id="${esc(s.id)}" data-v="verified">Verify</button>` : ''}
      ${s.status === 'pending' ? `<button type="button" class="btn ghost" data-act="shop" data-id="${esc(s.id)}" data-v="rejected">Can't verify</button>` : ''}
      ${s.status !== 'pending' ? `<button type="button" class="btn ghost" data-act="shop" data-id="${esc(s.id)}" data-v="pending">Move back to waiting</button>` : ''}
    </div>
  </article>`;
}

function reportCard(r) {
  const about = r.job_id ? `Job: <b>${esc(r.job_title || 'deleted job')}</b>${r.shop_name ? ' at ' + esc(r.shop_name) : ''}` : '';
  const person = r.target_name ? `Person: <b>${esc(r.target_name)}</b> (${esc(r.target_role)}) <span class="sel">${esc(r.target_email || '')}</span>` : '';
  return `<article class="card stack" data-report="${esc(r.id)}">
    <div class="between"><b>${esc(REASON[r.reason] || r.reason)}</b>${r.status === 'open' ? '<span class="chip hot">Open</span>' : '<span class="chip ok">Reviewed</span>'}</div>
    <p class="small muted">${when(r.created_at)} · from ${esc(r.reporter_name)} <span class="sel">${esc(r.reporter_email)}</span></p>
    ${about ? `<p class="small">${about}</p>` : ''}${person ? `<p class="small">${person}</p>` : ''}${!about && !person ? '<p class="small muted">The reported account or job has since been deleted.</p>' : ''}
    ${r.details ? `<p class="note">${esc(r.details)}</p>` : ''}
    <div class="row wrap">
      ${r.job_id && r.job_open ? `<button type="button" class="btn ghost sm" data-act="close-job" data-id="${esc(r.job_id)}">Take the job down</button>` : ''}
      ${r.job_id && r.job_open === false ? '<span class="chip">Job is down</span>' : ''}
      ${r.status === 'open' ? `<button type="button" class="btn sm" data-act="report" data-id="${esc(r.id)}" data-v="reviewed">Mark reviewed</button>` : `<button type="button" class="btn ghost sm" data-act="report" data-id="${esc(r.id)}" data-v="open">Reopen</button>`}
    </div>
  </article>`;
}

function main() {
  const counts = { pending: 0, verified: 0, rejected: 0 };
  A.shops.forEach(s => { counts[s.status]++; });
  const open = A.reports.filter(r => r.status === 'open').length;
  const tabs = `<div class="filter" role="group" aria-label="Section">
    <button type="button" data-act="tab" data-v="shops" aria-pressed="${A.tab === 'shops'}">Shops${counts.pending ? ' (' + counts.pending + ' waiting)' : ''}</button>
    <button type="button" data-act="tab" data-v="reports" aria-pressed="${A.tab === 'reports'}">Reports${open ? ' (' + open + ' open)' : ''}</button></div>`;
  if (A.tab === 'reports') {
    return `<div class="stack"><p class="label">TradeStart admin</p><h1 class="h1">Reports</h1><p class="muted small">Check open reports at least once a day. Apple expects quick responses.</p></div>${tabs}
    <div class="list">${A.reports.length ? A.reports.map(reportCard).join('') : '<p class="muted">No reports yet.</p>'}</div>`;
  }
  const f = [['pending', 'Waiting'], ['verified', 'Verified'], ['rejected', "Couldn't verify"]];
  const list = A.shops.filter(s => s.status === A.shopFilter);
  return `<div class="stack"><p class="label">TradeStart admin</p><h1 class="h1">Verify shops</h1>
    <p class="muted small">Verify when the state business record matches and they have a contractor license or a business email. Call only if something doesn't add up.</p></div>${tabs}
  <div class="filter" role="group" aria-label="Shop status">${f.map(([k, n]) => `<button type="button" data-act="filter" data-v="${k}" aria-pressed="${A.shopFilter === k}">${n} (${counts[k]})</button>`).join('')}</div>
  <div class="list">${list.length ? list.map(shopCard).join('') : `<p class="muted">${A.shopFilter === 'pending' ? 'No shops waiting. New sign-ups show up here.' : 'None yet.'}</p>`}</div>`;
}

function render() {
  const v = $('#view');
  $('#signout').hidden = !(A.view === 'main' || A.view === 'denied');
  if (A.error) { v.innerHTML = `<div class="card stack" style="margin-top:20px"><p>${esc(A.error)}</p><button type="button" class="btn" data-act="retry">Try again</button></div>`; return; }
  if (A.view === 'boot') { v.innerHTML = '<p class="muted" style="padding-top:40px;text-align:center">Loading…</p>'; return; }
  if (A.view === 'email' || A.view === 'code') { v.innerHTML = signIn(); return; }
  if (A.view === 'denied') { v.innerHTML = `<div class="card stack" style="margin-top:20px"><p>${esc(api.session && api.session.user.email)} isn't a TradeStart admin.</p><button type="button" class="btn" data-act="sign-out">Sign out</button></div>`; return; }
  v.innerHTML = main();
}

async function adminAct(fn, msg) {
  if (A.busy) return;
  A.busy = true;
  document.querySelectorAll('#view button').forEach(b => { b.disabled = true; });
  try { await fn(); toast(msg); } catch (e) { toast(friendly(e)); }
  A.busy = false;
  await load();
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, v = b.dataset.v, id = b.dataset.id;
  if (a === 'tab') { A.tab = v; render(); return; }
  if (a === 'filter') { A.shopFilter = v; render(); return; }
  if (a === 'retry') { A.error = null; A.view = 'boot'; render(); load(); return; }
  if (a === 'to-email') { A.view = 'email'; render(); return; }
  if (a === 'sign-out') { await api.signOut(); A.view = 'email'; render(); return; }
  if (a === 'resend') { try { const r = await api.requestCode(A.email, true); A.resendAt = (r.status === 'sent' ? r.at : Date.now()) + 60000; toast(r.status === 'sent' ? 'New code sent' : 'Wait a minute before asking for another code. The last one still works.'); } catch (err) { toast(friendly(err)); } render(); return; }
  if (a === 'copy') {
    try { await navigator.clipboard.writeText(v); toast('Copied'); }
    catch (err) { toast('Copy didn\'t work here. Select the text instead.'); }
    return;
  }
  if (a === 'shop') adminAct(() => api.rpc('admin_set_shop_status', { p_shop: id, p_status: v }), { verified: 'Verified. They can post jobs now.', rejected: 'Marked can\'t verify. Their jobs are closed.', pending: 'Moved back to waiting' }[v]);
  if (a === 'report') adminAct(() => api.rpc('admin_set_report_status', { p_report: id, p_status: v }), v === 'reviewed' ? 'Marked reviewed' : 'Reopened');
  if (a === 'close-job') adminAct(() => api.rpc('admin_close_job', { p_job: id }), 'Job taken down');
});
document.addEventListener('input', e => { if (e.target.id === 'in-code') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'email-form') {
    const email = val('in-email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('Enter a valid email address'); return; }
    A.busy = true; render();
    try { const r = await api.requestCode(email); A.email = email; A.resendAt = Math.max(r.at + 60000, Date.now() + (r.status === 'limited' ? 60000 : 0)); A.view = 'code'; if (r.status !== 'sent') setTimeout(() => toast({ recent: 'We just sent you a code. Check your email.', limited: 'A code was sent less than a minute ago. Use it if you haven\'t yet, or tap Send a new code when the timer ends.' }[r.status]), 0); } catch (err) { toast(friendly(err)); }
    A.busy = false; render();
    const i = $('#in-code'); if (i) i.focus();
    return;
  }
  if (e.target.id === 'code-form') {
    const code = val('in-code');
    if (!/^\d{6}$/.test(code)) { toast('Enter the 6-digit code from the email'); return; }
    A.busy = true; render();
    try { await api.verify(A.email, code); A.busy = false; A.view = 'boot'; render(); await load(); }
    catch (err) { A.busy = false; toast(friendly(err)); render(); }
  }
});
$('#signout').addEventListener('click', async () => { await api.signOut(); A.view = 'email'; render(); });

if (api.session) load(); else { A.view = 'email'; render(); }

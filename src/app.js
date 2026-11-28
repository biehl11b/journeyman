/* ---------------- reference data --------------------------------------- */
const TRADES = {
  hvac: { name: 'HVAC', full: 'Heating & Air', start: '$15–18/hr', top: '$26–34/hr', goal: 4000, path: 'EPA 608 card in your first months, then about 2 years on the job to work on your own.', blurb: 'Keep homes, restaurants and hospitals cool in a Mississippi summer. Steady work year-round.',
    skills: ['Safety: ladders, attics and lockout', 'Read a thermostat wiring diagram', 'Clean condenser and evaporator coils', 'Change a capacitor and contactor', 'Check refrigerant charge with gauges', 'Pass EPA 608 Core and Type II'] },
  elec: { name: 'Electrical', full: 'Electrician', start: '$15–19/hr', top: '$28–38/hr', goal: 8000, path: 'About 4 years and 8,000 hours as an apprentice, plus classroom time, before the journeyman exam.', blurb: 'Wire houses, shops and shipyards. Strong pay at the top and work in every town.',
    skills: ['Safety: lockout/tagout and PPE', 'Bend and run EMT conduit', 'Residential rough-in', 'Wire receptacles and switches', 'Read a basic floor plan', 'Panel change with journeyman'] },
  plumb: { name: 'Plumbing', full: 'Plumber', start: '$14–18/hr', top: '$26–35/hr', goal: 8000, path: 'Around 4 years on the job, then a local license exam. Many plumbers go on to run their own shop.', blurb: 'Water lines, drains and gas. Every new build and old house on the coast needs one.',
    skills: ['Safety: trenching and confined spaces', 'Cut and glue PVC', 'Crimp and run PEX', 'Install a water heater', 'Clear a drain line', 'Read a plumbing riser diagram'] },
  weld: { name: 'Welding', full: 'Welder / Fabricator', start: '$16–20/hr', top: '$27–40/hr', goal: 2000, path: 'Shop training and weld tests. Certifications come test by test, so pay can climb fast.', blurb: 'Shipyards, fab shops and pipelines. Pay goes up with every weld cert you pass.',
    skills: ['Safety: hot work and ventilation', 'Set up a MIG machine', 'Flat and horizontal fillet welds', 'Stick weld vertical-up', 'Read weld symbols on a print', 'Pass a 1G plate test'] },
  carp: { name: 'Carpentry', full: 'Carpenter / Builder', start: '$14–17/hr', top: '$24–32/hr', goal: 6000, path: 'Learn on crews over 2–4 years. Many move up to lead carpenter or start a building business.', blurb: 'Frame houses, build decks and remodel. You see what you built at the end of every day.',
    skills: ['Safety: saws, nailers and fall protection', 'Measure and cut to a line', 'Frame a wall', 'Hang and finish a door', 'Build deck framing to code', 'Read a set of house plans'] },
  auto: { name: 'Automotive', full: 'Auto Technician', start: '$13–17/hr', top: '$26–35/hr', goal: 4000, path: 'Start as a lube or helper tech. About 2 years of work qualifies you for ASE certification tests, and each one you pass brings more pay.', blurb: 'Everybody on the coast drives. Dealerships and repair shops in every town need techs who can find the problem.',
    skills: ['Safety: lifts, jacks and shop chemicals', 'Oil change and multi-point inspection', 'Rotate, balance and patch tires', 'Replace brake pads and rotors', 'Read trouble codes with a scan tool', 'Pass an ASE test (A5 Brakes)'] }
};
const KEYS = ['hvac', 'elec', 'plumb', 'weld', 'carp', 'auto'];
const TOWNS = ['Bay St. Louis', 'Biloxi', "D'Iberville", 'Diamondhead', 'Gautier', 'Gulfport', 'Kiln', 'Long Beach', 'Moss Point', 'Ocean Springs', 'Pascagoula', 'Pass Christian', 'Picayune', 'Saucier', 'Vancleave', 'Waveland', 'Wiggins'];
const REASONS = [['scam', 'Scam or asks for money'], ['unsafe', 'Unsafe work or situation'], ['harassment', 'Harassment or bullying'], ['offensive', 'Offensive content'], ['fake', 'Fake business or person'], ['other', 'Something else']];
const Q = [
  { q: 'Where would you rather work?', o: [['Outdoors, on job sites', [1, 1, 0, 1, 2, 0]], ['Inside homes and buildings', [2, 2, 2, 0, 1, 0]], ['In a shop', [0, 1, 0, 3, 1, 3]], ['A mix of all of it', [2, 1, 1, 1, 1, 1]]] },
  { q: 'Which sounds most like you?', o: [['Figuring out why something broke', [3, 2, 2, 0, 0, 3]], ['Building something from nothing', [0, 1, 1, 1, 3, 0]], ['Working with fire and metal', [0, 0, 0, 3, 0, 0]], ['Wiring and gadgets', [1, 3, 0, 0, 0, 1]]] },
  { q: 'Heights and tight spaces?', o: [['Fine with both', [2, 2, 1, 2, 2, 1]], ['Heights are OK', [1, 2, 0, 1, 2, 0]], ['Tight spaces are OK', [2, 1, 2, 1, 0, 1]], ['Rather keep my feet on the ground', [0, 0, 1, 2, 1, 3]]] },
  { q: 'How do you feel about math?', o: [['I like it', [2, 3, 1, 1, 1, 1]], ["It's fine", [1, 1, 1, 1, 1, 1]], ['Keep it simple', [0, 0, 1, 2, 2, 2]]] },
  { q: 'What matters most to you?', o: [['Good pay right away', [1, 0, 1, 3, 2, 2]], ['Top pay down the road', [2, 3, 2, 1, 0, 1]], ['Running my own business someday', [2, 2, 3, 1, 2, 3]], ['Steady work all year', [3, 2, 2, 1, 1, 3]]] }
];
const STORIES = [
  { trade: 'hvac', title: 'July in a Gulfport attic', len: '3:12', who: 'Lead HVAC tech, 11 years', text: 'Starts at 6:30 so the worst attic work is done before noon. He says the first summer is the hardest, then you get fast and the pay follows.' },
  { trade: 'weld', title: 'From class to the shipyard', len: '4:05', who: 'Welder, Pascagoula, 6 years', text: 'Took a welding class after high school, failed her first plate test, passed the second. Every new cert came with a raise.' },
  { trade: 'elec', title: 'First year as a helper', len: '2:48', who: '2nd-year apprentice electrician', text: 'Spent the first months pulling wire and carrying conduit. By month six he was roughing in houses with his journeyman checking behind him.' },
  { trade: 'auto', title: 'From oil changes to diagnostics', len: '3:05', who: 'Auto technician, D\'Iberville, 5 years', text: 'Started doing oil changes and tires at a quick-lube. Passed his first ASE test in year two, and now he gets the hard electrical problems nobody else can find.' },
  { trade: 'plumb', title: 'Why I left the restaurant', len: '3:30', who: 'Plumber, Bay St. Louis, 4 years', text: 'Managed a restaurant for years with no weekends. Now she runs service calls, is home by 5, and is studying for her license.' }
];

/* ---------------- state ------------------------------------------------- */
const S = {
  view: 'boot',            // boot | welcome | email | code | onboard | app | gone
  pickRole: null,          // learner | shop, chosen on the welcome screen
  email: '', resendAt: 0,
  tab: 'home', sub: null,  // sub: {t:'job'|'person'|'quiz'|'report'|'account'|'delete', ...}
  me: null, shop: null,
  // learner data
  jobs: [], shops: {}, myApps: [], ap: null, apShop: null, hours: [], skills: [], blocks: [],
  // shop data
  myJobs: [], apps: [], people: {}, aps: [], allHours: [], allSkills: [],
  jobFilter: 'all', vetOnly: false, quiz: { i: 0, a: [] }, quizDone: false,
  busy: false, loadError: null, dirty: false,
  notes: [], newNotes: [], forgot: false, pwSkipped: false
};

/* ---------------- helpers ---------------------------------------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtDate = iso => { if (!iso) return ''; const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const ago = iso => { const s = (Date.now() - new Date(iso).getTime()) / 1000; if (s < 3600) return 'Just now'; if (s < 86400) return 'Today'; const d = Math.floor(s / 86400); return d === 1 ? 'Yesterday' : d < 7 ? d + ' days ago' : d < 14 ? '1 week ago' : Math.floor(d / 7) + ' weeks ago'; };
const num = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 1 });
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
function fail(e) { if (e && e.signedOut) { toSignedOut(); } toast(friendly(e)); }
const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
const checked = id => { const el = document.getElementById(id); return !!(el && el.checked); };

const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  jobs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/></svg>',
  hours: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/></svg>',
  post: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18.5 14.8c1.6.9 2.6 2.6 3 5.2"/></svg>',
  sign: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.3-7 8-7s7 2.5 8 7"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 00-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 005.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V9l9-5 9 5v12"/><path d="M8 21v-7h8v7M3 21h18"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
  msgs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 003.4 0"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>'
};

function tape(done, goal) {
  const pct = Math.min(100, (done / goal) * 100);
  return `<div class="tape" role="img" aria-label="${num(done)} of ${num(goal)} hours"><div class="fill" style="width:${pct}%"></div><div class="ticks"></div></div>
  <div class="tape-scale"><span>0</span><span>${num(goal / 2)}</span><span>${num(goal)} hrs</span></div>`;
}
const back = (label, act) => `<button type="button" class="back" data-act="${act || 'close'}">${ICON.back} ${esc(label)}</button>`;
const tradeChecks = (prefix, sel) => `<div class="checks">${KEYS.map(k => `<label><input type="checkbox" class="${prefix}" value="${k}" ${sel && sel.includes(k) ? 'checked' : ''}> ${TRADES[k].name}</label>`).join('')}</div>`;
const townList = `<datalist id="towns">${TOWNS.map(t => `<option value="${esc(t)}"></option>`).join('')}</datalist>`;
const statusChip = st => ({
  applied: '<span class="chip">Applied</span>', invited: '<span class="chip hot">Invited to interview</span>',
  hired: '<span class="chip ok">Hired</span>', declined: '<span class="chip">Not selected</span>', withdrawn: '<span class="chip">Withdrawn</span>'
}[st] || '');
const hourChip = st => st === 'approved' ? '<span class="chip ok">Approved</span>' : st === 'questioned' ? '<span class="chip hot">Shop has a question</span>' : '<span class="chip wait">Waiting for approval</span>';

/* ---------------- data loading ----------------------------------------
   Each load builds a complete snapshot, then swaps it in at once. If the user
   taps around while a load is running, only the newest load is applied. */
async function loadMe() {
  const uid = api.session.user.id;
  const rows = await api.get('profiles?select=*&id=eq.' + enc(uid));
  const me = rows[0] || null;
  let shop = null;
  if (me && me.role === 'shop') shop = (await api.get('shops?select=*&owner_id=eq.' + enc(uid)))[0] || null;
  return { me, shop };
}
async function loadLearner() {
  const uid = api.session.user.id;
  const [jobs, shops, apps, aps, blocks, notes] = await Promise.all([
    api.get('jobs?select=*&order=created_at.desc'),
    api.get('shops?select=id,name,town,phone,owner_id,verified,va_program,college_program,contact_times,contact_method'),
    api.get('applications?select=*&learner_id=eq.' + enc(uid) + '&order=created_at.desc'),
    api.get('apprenticeships?select=*&learner_id=eq.' + enc(uid) + '&active=eq.true&order=created_at.desc'),
    api.get('blocks?select=*'),
    api.get('notifications?select=*&order=created_at.desc&limit=60')
  ]);
  const out = { jobs, myApps: apps, blocks, notes, shops: {}, ap: aps[0] || null, hours: [], skills: [] };
  shops.forEach(x => { out.shops[x.id] = x; });
  if (out.ap) {
    [out.hours, out.skills] = await Promise.all([
      api.get('hour_entries?select=*&apprenticeship_id=eq.' + enc(out.ap.id) + '&order=work_date.desc,created_at.desc'),
      api.get('skills?select=*&apprenticeship_id=eq.' + enc(out.ap.id) + '&order=created_at.asc')
    ]);
  }
  return out;
}
async function loadShop(shop) {
  if (!shop) return { myJobs: [], apps: [], aps: [], allHours: [], allSkills: [], blocks: [], people: {}, notes: [] };
  const [jobs, apps, aps, hours, skills, blocks, notes] = await Promise.all([
    api.get('jobs?select=*&shop_id=eq.' + enc(shop.id) + '&order=created_at.desc'),
    api.get('applications?select=*&order=created_at.desc'),
    api.get('apprenticeships?select=*&shop_id=eq.' + enc(shop.id) + '&order=created_at.desc'),
    api.get('hour_entries?select=*&order=work_date.desc,created_at.desc'),
    api.get('skills?select=*&order=created_at.asc'),
    api.get('blocks?select=*'),
    api.get('notifications?select=*&order=created_at.desc&limit=60')
  ]);
  const out = { myJobs: jobs, apps, aps, allHours: hours, allSkills: skills, blocks, people: {}, notes };
  const ids = [...new Set(apps.map(a => a.learner_id).concat(aps.map(a => a.learner_id)))];
  if (ids.length) (await api.get('profiles?select=*&id=' + inList(ids))).forEach(x => { out.people[x.id] = x; });
  return out;
}
let loadSeq = 0;
function setLoading(on) { try { if (on) document.body.dataset.loading = '1'; else delete document.body.dataset.loading; } catch (e) { /* ignore */ } }
async function refresh() {
  const mine = ++loadSeq;
  setLoading(true);
  try { await doRefresh(mine); }
  finally { if (mine === loadSeq) setLoading(false); }
}
async function doRefresh(mine) {
  let next;
  try {
    await api.syncUser();
    if (api.needsSecondStep()) {
      if (mine !== loadSeq || !api.session) return;
      Object.assign(S, { view: 'mfa', loadError: null }); render(); return;
    }
    const base = await loadMe();
    if (!base.me) next = Object.assign(base, { view: 'onboard' });
    else if (base.me.role === 'shop' && !base.shop) next = Object.assign(base, { view: 'onboard', pickRole: 'shop' });
    else next = Object.assign(base, base.me.role === 'learner' ? await loadLearner() : await loadShop(base.shop), { view: 'app' });
    // After the first emailed code (or a "forgot password" code), have them set a password.
    if (next.view === 'app' && (S.forgot || (!api.hasPassword() && !S.pwSkipped))) next.view = 'setpw';
    next.loadError = null;
  } catch (e) {
    if (mine !== loadSeq || !api.session) return;   // signed out meanwhile: nothing to show
    if (e.signedOut) { toSignedOut(); toast('Please sign in again.'); return; }
    S.loadError = friendly(e); render(); return;
  }
  if (mine !== loadSeq || !api.session) return;   // a newer load (or sign-out) won
  Object.assign(S, next);
  render();
}
function toSignedOut() { api.clear(); Object.assign(S, { view: 'welcome', me: null, shop: null, sub: null, tab: 'home', notes: [], forgot: false, pwSkipped: false, loadError: null }); loadSeq++; setLoading(false); render(); }
const unread = () => S.notes.filter(n => !n.read_at).length;

/* ---------------- derived numbers -------------------------------------- */
function apDone(ap, hours) {
  return Number(ap.prior_hours || 0) + hours.filter(h => h.apprenticeship_id === ap.id && h.status === 'approved').reduce((a, h) => a + Number(h.hours), 0);
}
const pendingFor = (ap, hours) => hours.filter(h => h.apprenticeship_id === ap.id && h.status === 'pending');

/* ---------------- signed-out screens ----------------------------------- */
function welcome() {
  return `<div class="welcome">
    <h1 class="h1" style="font-size:40px">Learn a trade.<br>Hire the next one.</h1>
    <p class="muted">TradeStart connects Gulf Coast shops that need help with people who want to learn HVAC, electrical, plumbing, welding, carpentry or auto repair, and get paid while they learn.</p>
    <button type="button" class="role-card" data-act="pick" data-v="learner">${ICON.wrench}<span><b>I want to learn a trade</b><span class="small muted">Find paid helper jobs, track hours toward your license</span></span></button>
    <button type="button" class="role-card" data-act="pick" data-v="shop">${ICON.shop}<span><b>I run a shop</b><span class="small muted">Post jobs, find good help, approve hours</span></span></button>
    <div class="row" style="justify-content:center"><span class="muted small">Already have an account?</span><button type="button" class="link" data-act="to-login">Sign in</button></div>
    <p class="demo">TradeStart is for adults 18 and older.</p>
  </div>`;
}
const pwField = (id, label, auto) => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap"><input id="${id}" type="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" minlength="8" maxlength="72"><button type="button" class="link" data-act="show-pw" data-v="${id}">Show</button></div></div>`;
// Hidden username next to a password box so iPhone/Android save the right email with it.
const userHint = () => `<input type="email" autocomplete="username" value="${esc(api.session ? api.session.user.email : S.email)}" readonly tabindex="-1" aria-hidden="true" class="vh">`;
function loginStep() {
  return `${back('Back', 'to-welcome')}
  <div class="stack"><h1 class="h1">Sign in</h1></div>
  <form class="stack-lg" id="login-form" novalidate>
    <div class="field"><label for="in-email">Email</label><input id="in-email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(S.email)}" required></div>
    ${pwField('in-pw', 'Password', 'current-password')}
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Signing in…' : 'Sign in'}</button>
  </form>
  ${NATIVE && bioEmail() && bioInfo && bioInfo.ok ? `<button type="button" class="btn ghost block" data-act="bio-signin">Sign in with ${esc(bioInfo.name)}<span class="small muted" style="display:block;font-weight:500">${esc(bioEmail())}</span></button>` : ''}
  <button type="button" class="link" data-act="forgot" style="align-self:center">Forgot password?</button>
  <div class="card stack"><p class="small">First time here, or haven't set a password yet?</p><button type="button" class="btn ghost block" data-act="code-login">Email me a sign-in code</button></div>`;
}
function setPwStep() {
  const reset = S.forgot;
  return `<div class="stack"><p class="label">${esc(api.session.user.email)}</p><h1 class="h1">${reset ? 'Set a new password' : 'Create a password'}</h1>
  <p class="muted">${reset ? 'Pick a new password for your account.' : 'Next time, sign in with your email and password. No code needed.'}</p></div>
  <form class="stack-lg" id="setpw-form" novalidate>${userHint()}
    ${pwField('pw-new', 'Password <span class="muted">(at least 8 characters)</span>', 'new-password')}
    <p class="note small">On iPhone, tap <b>Save Password</b> when it asks. Next time Face ID fills it in for you. Android works the same with your fingerprint.</p>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Save password</button>
  </form>
  ${reset ? '' : '<button type="button" class="btn ghost block" data-act="skip-pw">Not now</button>'}`;
}
function mfaStep() {
  return `<div class="stack"><p class="label">${esc(api.session.user.email)}</p><h1 class="h1">Enter your code</h1>
  <p class="muted">Open your authenticator app and enter the 6-digit code for TradeStart.</p></div>
  <form class="stack-lg" id="mfa-form" novalidate>
    <div class="field"><label for="in-totp">6-digit code</label><input id="in-totp" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" required></div>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Checking…' : 'Continue'}</button>
  </form>
  <p class="small muted">Lost your phone? Email <span class="sel">${esc(CFG.support)}</span> from your account email and we'll help you back in.</p>
  <button type="button" class="btn ghost block" data-act="sign-out">Sign out</button>`;
}
function emailStep() {
  const title = S.forgot ? 'Reset your password' : S.pickRole ? 'Create your account' : 'Sign in with a code';
  const sub = S.forgot ? 'We\'ll email you a 6-digit code. Then you\'ll pick a new password.' : 'We\'ll email you a 6-digit code to make sure it\'s you. After that you\'ll set a password.';
  return `${back('Back', S.pickRole ? 'to-welcome' : 'to-login')}
  <div class="stack"><h1 class="h1">${title}</h1>
  <p class="muted">${sub}</p></div>
  <form class="stack-lg" id="email-form" novalidate>
    <div class="field"><label for="in-email">Email</label><input id="in-email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${esc(S.email)}" required></div>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Sending…' : 'Email me a code'}</button>
  </form>`;
}
function codeStep() {
  const wait = Math.max(0, Math.ceil((S.resendAt - Date.now()) / 1000));
  return `${back('Use a different email', 'to-email')}
  <div class="stack"><h1 class="h1">Check your email</h1>
  <p class="muted">We sent a 6-digit code to <b>${esc(S.email)}</b>. It can take a minute. Check your spam folder too.</p></div>
  <form class="stack-lg" id="code-form" novalidate>
    <div class="field"><label for="in-code">6-digit code</label><input id="in-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" required></div>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Checking…' : 'Sign in'}</button>
  </form>
  <button type="button" class="btn ghost block" data-act="resend" ${wait ? 'disabled' : ''} id="resend">${wait ? 'Send a new code in ' + wait + 's' : 'Send a new code'}</button>`;
}

/* ---------------- training programs (shop sign-up) --------------------- */
const PROG = {
  va: { col: 'va_program', q: 'VA-approved apprenticeship (GI Bill)',
    info: '<p>Veterans using the GI Bill can get a monthly payment from the VA on top of the pay you give them while they train with you. That makes your openings stand out to veterans.</p><p>In Mississippi, the State Approving Agency (part of Mississippi Veterans Affairs) approves the training. You\'ll need a written training plan, a pay schedule that goes up as they learn, and someone to supervise them.</p>',
    links: [['How the GI Bill pays apprentices (VA.gov)', 'https://www.va.gov/education/about-gi-bill-benefits/how-to-use-benefits/on-the-job-training-apprenticeships/'], ['Mississippi State Approving Agency', 'https://www.msva.ms.gov/educationvocational-services']],
    contact: 'Questions about approval: Mississippi State Approving Agency, (601) 576-4867.' },
  col: { col: 'college_program', q: 'College or registered apprenticeship program',
    info: '<p>A registered apprenticeship pairs the training you give on the job with classes, often at a local community college. Apprentices finish with a nationally recognized certificate, and a registered program can also be approved for the GI Bill.</p><p>The Mississippi Apprenticeship Program helps shops set one up, and community colleges can provide the classes.</p>',
    links: [['Mississippi Apprenticeship Program', 'https://www.mdes.ms.gov/i-need-a-job/job-searching-resources/training-education/mississippi-apprenticeship-program/'], ['Gulf Coast: MGCCC apprenticeship programs', 'https://mgccc.edu/programs/community-education/apprenticeship-programs/']],
    contact: 'Or ask the workforce office at your local community college.' }
};
const PROG_OPTS = [['approved', 'We\'re already approved'], ['interested', 'Interested. Send me info'], ['no', 'Not right now']];
function programQs(pre, shop) {
  return `<section class="stack prog-wrap"><div><h2 class="h2">Training programs</h2><p class="small muted">Optional. You can change these later under Account.</p></div>` +
    Object.entries(PROG).map(([k, p]) => {
      const cur = (shop && shop[p.col]) || 'no';
      return `<fieldset class="prog"><legend>${p.q}</legend>
      <div class="stack">${PROG_OPTS.map(([v, l]) => `<label class="row small" style="font-weight:600"><input type="radio" name="${pre}-${k}" value="${v}" ${cur === v ? 'checked' : ''} style="accent-color:var(--accent);width:20px;height:20px;flex:none"> ${l}</label>`).join('')}</div>
      <details class="info"><summary>What does this involve?</summary><div class="stack small">${p.info}
        <ul class="links">${p.links.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul><p class="muted">${p.contact}</p></div></details></fieldset>`;
    }).join('') + '</section>';
}
function progVals(pre) {
  const v = k => { const r = document.querySelector(`input[name="${pre}-${k}"]:checked`); return r ? r.value : 'no'; };
  return { va_program: v('va'), college_program: v('col') };
}
const progChips = sh => (sh && sh.college_program === 'approved' ? '<span class="chip gi">Registered apprenticeship</span>' : '');

/* ---------------- best time to reach ----------------------------------- */
const TIMES = [['morning', 'Morning'], ['midday', 'Midday'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['anytime', 'Anytime']];
const METHODS = [['call', 'Call'], ['text', 'Text'], ['either', 'Either']];
function contactPicker(pre, times, method, who) {
  const t = times || [], m = method || 'either';
  return `<fieldset class="prog"><legend>Best time to reach ${who || 'me'} <span class="muted small">(pick any)</span></legend>
    <div class="checks">${TIMES.map(([v, l]) => `<label><input type="checkbox" class="${pre}-time" value="${v}" ${t.includes(v) ? 'checked' : ''}> ${l}</label>`).join('')}</div></fieldset>
  <fieldset class="prog"><legend>Call or text?</legend>
    <div class="filter" role="radiogroup">${METHODS.map(([v, l]) => `<label class="pill"><input type="radio" name="${pre}-method" value="${v}" ${m === v ? 'checked' : ''}> ${l}</label>`).join('')}</div></fieldset>`;
}
function contactVals(pre) {
  let times = [...document.querySelectorAll('.' + pre + '-time:checked')].map(x => x.value);
  if (times.includes('anytime')) times = ['anytime'];
  const r = document.querySelector(`input[name="${pre}-method"]:checked`);
  return { contact_times: times, contact_method: r ? r.value : 'either' };
}
function contactText(times, method) {
  const t = times || [];
  const when = !t.length ? '' : t.includes('anytime') ? 'Anytime' : t.map(x => (TIMES.find(y => y[0] === x) || [x, x])[1]).join(', ');
  const how = method === 'call' ? 'Prefers a call' : method === 'text' ? 'Prefers a text' : 'Call or text';
  return when ? `${how} · Best: ${when}` : how;
}
const digits = p => String(p || '').replace(/[^\d+]/g, '');
function contactBox(phone, times, method, label) {
  if (!phone) return '';
  return `<div class="card stack contact-box"><div class="between"><span class="label">${label}</span><span class="small sel nowrap">${esc(phone)}</span></div>
    <p class="small muted">${esc(contactText(times, method))}</p>
    <div class="row">${method !== 'text' ? `<a class="btn sm" href="tel:${esc(digits(phone))}">Call</a>` : ''}<a class="btn ${method === 'text' ? '' : 'ghost '}sm" href="sms:${esc(digits(phone))}">Text</a>${method === 'text' ? `<a class="btn ghost sm" href="tel:${esc(digits(phone))}">Call</a>` : ''}</div></div>`;
}

/* ---------------- onboarding ------------------------------------------- */
function onboard() {
  const role = S.pickRole || 'learner';
  const pick = `<div class="filter" role="group" aria-label="Account type">
    <button type="button" data-act="ob-role" data-v="learner" aria-pressed="${role === 'learner'}">I want to learn a trade</button>
    <button type="button" data-act="ob-role" data-v="shop" aria-pressed="${role === 'shop'}">I run a shop</button></div>`;
  const adult = `<label class="row small" style="font-weight:600"><input type="checkbox" id="ob-adult" style="accent-color:var(--accent);width:20px;height:20px;flex:none"> I'm 18 or older</label>`;
  const legal = `<p class="small muted">By continuing you agree to the <a href="${esc(CFG.termsUrl)}" target="_blank" rel="noopener">Terms</a> and <a href="${esc(CFG.privacyUrl)}" target="_blank" rel="noopener">Privacy Policy</a>.</p>`;
  const hasProfile = !!S.me;
  if (hasProfile && S.me.role === 'shop') {
    return `<div class="stack"><p class="label">${esc(api.session.user.email)}</p><h1 class="h1">Finish setting up your shop</h1>
    <p class="muted small">We check every shop before it can post jobs, so learners know you're real. We'll verify your business, usually within 1 business day.</p></div>
    <form class="stack-lg" id="ob-form" novalidate>${townList}
      <div class="field"><label for="ob-shop">Business name</label><input id="ob-shop" autocomplete="organization" maxlength="100" required></div>
      <div class="two"><div class="field"><label for="ob-town">Town</label><input id="ob-town" list="towns" maxlength="60" value="${esc(S.me.town)}" required></div>
      <div class="field"><label for="ob-phone">Business phone</label><input id="ob-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" required></div></div>
      <div class="field"><label for="ob-lic">State contractor license number <span class="muted">(if you have one)</span></label><input id="ob-lic" maxlength="60"></div>
      ${contactPicker('ob', [], 'either', 'the shop')}
      ${programQs('ob')}
      <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Create my shop</button>
    </form><button type="button" class="btn ghost block" data-act="sign-out">Sign out</button>`;
  }
  if (role === 'shop') {
    return `<div class="stack"><p class="label">${esc(api.session.user.email)}</p><h1 class="h1">Set up your shop</h1>
    <p class="muted small">We check every shop before it can post jobs, so learners know you're real. We'll verify your business, usually within 1 business day.</p></div>${pick}
    <form class="stack-lg" id="ob-form" novalidate>${townList}
      <div class="field"><label for="ob-name">Your name</label><input id="ob-name" autocomplete="name" maxlength="80" required></div>
      <div class="field"><label for="ob-shop">Business name</label><input id="ob-shop" autocomplete="organization" maxlength="100" required></div>
      <div class="two"><div class="field"><label for="ob-town">Town</label><input id="ob-town" list="towns" maxlength="60" required></div>
      <div class="field"><label for="ob-phone">Business phone</label><input id="ob-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" required></div></div>
      <div class="field"><label for="ob-lic">State contractor license number <span class="muted">(if you have one)</span></label><input id="ob-lic" maxlength="60"></div>
      ${contactPicker('ob', [], 'either', 'the shop')}
      ${programQs('ob')}
      ${adult}${legal}
      <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Saving…' : 'Create my shop'}</button>
    </form><button type="button" class="btn ghost block" data-act="sign-out">Sign out</button>`;
  }
  return `<div class="stack"><p class="label">${esc(api.session.user.email)}</p><h1 class="h1">Tell shops about you</h1>
  <p class="muted small">Shops only see this after you apply to one of their jobs.</p></div>${pick}
  <form class="stack-lg" id="ob-form" novalidate>${townList}
    <div class="field"><label for="ob-name">Your name</label><input id="ob-name" autocomplete="name" maxlength="80" required></div>
    <div class="two"><div class="field"><label for="ob-town">Town</label><input id="ob-town" list="towns" maxlength="60" required></div>
    <div class="field"><label for="ob-phone">Phone <span class="muted">(so shops can reach you)</span></label><input id="ob-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30"></div></div>
    ${contactPicker('ob', [], 'either')}
    <div class="field"><label>Trades you're interested in</label>${tradeChecks('ob-trade')}</div>
    <div class="stack">
      <label class="row small" style="font-weight:600"><input type="checkbox" id="ob-lic" style="accent-color:var(--accent);width:20px;height:20px;flex:none"> I have a driver's license</label>
      <label class="row small" style="font-weight:600"><input type="checkbox" id="ob-vet" style="accent-color:var(--accent);width:20px;height:20px;flex:none"> I'm a veteran</label>
    </div>
    <div class="field"><label for="ob-tools">Tools you have <span class="muted">(optional)</span></label><input id="ob-tools" maxlength="120" placeholder="Basic hand tools"></div>
    <div class="field"><label for="ob-about">About you <span class="muted">(optional)</span></label><textarea id="ob-about" maxlength="600" placeholder="Work you've done, what you want to learn"></textarea></div>
    ${adult}${legal}
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Saving…' : 'Create my profile'}</button>
  </form><button type="button" class="btn ghost block" data-act="sign-out">Sign out</button>`;
}

/* ---------------- learner screens -------------------------------------- */
function jobCard(j) {
  const sh = S.shops[j.shop_id] || {};
  const app = S.myApps.find(a => a.job_id === j.id);
  return `<button type="button" class="tap job" data-act="open-job" data-id="${esc(j.id)}">
    <div class="job-top"><div class="grow"><h3>${esc(j.title)}</h3><p class="small muted">${esc(sh.name || 'Shop')} · ${esc(j.town)}</p></div><span class="pay">${esc(j.pay)}</span></div>
    <div class="chips" style="margin-top:10px"><span class="chip">${TRADES[j.trade].name}</span>${j.gi_bill ? '<span class="chip gi">GI Bill eligible</span>' : ''}${progChips(sh)}${app ? statusChip(app.status) : `<span class="chip">${ago(j.created_at)}</span>`}${!j.is_open ? '<span class="chip">Closed</span>' : ''}</div>
  </button>`;
}
function learnerHome() {
  const first = esc(String(S.me.full_name).split(' ')[0]);
  let hero;
  if (S.ap) {
    const t = TRADES[S.ap.trade], done = apDone(S.ap, S.hours), pend = pendingFor(S.ap, S.hours).reduce((a, h) => a + Number(h.hours), 0);
    const sh = S.shops[S.ap.shop_id];
    hero = `<section class="hero">
      <p class="label">Your ${t.name} apprenticeship${sh ? ' · ' + esc(sh.name) : ''}</p>
      <div class="between"><div><span class="num">${num(done)}</span> <span style="color:var(--bar-muted)">of ${num(S.ap.goal_hours)} hrs</span></div>${pend ? `<span class="chip wait">${num(pend)} hrs waiting</span>` : ''}</div>
      ${tape(done, S.ap.goal_hours)}
      <div class="row wrap"><button type="button" class="btn sm" data-act="tab" data-v="hours">Log today's hours</button></div></section>`;
  } else {
    hero = `<section class="hero"><p class="label">Get started</p>
      <p style="font-size:17px">Apply to a paid helper job. When a shop hires you, your hours and skills get tracked here toward your license.</p>
      <div class="row wrap"><button type="button" class="btn sm" data-act="tab" data-v="jobs">Find jobs</button></div></section>`;
  }
  const open = S.jobs.filter(j => j.is_open && !S.myApps.some(a => a.job_id === j.id)).slice(0, 3);
  const apps = S.myApps.filter(a => a.status !== 'withdrawn');
  return `<div class="stack"><p class="label">Hey ${first}</p><h1 class="h1">Learn a trade.<br>Get paid while you do.</h1></div>
  ${msgCard()}${hero}
  ${apps.length ? `<section class="stack"><h2 class="h2">Your applications</h2><div class="list">${apps.map(a => { const j = S.jobs.find(x => x.id === a.job_id); return j ? jobCard(j) : ''; }).join('')}</div></section>` : ''}
  <section class="stack"><h2 class="h2">Not sure which trade?</h2>
    <button type="button" class="tap" data-act="quiz-start"><div class="between"><div class="grow"><b>Take the 1-minute trade match</b><p class="small muted">Five questions. See which trades fit you and what they pay on the coast.</p></div><span class="link">Start</span></div></button></section>
  <section class="stack"><div class="between"><h2 class="h2">Hiring near you</h2><button type="button" class="link" data-act="tab" data-v="jobs">See all</button></div>
    <div class="list">${open.length ? open.map(jobCard).join('') : '<p class="muted small">No jobs posted yet. We\'ll send you a message when one opens in your trades.</p>'}</div></section>`;
}
function learnerJobs() {
  const list = S.jobs.filter(j => j.is_open && (S.jobFilter === 'all' || j.trade === S.jobFilter) && (!S.vetOnly || j.gi_bill));
  const f = [['all', 'All'], ...KEYS.map(k => [k, TRADES[k].name])];
  return `<div class="stack"><h1 class="h1">Find jobs</h1><p class="muted small">Paid helper and apprentice jobs from shops we've checked out.</p></div>
  <div class="filter" role="group" aria-label="Trade">${f.map(([k, n]) => `<button type="button" data-act="jf" data-v="${k}" aria-pressed="${S.jobFilter === k}">${n}</button>`).join('')}</div>
  <label class="row small" style="font-weight:600"><input type="checkbox" id="vet-only" data-act="vet" ${S.vetOnly ? 'checked' : ''} style="accent-color:var(--accent);width:18px;height:18px"> Veterans: show GI Bill eligible only</label>
  <div class="list">${list.length ? list.map(jobCard).join('') : `<p class="muted">${S.jobs.some(j => j.is_open) ? 'No jobs match. Try another trade.' : 'No jobs posted yet. We\'ll send you a message when one opens in your trades.'}</p>`}</div>`;
}
function jobDetail(id) {
  const j = S.jobs.find(x => x.id === id);
  if (!j) return `${back('Jobs')}<p class="muted">This job isn't available anymore.</p>`;
  const sh = S.shops[j.shop_id] || {}, t = TRADES[j.trade];
  const app = S.myApps.find(a => a.job_id === j.id);
  let action;
  if (!app && j.is_open) action = `<button type="button" class="btn block" data-act="apply" data-id="${esc(j.id)}" ${S.busy ? 'disabled' : ''}>Apply with my profile</button>`;
  else if (!app) action = '<p class="note">This job is closed.</p>';
  else {
    const msg = {
      applied: `Applied ${ago(app.created_at).toLowerCase()}. ${esc(sh.name || 'The shop')} can see your profile now.`,
      invited: `${esc(sh.name || 'The shop')} wants to interview you. They'll reach out${S.me.phone ? ' at ' + esc(S.me.phone) : ''}, or you can contact them below.`,
      hired: 'You got the job. Your hours will show up under My hours once the shop sets up tracking.',
      declined: `${esc(sh.name || 'The shop')} went with someone else this time.`,
      withdrawn: 'You withdrew this application.'
    }[app.status];
    action = `<div class="card stack"><div>${statusChip(app.status)}</div><p>${msg}</p>
      ${['invited', 'hired'].includes(app.status) ? contactBox(sh.phone, sh.contact_times, sh.contact_method, 'Reach ' + esc(sh.name || 'the shop')) : ''}
      ${app.status === 'invited' && !S.me.phone ? '<button type="button" class="link" data-act="account">Add your phone number</button>' : ''}
      ${['applied', 'invited'].includes(app.status) ? `<button type="button" class="btn ghost sm" data-act="withdraw" data-id="${esc(app.id)}">Withdraw application</button>` : ''}</div>`;
  }
  return `${back('Jobs')}
  <div class="stack"><div class="chips"><span class="chip">${t.name}</span>${j.gi_bill ? '<span class="chip gi">GI Bill eligible</span>' : ''}${progChips(S.shops[j.shop_id])}</div>
  <h1 class="h1">${esc(j.title)}</h1><p class="muted">${esc(sh.name || 'Shop')} · ${esc(j.town)}</p></div>
  <div class="card stack">
    <div class="between"><span class="label">Pay</span><span class="pay">${esc(j.pay)}</span></div>
    ${j.hours ? `<div class="between"><span class="label">Hours</span><span class="small">${esc(j.hours)}</span></div>` : ''}
    <div class="between"><span class="label">Posted</span><span class="small">${ago(j.created_at)}</span></div>
  </div>
  ${j.teach && j.teach.length ? `<section class="stack"><h2 class="h2">What they'll teach you</h2><div class="stack">${j.teach.map(x => `<div class="row"><span class="box on">${ICON.check}</span><span>${esc(x)}</span></div>`).join('')}</div></section>` : ''}
  ${j.needs ? `<section class="stack"><h2 class="h2">What you need</h2><p>${esc(j.needs)}</p></section>` : ''}
  ${j.gi_bill ? '<p class="note">This shop says it runs an approved apprenticeship. Veterans using the GI Bill may get a monthly housing allowance on top of pay. Check with the VA to confirm.</p>' : ''}
  <section class="stack"><h2 class="h2">Where this trade goes</h2><p class="small">${t.path}</p><div class="two"><div class="card"><p class="label">Starting</p><p class="pay">${t.start}</p></div><div class="card"><p class="label">Experienced</p><p class="pay">${t.top}</p></div></div><p class="small muted">Typical Gulf Coast pay ranges. Every shop sets its own pay.</p></section>
  ${action}
  <div class="row wrap" style="justify-content:center">
    <button type="button" class="link" data-act="report" data-job="${esc(j.id)}" data-user="${esc(sh.owner_id || '')}">Report this job</button>
    ${sh.owner_id ? `<button type="button" class="link" data-act="block" data-user="${esc(sh.owner_id)}" data-name="${esc(sh.name)}">Block this shop</button>` : ''}
  </div>`;
}
function learnerHours() {
  if (!S.ap) {
    return `<div class="stack"><h1 class="h1">My hours</h1></div>
    <div class="card stack"><p>Once a shop hires you, you'll log the hours you work here and your shop approves them. Approved hours count toward your license.</p>
    <button type="button" class="btn sm" data-act="tab" data-v="jobs">Find jobs</button></div>`;
  }
  const t = TRADES[S.ap.trade], done = apDone(S.ap, S.hours), sk = S.skills.filter(s => s.signed_off_at).length;
  const pend = S.hours.filter(h => h.status === 'pending').length;
  return `<div class="stack"><h1 class="h1">My hours</h1><p class="muted small">Your shop approves each entry. Approved hours count toward your license.</p></div>
  <section class="card stack"><div class="between"><span class="label">${t.name} hours approved</span><span class="pay">${num(done)} / ${num(S.ap.goal_hours)}</span></div>${tape(done, S.ap.goal_hours)}
  ${Number(S.ap.prior_hours) ? `<p class="small muted">Includes ${num(S.ap.prior_hours)} hours from before TradeStart.</p>` : ''}</section>
  <form class="card stack" id="log-form" novalidate>
    <h2 class="h2">Log hours</h2>
    <div class="two"><div class="field"><label for="lg-date">Day</label><input id="lg-date" type="date" value="${today()}" max="${today()}"></div>
    <div class="field"><label for="lg-hrs">Hours</label><input id="lg-hrs" type="number" min="0.5" max="16" step="0.5" inputmode="decimal" placeholder="8"></div></div>
    <div class="field"><label for="lg-what">What did you work on?</label><input id="lg-what" maxlength="300" placeholder="Service calls, changed a blower motor"></div>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Send to my shop</button>
  </form>
  <section class="card"><div class="between" style="margin-bottom:4px"><h2 class="h2">Log</h2>${pend ? `<span class="chip wait">${pend} waiting for approval</span>` : ''}</div>
    ${S.hours.length ? S.hours.map(e => `<div class="entry"><span class="d">${fmtDate(e.work_date)}</span><div><p class="small">${esc(e.description)}</p><div class="row wrap" style="margin-top:6px">${hourChip(e.status)}${e.status === 'pending' ? `<button type="button" class="link" data-act="del-hours" data-id="${esc(e.id)}">Delete</button>` : ''}</div></div><span class="h">${num(e.hours)}</span></div>`).join('') : '<p class="muted small" style="padding:8px 0">No hours logged yet.</p>'}
  </section>
  <section class="card"><div class="between" style="margin-bottom:4px"><h2 class="h2">Skills checklist</h2><span class="pay">${sk}/${S.skills.length}</span></div>
    ${S.skills.length ? S.skills.map(s => `<div class="skill"><span class="box ${s.signed_off_at ? 'on' : ''}">${s.signed_off_at ? ICON.check : ''}</span><div><p>${esc(s.name)}</p><p class="small muted">${s.signed_off_at ? 'Approved' + (s.signed_by ? ' by ' + esc(s.signed_by) : '') + ' · ' + fmtDate(s.signed_off_at) : 'Not yet'}</p></div></div>`).join('') : '<p class="muted small" style="padding:8px 0">Your shop hasn\'t added skills yet.</p>'}
  </section>`;
}
function learnerLearn() {
  return `<div class="stack"><h1 class="h1">Day in the life</h1><p class="muted small">What the work and pay are really like in each trade.</p></div>
  <div class="list">${STORIES.map(s => `<article class="card stack"><div class="chips"><span class="chip">${TRADES[s.trade].name}</span></div><h3 style="font-size:17px">${esc(s.title)}</h3><p class="small muted">${esc(s.who)}</p><p class="small">${esc(s.text)}</p></article>`).join('')}</div>
  <section class="card stack"><h2 class="h2">Want classes too?</h2><p class="small">Mississippi Gulf Coast Community College and local training programs offer HVAC, electrical, welding, automotive and more. Many shops will work around class schedules.</p></section>
  <p class="demo">Stories are examples of typical work in each trade.</p>`;
}
function quizView() {
  if (S.quizDone) return quizResults();
  const i = S.quiz.i, q = Q[i];
  return `${back('Back')}<div class="steps">${Q.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
  <p class="label">Question ${i + 1} of ${Q.length}</p><h1 class="h1">${esc(q.q)}</h1>
  <div class="stack">${q.o.map((o, k) => `<button type="button" class="opt" data-act="answer" data-v="${k}">${esc(o[0])}</button>`).join('')}</div>`;
}
function quizResults() {
  const sc = KEYS.map(() => 0);
  S.quiz.a.forEach((k, i) => Q[i].o[k][1].forEach((w, t) => { sc[t] += w; }));
  const mx = Math.max(...sc), mn = Math.min(...sc);
  const res = KEYS.map((k, t) => ({ k, p: Math.round(52 + 46 * ((sc[t] - mn) / ((mx - mn) || 1))) })).sort((a, b) => b.p - a.p).slice(0, 3);
  const top = TRADES[res[0].k];
  return `${back('Home')}
  <div class="stack"><p class="label">Your best match</p><h1 class="h1">${top.full}</h1><p>${top.blurb}</p></div>
  <section class="card stack-lg">${res.map(r => `<div class="match"><b>${TRADES[r.k].full}</b><span class="pay">${r.p}%</span><div class="bar"><b style="width:${r.p}%"></b></div><span class="small muted" style="grid-column:1/-1">Starts ${TRADES[r.k].start} · experienced ${TRADES[r.k].top}</span></div>`).join('')}</section>
  <section class="stack"><h2 class="h2">How you get there</h2><p class="small">${top.path}</p></section>
  <button type="button" class="btn block" data-act="jobs-for" data-v="${res[0].k}">See ${top.name} openings</button>
  <button type="button" class="btn block ghost" data-act="quiz-start">Retake</button>
  <p class="demo">Typical Gulf Coast pay ranges. Every shop sets its own pay.</p>`;
}

/* ---------------- shop screens ----------------------------------------- */
function verifyBanner() {
  if (!S.shop || S.shop.verified) return '';
  if (S.shop.rejected) {
    return `<div class="card stack" style="border-color:var(--accent)"><span class="chip hot" style="align-self:flex-start">We couldn't verify your business</span>
    <p class="small">We weren't able to confirm your business from public records. Email <span class="sel">${esc(CFG.support)}</span> with your business registration or contractor license and we'll take another look.</p></div>`;
  }
  return `<div class="card stack" style="border-color:var(--wait)"><span class="chip wait" style="align-self:flex-start">Checking your business</span>
  <p class="small">TradeStart verifies every shop before it can post jobs, so learners know you're real. We'll verify your business, usually within 1 business day. You can look around in the meantime.</p></div>`;
}
const learnerName = id => (S.people[id] && S.people[id].full_name) || 'Learner';
function shopHome() {
  const openJobs = S.myJobs.filter(j => j.is_open).length;
  const newApps = S.apps.filter(a => a.status === 'applied');
  const pend = S.allHours.filter(h => h.status === 'pending');
  const jobTitle = id => (S.myJobs.find(j => j.id === id) || {}).title || 'a job';
  return `<div class="stack"><p class="label">${esc(S.shop.name)} · ${esc(S.shop.town)}</p><h1 class="h1">Find your next good hand.</h1></div>
  ${msgCard()}${verifyBanner()}
  <div class="stats">
    <div class="stat"><p class="label">Open jobs</p><span class="num">${openJobs}</span></div>
    <div class="stat"><p class="label">New people</p><span class="num">${newApps.length}</span></div>
    <div class="stat"><p class="label">To approve</p><span class="num">${pend.length}</span></div>
  </div>
  ${pend.length ? `<button type="button" class="tap" data-act="tab" data-v="sign"><div class="between"><div class="grow"><b>${num(pend.reduce((a, h) => a + Number(h.hours), 0))} hours waiting for your approval</b><p class="small muted">Approve them so they count toward your apprentices' licenses.</p></div><span class="link">Review</span></div></button>` : ''}
  <section class="stack"><div class="between"><h2 class="h2">New applicants</h2><button type="button" class="link" data-act="tab" data-v="people">See all</button></div>
  <div class="list">${newApps.length ? newApps.slice(0, 3).map(a => personCard(a, jobTitle(a.job_id))).join('') : '<p class="muted small">No new applicants yet.</p>'}</div></section>
  <section class="stack"><div class="between"><h2 class="h2">Your jobs</h2><button type="button" class="link" data-act="tab" data-v="post">Post new</button></div>
  <div class="list">${S.myJobs.length ? S.myJobs.map(j => `<div class="card job"><div class="job-top"><div class="grow"><h3>${esc(j.title)}</h3><p class="small muted">${esc(j.town)} · ${ago(j.created_at)}</p></div><span class="pay">${esc(j.pay)}</span></div><div class="chips" style="margin-top:8px">${j.is_open ? '<span class="chip ok">Open</span>' : '<span class="chip">Closed</span>'}<span class="chip">${S.apps.filter(a => a.job_id === j.id && a.status !== 'withdrawn').length} applied</span></div></div>`).join('') : `<p class="muted small">${S.shop.verified ? 'No jobs yet. Post your first one.' : 'You can post jobs once your shop is verified.'}</p>`}</div></section>`;
}
function personCard(a, jobTitle) {
  const p = S.people[a.learner_id] || {};
  return `<button type="button" class="tap" data-act="open-person" data-id="${esc(a.id)}"><div class="row"><span class="av">${esc(initials(p.full_name))}</span><div class="grow"><div class="between"><b>${esc(p.full_name || 'Learner')}</b>${a.status === 'applied' ? '<span class="chip hot">New</span>' : statusChip(a.status)}</div><p class="small muted">${esc(p.town || '')} · applied for ${esc(jobTitle)}</p></div></div>
  <div class="chips" style="margin-top:10px">${(p.trades || []).map(t => `<span class="chip">${TRADES[t] ? TRADES[t].name : esc(t)}</span>`).join('')}${p.is_veteran ? '<span class="chip gi">Veteran</span>' : ''}</div></button>`;
}
function shopPeople() {
  const jobTitle = id => (S.myJobs.find(j => j.id === id) || {}).title || 'a job';
  const visible = S.apps.filter(a => a.status !== 'withdrawn');
  return `<div class="stack"><h1 class="h1">Applicants</h1><p class="muted small">People who applied to your jobs. You only see someone after they apply.</p></div>
  <div class="list">${visible.length ? visible.map(a => personCard(a, jobTitle(a.job_id))).join('') : '<p class="muted">No one has applied yet. Applicants show up here.</p>'}</div>`;
}
function personDetail(appId) {
  const a = S.apps.find(x => x.id === appId);
  if (!a) return `${back('Applicants')}<p class="muted">This application isn't available anymore.</p>`;
  const p = S.people[a.learner_id] || {}, j = S.myJobs.find(x => x.id === a.job_id) || {};
  const hasAp = S.aps.some(ap => ap.learner_id === a.learner_id && ap.trade === j.trade);
  let actions = '';
  if (a.status === 'applied') actions = `<button type="button" class="btn block" data-act="app-status" data-id="${esc(a.id)}" data-v="invited">Invite to interview</button><button type="button" class="btn block ghost" data-act="app-status" data-id="${esc(a.id)}" data-v="declined">Not a fit right now</button>`;
  else if (a.status === 'invited') actions = `<button type="button" class="btn block" data-act="app-status" data-id="${esc(a.id)}" data-v="hired">Mark as hired</button><button type="button" class="btn block ghost" data-act="app-status" data-id="${esc(a.id)}" data-v="declined">Not a fit</button>`;
  else if (a.status === 'hired' && !hasAp) actions = `<form class="card stack" id="ap-form" data-learner="${esc(a.learner_id)}" data-trade="${esc(j.trade)}" novalidate>
      <h2 class="h2">Start tracking hours</h2><p class="small muted">${esc(p.full_name || 'Your apprentice')} logs hours, you sign them off. We'll add a starter ${TRADES[j.trade] ? TRADES[j.trade].name : ''} skills checklist you can change.</p>
      <div class="two"><div class="field"><label for="ap-prior">Hours they already have</label><input id="ap-prior" type="number" min="0" max="20000" step="1" inputmode="numeric" value="0"></div>
      <div class="field"><label for="ap-goal">Goal hours</label><input id="ap-goal" type="number" min="100" max="20000" step="100" inputmode="numeric" value="${TRADES[j.trade] ? TRADES[j.trade].goal : 4000}"></div></div>
      <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Start tracking</button></form>`;
  else if (a.status === 'hired') actions = '<p class="note">Hours tracking is set up. Find it under Sign off.</p>';
  return `${back('Applicants')}
  <div class="row"><span class="av" style="width:58px;height:58px;font-size:18px">${esc(initials(p.full_name))}</span><div class="grow"><h1 class="h1" style="font-size:28px">${esc(p.full_name || 'Learner')}</h1><p class="muted">${esc(p.town || '')}</p></div></div>
  <div class="chips">${statusChip(a.status)}${(p.trades || []).map(t => `<span class="chip">${TRADES[t] ? TRADES[t].name : esc(t)}</span>`).join('')}${p.is_veteran ? '<span class="chip gi">Veteran</span>' : ''}</div>
  <section class="card stack">
    <div class="between"><span class="label">Applied for</span><span class="small">${esc(j.title || '')}</span></div>
    ${p.phone ? '' : '<div class="between"><span class="label">Phone</span><span class="small muted">Not added</span></div>'}
    <div class="between"><span class="label">Driver's license</span><span class="small">${p.has_license ? 'Yes' : 'No'}</span></div>
    ${p.tools ? `<div class="between"><span class="label">Tools</span><span class="small">${esc(p.tools)}</span></div>` : ''}
  </section>
  ${['withdrawn', 'declined'].includes(a.status) ? '' : contactBox(p.phone, p.contact_times, p.contact_method, 'Reach ' + esc((p.full_name || 'them').split(' ')[0]))}
  ${p.about ? `<section class="stack"><h2 class="h2">About</h2><p>${esc(p.about)}</p></section>` : ''}
  ${actions}
  <div class="row wrap" style="justify-content:center">
    <button type="button" class="link" data-act="report" data-user="${esc(a.learner_id)}">Report this person</button>
    <button type="button" class="link" data-act="block" data-user="${esc(a.learner_id)}" data-name="${esc(p.full_name || 'this person')}">Block</button>
  </div>`;
}
function shopPost() {
  const mine = S.myJobs.length ? `<section class="stack"><h2 class="h2">Your jobs</h2>${S.myJobs.map(j => `<div class="card job"><div class="job-top"><div class="grow"><h3>${esc(j.title)}</h3><p class="small muted">${esc(j.town)} · ${esc(j.pay)}</p></div>${j.is_open ? '<span class="chip ok">Open</span>' : '<span class="chip">Closed</span>'}</div>
    <div class="row" style="margin-top:8px"><button type="button" class="btn ghost sm" data-act="toggle-job" data-id="${esc(j.id)}">${j.is_open ? 'Close this job' : 'Reopen'}</button></div></div>`).join('')}</section>` : '';
  if (!S.shop.verified) return `<div class="stack"><h1 class="h1">Post a job</h1></div>${verifyBanner()}${mine}`;
  return `<div class="stack"><h1 class="h1">Post a job</h1><p class="muted small">Takes about two minutes. Learners see it right away.</p></div>
  <form class="stack-lg" id="post-form" novalidate>${townList}
    <div class="field"><label for="p-title">Job title</label><input id="p-title" maxlength="100" placeholder="HVAC Service Helper"></div>
    <div class="two"><div class="field"><label for="p-trade">Trade</label><select id="p-trade">${KEYS.map(k => `<option value="${k}">${TRADES[k].name}</option>`).join('')}</select></div>
    <div class="field"><label for="p-pay">Pay</label><input id="p-pay" maxlength="40" placeholder="$16/hr"></div></div>
    <div class="two"><div class="field"><label for="p-town">Town</label><input id="p-town" list="towns" maxlength="60" value="${esc(S.shop.town)}"></div>
    <div class="field"><label for="p-hours">Hours</label><select id="p-hours"><option value="Full time">Full time</option><option value="Part time">Part time</option><option value="week">Hours per week</option></select></div></div>
    <div class="field" id="p-wk-f" hidden><label for="p-wk">Hours per week</label><input id="p-wk" type="number" min="1" max="60" step="1" inputmode="numeric" placeholder="25"></div>
    <div class="field"><label for="p-teach">What you'll teach <span class="muted">(one per line)</span></label><textarea id="p-teach" maxlength="600" placeholder="Service calls&#10;Installs&#10;EPA 608 prep"></textarea></div>
    <div class="field"><label for="p-need">What they need</label><input id="p-need" maxlength="300" placeholder="Driver's license, OK working in attics"></div>
    ${S.shop.va_program === 'approved' ? '<label class="row small" style="font-weight:600"><input type="checkbox" id="p-gi" checked style="accent-color:var(--accent);width:20px;height:20px;flex:none"> This job is part of our VA-approved apprenticeship (GI Bill eligible)</label>' : ''}
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Post opening</button>
  </form>${mine}`;
}
function shopSign() {
  if (!S.aps.length) return `<div class="stack"><h1 class="h1">Approve hours</h1></div><div class="card"><p>When you hire someone through TradeStart, start tracking their hours from their applicant page. Their hours and skills show up here for you to approve.</p></div>`;
  return `<div class="stack"><h1 class="h1">Approve hours</h1><p class="muted small">Approve your apprentices' hours and skills. Approved hours count toward their license.</p></div>
  ${S.aps.map(ap => {
    const p = S.people[ap.learner_id] || {}, pend = pendingFor(ap, S.allHours), sk = S.allSkills.filter(s => s.apprenticeship_id === ap.id), done = apDone(ap, S.allHours);
    return `<section class="card stack">
      <div class="row"><span class="av">${esc(initials(p.full_name))}</span><div class="grow"><b>${esc(p.full_name || 'Apprentice')}</b><p class="small muted">${TRADES[ap.trade].name} · ${num(done)} of ${num(ap.goal_hours)} hrs approved</p></div></div>
      ${tape(done, ap.goal_hours)}
      <h3 class="label" style="margin-top:6px">Hours waiting</h3>
      ${pend.length ? pend.map(e => `<div class="entry"><span class="d">${fmtDate(e.work_date)}</span><div><p class="small">${esc(e.description)}</p><div class="row wrap" style="margin-top:8px"><button type="button" class="btn sm" data-act="hours-status" data-id="${esc(e.id)}" data-v="approved">Approve</button><button type="button" class="btn ghost sm" data-act="hours-status" data-id="${esc(e.id)}" data-v="questioned">Ask about it</button></div></div><span class="h">${num(e.hours)}</span></div>`).join('') : '<p class="muted small">All caught up.</p>'}
      <h3 class="label" style="margin-top:6px">Skills</h3>
      ${sk.map(s => `<div class="skill"><span class="box ${s.signed_off_at ? 'on' : ''}">${s.signed_off_at ? ICON.check : ''}</span><div class="grow"><p>${esc(s.name)}</p>${s.signed_off_at ? `<p class="small muted">Approved${s.signed_by ? ' by ' + esc(s.signed_by) : ''} · ${fmtDate(s.signed_off_at)}</p>` : ''}</div>${s.signed_off_at ? '' : `<button type="button" class="btn ghost sm" data-act="skill-sign" data-id="${esc(s.id)}">Approve</button>`}</div>`).join('')}
      <form class="row add-skill" data-ap="${esc(ap.id)}" novalidate><input class="grow" id="sk-${esc(ap.id)}" maxlength="120" placeholder="Add a skill" aria-label="New skill for ${esc(p.full_name || 'apprentice')}"><button class="btn ghost sm" type="submit">Add</button></form>
    </section>`;
  }).join('')}`;
}

/* ---------------- messages --------------------------------------------- */
function msgCard() {
  const n = unread();
  return n ? `<button type="button" class="tap msg-card" data-act="tab" data-v="msgs"><div class="between"><div class="row">${ICON.msgs}<b>${n} new message${n === 1 ? '' : 's'}</b></div><span class="link">Open</span></div></button>` : '';
}
function messagesView() {
  const learner = S.me.role === 'learner';
  const empty = learner
    ? (S.me.trades && S.me.trades.length ? 'No messages yet. We\'ll let you know here when a shop posts a job in your trades or answers your application.'
                                         : 'No messages yet. Pick the trades you want under Account and we\'ll tell you when a shop posts a job in them.')
    : 'No messages yet. We\'ll let you know here when someone applies or logs hours.';
  return `<div class="stack"><h1 class="h1">Messages</h1><p class="muted small">${learner ? 'New jobs in your trades and updates on your applications.' : 'New applicants and updates from your crew.'}${S.me.email_updates === false ? '' : ' We email you a copy too.'}</p></div>
  <div class="list">${S.notes.length ? S.notes.map(n => `<button type="button" class="tap note-item" data-act="open-note" data-id="${esc(n.id)}"><div class="row" style="align-items:flex-start">
      <span class="udot ${S.newNotes.includes(n.id) ? 'on' : ''}" aria-hidden="true"></span>
      <div class="grow"><div class="between"><b>${esc(n.title)}</b>${S.newNotes.includes(n.id) ? '<span class="chip hot">New</span>' : ''}</div><p class="small">${esc(n.body)}</p><p class="small muted">${ago(n.created_at)}</p></div></div></button>`).join('')
    : `<div class="card"><p class="small">${empty}</p></div>`}</div>`;
}
// Opening Messages marks everything read (the "New" tags stay until they leave).
async function markNotesRead() {
  const ids = S.notes.filter(n => !n.read_at).map(n => n.id);
  if (S.notes.some(n => ids.includes(n.id) && /hired|hours_approved/.test(n.kind))) setTimeout(maybeAskReview, 2500);
  S.newNotes = ids;
  if (!ids.length) return;
  const at = new Date().toISOString();
  S.notes.forEach(n => { if (!n.read_at) n.read_at = at; });
  try { await api.update('notifications?id=' + inList(ids), { read_at: at }); } catch (e) { /* shows as new again next time */ }
}
function openNote(n) {
  const learner = S.me.role === 'learner';
  S.sub = null;
  if (learner) {
    if (n.job_id && S.jobs.some(j => j.id === n.job_id) && /job_|invited|hired|declined/.test(n.kind)) { S.sub = { t: 'job', id: n.job_id }; return; }
    S.tab = /hours|tracking/.test(n.kind) ? 'hours' : 'jobs';
  } else {
    if (n.app_id && S.apps.some(a => a.id === n.app_id) && /applied|withdrawn/.test(n.kind)) { S.sub = { t: 'person', id: n.app_id }; return; }
    S.tab = n.kind === 'hours_logged' ? 'sign' : n.kind === 'verified' ? 'post' : /applied|withdrawn/.test(n.kind) ? 'people' : 'home';
  }
}

/* ---------------- two-factor setup ------------------------------------- */
function twoFactorView(sub) {
  const f = sub.f || {}, t = f.totp || {};
  return `${back('Account', 'account')}
  <div class="stack"><h1 class="h1">Turn on two-factor login</h1>
  <p class="muted">When you sign in, you'll also enter a code from an app on your phone. Someone who learns your password still can't get in.</p></div>
  <ol class="steps">
    <li><b>Get an authenticator app.</b> <span class="small">Google Authenticator or Microsoft Authenticator (both free), or the Passwords app that comes on iPhone.</span></li>
    <li><b>Add TradeStart to it.</b>
      <div class="stack" style="margin-top:8px">
        ${t.uri ? `<a class="btn sm" href="${esc(t.uri)}">Add to my authenticator app</a>` : ''}
        ${t.qr_code ? `<div class="qr"><img src="${esc(t.qr_code)}" alt="Setup QR code" width="180" height="180"><p class="small muted">Or scan this from another device.</p></div>` : ''}
        ${t.secret ? `<p class="small">Or type this setup key: <span class="key sel">${esc(t.secret)}</span> <button type="button" class="link" data-act="copy" data-v="${esc(t.secret)}">Copy</button></p>` : ''}
      </div></li>
    <li><b>Enter the 6-digit code it shows.</b>
      <form class="stack" id="tf-form" novalidate style="margin-top:8px">
        <div class="field"><label for="tf-code" class="vh">6-digit code</label><input id="tf-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*"></div>
        <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Turn on</button>
      </form></li>
  </ol>`;
}

function feedbackView() {
  const kinds = [['bug', 'Something isn\'t working'], ['idea', 'An idea or request'], ['other', 'Something else']];
  return `${back('Account', 'account')}
  <div class="stack"><h1 class="h1">Send feedback</h1><p class="muted">It goes straight to the TradeStart team. We'll reply to ${esc(api.session.user.email)} if we need more detail.</p></div>
  <form class="stack-lg" id="fb-form" novalidate>
    <fieldset class="prog"><legend>What's it about?</legend><div class="stack">${kinds.map(([v, l], i) => `<label class="row small" style="font-weight:600"><input type="radio" name="fb-kind" value="${v}" ${i === 0 ? 'checked' : ''} style="accent-color:var(--accent);width:20px;height:20px;flex:none"> ${l}</label>`).join('')}</div></fieldset>
    <div class="field"><label for="fb-msg">Tell us more</label><textarea id="fb-msg" maxlength="2000" placeholder="What happened, or what would make TradeStart better?"></textarea></div>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Send</button>
  </form>`;
}

/* ---------------- shared screens: report, account, delete -------------- */
function reportView(sub) {
  return `${back('Back')}
  <div class="stack"><h1 class="h1">Report</h1><p class="muted small">Tell us what's wrong. Reports go to the TradeStart team, not the person you're reporting.</p></div>
  <form class="stack-lg" id="report-form" novalidate>
    <div class="stack">${REASONS.map(([k, n], i) => `<label class="opt row" style="font-weight:600"><input type="radio" name="reason" value="${k}" ${i === 0 ? 'checked' : ''} style="accent-color:var(--accent);width:18px;height:18px;flex:none"> ${n}</label>`).join('')}</div>
    <div class="field"><label for="rp-details">Details <span class="muted">(optional)</span></label><textarea id="rp-details" maxlength="1000"></textarea></div>
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Send report</button>
    <p class="small muted">If someone is in danger, call 911.</p>
  </form>`;
}
function blockConfirm(sub) {
  return `${back('Back')}
  <div class="stack"><h1 class="h1">Block ${esc(sub.name)}?</h1>
  <p>${S.me.role === 'learner' ? 'You won\'t see their jobs and they won\'t see your profile or applications.' : 'They won\'t see your jobs and you won\'t see their profile or applications.'} You can unblock them from your account page.</p></div>
  <button type="button" class="btn block" data-act="block-yes" data-user="${esc(sub.user)}">Block</button>
  <button type="button" class="btn block ghost" data-act="close">Cancel</button>`;
}
function accountView() {
  const p = S.me, learner = p.role === 'learner';
  return `${back('Back')}
  <div class="stack"><h1 class="h1">Account</h1><p class="muted small">${esc(api.session.user.email)}</p></div>
  <form class="card stack-lg" id="acct-form" novalidate>${townList}
    <h2 class="h2">${learner ? 'Your profile' : 'Your shop'}</h2>
    <div class="field"><label for="ac-name">Your name</label><input id="ac-name" maxlength="80" value="${esc(p.full_name)}"></div>
    ${learner ? `<div class="two"><div class="field"><label for="ac-town">Town</label><input id="ac-town" list="towns" maxlength="60" value="${esc(p.town)}"></div>
      <div class="field"><label for="ac-phone">Phone</label><input id="ac-phone" type="tel" maxlength="30" value="${esc(p.phone || '')}"></div></div>
      ${contactPicker('ac', p.contact_times, p.contact_method)}
      <div class="field"><label>Trades you're interested in</label>${tradeChecks('ac-trade', p.trades)}</div>
      <label class="row small" style="font-weight:600"><input type="checkbox" id="ac-lic" ${p.has_license ? 'checked' : ''} style="accent-color:var(--accent);width:20px;height:20px;flex:none"> I have a driver's license</label>
      <label class="row small" style="font-weight:600"><input type="checkbox" id="ac-vet" ${p.is_veteran ? 'checked' : ''} style="accent-color:var(--accent);width:20px;height:20px;flex:none"> I'm a veteran</label>
      <div class="field"><label for="ac-tools">Tools you have</label><input id="ac-tools" maxlength="120" value="${esc(p.tools || '')}"></div>
      <div class="field"><label for="ac-about">About you</label><textarea id="ac-about" maxlength="600">${esc(p.about || '')}</textarea></div>`
    : `<div class="field"><label for="ac-shop">Business name</label><input id="ac-shop" maxlength="100" value="${esc(S.shop ? S.shop.name : '')}"></div>
      <div class="two"><div class="field"><label for="ac-town">Town</label><input id="ac-town" list="towns" maxlength="60" value="${esc(S.shop ? S.shop.town : p.town)}"></div>
      <div class="field"><label for="ac-phone">Business phone</label><input id="ac-phone" type="tel" maxlength="30" value="${esc(S.shop ? S.shop.phone || '' : '')}"></div></div>
      <div class="field"><label for="ac-lic">Contractor license number</label><input id="ac-lic" maxlength="60" value="${esc(S.shop ? S.shop.license_number || '' : '')}"></div>
      ${contactPicker('ac', S.shop && S.shop.contact_times, S.shop && S.shop.contact_method, 'the shop')}
      ${programQs('ac', S.shop)}`}
    <button class="btn block" type="submit" ${S.busy ? 'disabled' : ''}>Save changes</button>
  </form>
  <section class="card stack"><h2 class="h2">Sign-in &amp; security</h2>
    <form class="stack" id="pw-form" novalidate>${userHint()}
      ${pwField('pw-change', api.hasPassword() ? 'New password' : 'Create a password', 'new-password')}
      <button class="btn ghost sm" type="submit" ${S.busy ? 'disabled' : ''}>${api.hasPassword() ? 'Change password' : 'Save password'}</button>
    </form>
    <div class="between" style="margin-top:6px"><div class="grow"><b>Two-factor login</b><p class="small muted">${api.hasTwoFactor() ? 'On. You enter a code from your authenticator app when you sign in.' : 'Off. Adds a code from an authenticator app when you sign in, for extra protection.'}</p></div>${api.hasTwoFactor() ? '<span class="chip ok">On</span>' : ''}</div>
    ${api.hasTwoFactor() ? '<button type="button" class="btn ghost sm" data-act="tf-stop">Turn off two-factor</button>' : '<button type="button" class="btn ghost sm" data-act="tf-start">Turn on two-factor</button>'}
    ${NATIVE && bioInfo && bioInfo.ok ? (bioEmail() === api.session.user.email
      ? `<div class="between" style="margin-top:6px"><div class="grow"><b>${esc(bioInfo.name)} sign-in</b><p class="small muted">On for this phone.</p></div><button type="button" class="btn ghost sm" data-act="bio-off">Turn off</button></div>`
      : `<p class="small muted" style="margin-top:6px">To use ${esc(bioInfo.name)}, sign out and sign back in with your password. We'll ask then.</p>`) : ''}
  </section>
  <section class="card stack"><h2 class="h2">Notifications</h2>
    <label class="row small" style="font-weight:600"><input type="checkbox" id="ac-mail" data-act="email-toggle" ${p.email_updates === false ? '' : 'checked'} style="accent-color:var(--accent);width:20px;height:20px;flex:none"> Email me a copy of my messages</label>
    <p class="small muted">${learner ? 'You get a message when a job is posted in your trades, and when a shop answers your application.' : 'You get a message when someone applies, withdraws, or logs hours.'} Phone notifications come with the App Store and Google Play version.</p>
  </section>
  <section class="card stack"><h2 class="h2">Blocked</h2>
    ${S.blocks.length ? S.blocks.map(b => `<div class="between"><span class="small">Blocked ${fmtDate(b.created_at)}</span><button type="button" class="btn ghost sm" data-act="unblock" data-user="${esc(b.blocked_id)}">Unblock</button></div>`).join('') : '<p class="small muted">You haven\'t blocked anyone.</p>'}
  </section>
  <section class="card stack"><h2 class="h2">Help</h2>
    <p class="small">Found a problem or have an idea? We read every message.</p>
    <button type="button" class="btn ghost sm" data-act="feedback">Send feedback</button>
    <p class="small muted">Or email <span class="sel">${esc(CFG.support)}</span></p>
    <div class="row wrap"><a class="link" href="${esc(CFG.privacyUrl)}" target="_blank" rel="noopener">Privacy Policy</a><a class="link" href="${esc(CFG.termsUrl)}" target="_blank" rel="noopener">Terms</a></div>
  </section>
  <button type="button" class="btn block ghost" data-act="sign-out">Sign out</button>
  <button type="button" class="btn block ghost danger" data-act="delete-start">Delete my account</button>
  <p class="demo">TradeStart by Coastline Code LLC</p>`;
}
function deleteView() {
  return `${back('Back', 'account')}
  <div class="stack"><h1 class="h1">Delete your account?</h1>
  <p>This permanently deletes your ${S.me.role === 'learner' ? 'profile, applications, logged hours and skills' : 'shop, job posts, and the hours and skills records for your apprentices'}. It can't be undone.</p></div>
  <div class="field"><label for="del-confirm">Type DELETE to confirm</label><input id="del-confirm" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
  <button type="button" class="btn block danger-fill" data-act="delete-yes" id="del-btn" disabled>Delete my account</button>
  <button type="button" class="btn block ghost" data-act="account">Keep my account</button>`;
}

/* ---------------- shell ------------------------------------------------ */
const TABS = {
  learner: [['home', 'Home'], ['jobs', 'Find jobs'], ['hours', 'My hours'], ['learn', 'Learn'], ['msgs', 'Messages']],
  shop: [['home', 'Home'], ['post', 'Post a job'], ['people', 'Applicants'], ['sign', 'Hours'], ['msgs', 'Messages']]
};
// Keep anything the user has typed when the screen redraws in the background.
function snapshotFields() {
  const out = {}, a = document.activeElement;
  document.querySelectorAll('#view input[id], #view textarea[id], #view select[id]').forEach(el => {
    out[el.id] = { v: el.value, c: el.checked };
  });
  document.querySelectorAll('#view input[type=checkbox]:not([id]), #view input[type=radio]:not([id])').forEach((el, i) => { out['#cb' + i + el.className + el.name + el.value] = { c: el.checked }; });
  return { fields: out, focus: a && a.id && a.closest && a.closest('#view') ? { id: a.id, s: a.selectionStart, e: a.selectionEnd } : null };
}
function restoreFields(snap) {
  Object.entries(snap.fields).forEach(([id, f]) => {
    if (id.startsWith('#cb')) return;
    const el = document.getElementById(id); if (!el) return;
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = f.c; else el.value = f.v;
  });
  document.querySelectorAll('#view input[type=checkbox]:not([id]), #view input[type=radio]:not([id])').forEach((el, i) => { const f = snap.fields['#cb' + i + el.className + el.name + el.value]; if (f) el.checked = f.c; });
  if (snap.focus) { const el = document.getElementById(snap.focus.id); if (el) { el.focus(); try { el.setSelectionRange(snap.focus.s, snap.focus.e); } catch (e) { /* not a text box */ } } }
}
function render() {
  const snap = S.dirty ? snapshotFields() : null;
  try { draw(); if (snap) restoreFields(snap); syncHours(); }
  catch (e) {
    if (window.console) console.error(e);
    $('#view').innerHTML = '<div class="card stack" style="margin-top:20px"><p>Something went wrong showing this screen.</p><button type="button" class="btn" data-act="retry">Try again</button></div>';
  }
}
function syncHours() { const s = $('#p-hours'), f = $('#p-wk-f'); if (s && f) f.hidden = s.value !== 'week'; }
function draw() {
  const v = $('#view');
  const inApp = S.view === 'app';
  $('#tabs').hidden = !inApp;
  $('#acct').hidden = !inApp;
  if (S.view === 'boot') { v.innerHTML = '<p class="muted" style="padding-top:40px;text-align:center">Loading…</p>'; return; }
  if (S.loadError && api.session && !['welcome', 'login', 'email', 'code'].includes(S.view)) { v.innerHTML = `<div class="card stack" style="margin-top:20px"><p>${esc(S.loadError)}</p><button type="button" class="btn" data-act="retry">Try again</button></div>`; return; }
  if (S.view === 'welcome') { v.innerHTML = welcome(); return; }
  if (S.view === 'email') { v.innerHTML = emailStep(); return; }
  if (S.view === 'code') { v.innerHTML = codeStep(); return; }
  if (S.view === 'login') { v.innerHTML = loginStep(); return; }
  if (S.view === 'mfa') { v.innerHTML = mfaStep(); return; }
  if (S.view === 'setpw') { v.innerHTML = setPwStep(); return; }
  if (S.view === 'bio') { v.innerHTML = bioStep(); return; }
  if (S.view === 'onboard') { v.innerHTML = onboard(); return; }
  const role = S.me.role;
  $('#tabs-in').innerHTML = TABS[role].map(([k, n]) => {
    const pend = role === 'shop' ? S.allHours.filter(h => h.status === 'pending').length : 0;
    const cnt = k === 'sign' ? pend : k === 'msgs' ? unread() : 0;
    const badge = cnt ? `<span class="dot" aria-label="${cnt} new">${cnt > 9 ? '9+' : cnt}</span>` : '';
    return `<button type="button" data-act="tab" data-v="${k}" aria-current="${S.tab === k && !S.sub}">${ICON[k]}${n}${badge}</button>`;
  }).join('');
  let h;
  const sub = S.sub;
  if (sub) {
    h = { job: () => jobDetail(sub.id), quiz: quizView, person: () => personDetail(sub.id), report: () => reportView(sub), block: () => blockConfirm(sub), account: accountView, delete: deleteView, twofactor: () => twoFactorView(sub), feedback: feedbackView }[sub.t]();
  } else if (role === 'learner') {
    h = { home: learnerHome, jobs: learnerJobs, hours: learnerHours, learn: learnerLearn, msgs: messagesView }[S.tab]();
  } else {
    h = { home: shopHome, post: shopPost, people: shopPeople, sign: shopSign, msgs: messagesView }[S.tab]();
  }
  v.innerHTML = h;
}
function go(fn) { S.dirty = false; fn(); render(); window.scrollTo(0, 0); }
async function act(fn, okMsg) {
  if (S.busy) return;
  S.busy = true;
  // Lock the buttons without redrawing, so nothing typed in a form is lost.
  document.querySelectorAll('#view button').forEach(b => { b.disabled = true; });
  S.dirty = false;   // the submitted form may reset; anything typed from now on is kept
  try { await fn(); if (okMsg) toast(okMsg); }
  catch (e) { S.dirty = true; fail(e); }   // keep what they typed so they can fix it
  finally { S.busy = false; }
  if (api.session) await refresh(); else render();
}

/* ---------------- events ---------------------------------------------- */
let resendTimer;
function tickResend() {
  clearInterval(resendTimer);
  resendTimer = setInterval(() => { if (S.view !== 'code') { clearInterval(resendTimer); return; } const b = $('#resend'); if (!b) return; const w = Math.max(0, Math.ceil((S.resendAt - Date.now()) / 1000)); b.disabled = w > 0; b.textContent = w ? 'Send a new code in ' + w + 's' : 'Send a new code'; if (!w) clearInterval(resendTimer); }, 1000);
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, v = b.dataset.v, id = b.dataset.id;
  switch (a) {
    case 'vet': S.vetOnly = b.checked; render(); return;
    case 'pick': go(() => { S.pickRole = v || null; S.forgot = false; S.view = 'email'; }); setTimeout(() => { const i = $('#in-email'); if (i) i.focus(); }, 0); return;
    case 'to-welcome': go(() => { S.view = 'welcome'; }); return;
    case 'to-email': go(() => { S.view = 'email'; }); return;
    case 'resend':
      S.busy = true;
      try { const r = await api.requestCode(S.email, true); S.resendAt = (r.status === 'sent' ? r.at : Date.now()) + 60000; toast(r.status === 'sent' ? 'New code sent' : 'Wait a minute before asking for another code. The last one still works.'); } catch (err) { fail(err); }
      S.busy = false; render(); tickResend(); return;
    case 'ob-role': S.pickRole = v; render(); return;
    case 'retry': S.view = 'boot'; render(); refresh(); return;
    case 'tab':
      S.dirty = false; S.sub = null; S.tab = v; S.newNotes = [];
      if (v === 'msgs') await markNotesRead();
      render(); window.scrollTo(0, 0); refresh(); return;
    case 'open-note': { const n = S.notes.find(x => x.id === id); if (n) go(() => openNote(n)); return; }
    case 'to-login': go(() => { S.view = 'login'; S.forgot = false; S.pickRole = null; }); return;
    case 'forgot': go(() => { S.email = val('in-email').toLowerCase() || S.email; S.forgot = true; S.pickRole = null; S.view = 'email'; }); return;
    case 'code-login': go(() => { S.email = val('in-email').toLowerCase() || S.email; S.forgot = false; S.pickRole = null; S.view = 'email'; }); return;
    case 'show-pw': { const i = document.getElementById(v); if (i) { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; } return; }
    case 'skip-pw': go(() => { S.pwSkipped = true; S.view = 'app'; }); return;
    case 'copy': try { await navigator.clipboard.writeText(v); toast('Copied'); } catch (err) { toast('Press and hold the key to copy it'); } return;
    case 'tf-start': {
      S.busy = true;
      try { const f = await api.startTwoFactor(); S.busy = false; go(() => { S.sub = { t: 'twofactor', f }; }); }
      catch (err) { S.busy = false; fail(err); render(); }
      return;
    }
    case 'feedback': go(() => { S.sub = { t: 'feedback' }; }); return;
    case 'bio-signin': bioSignIn(); return;
    case 'bio-yes': {
      const p = pendingBio; pendingBio = null;
      if (p) { store.set('ts.bio-asked-' + p.email, 1); try { if (await bioSave(p.email, p.pw)) toast(((bioInfo && bioInfo.name) || 'Face ID') + ' sign-in is on'); } catch (err) { toast('Not turned on. You can try again in Account.'); } }
      go(() => { S.view = 'app'; }); return;
    }
    case 'bio-no': { if (pendingBio) store.set('ts.bio-asked-' + pendingBio.email, 1); pendingBio = null; go(() => { S.view = 'app'; }); return; }
    case 'bio-off': await bioForget(); toast('Turned off. Use your password next time.'); render(); return;
    case 'tf-stop': act(() => api.stopTwoFactor(), 'Two-factor login is off'); return;
    case 'email-toggle': act(() => api.update('profiles?id=eq.' + enc(api.session.user.id), { email_updates: b.checked }), b.checked ? 'We\'ll email you a copy of your messages' : 'Emails off. Messages still show in the app.'); return;
    case 'close': go(() => { S.sub = null; }); return;
    case 'account': go(() => { S.sub = { t: 'account' }; }); return;
    case 'open-job': go(() => { S.sub = { t: 'job', id }; }); return;
    case 'open-person': go(() => { S.sub = { t: 'person', id }; }); return;
    case 'jf': S.jobFilter = v; render(); return;
    case 'quiz-start': go(() => { S.quiz = { i: 0, a: [] }; S.quizDone = false; S.sub = { t: 'quiz' }; }); return;
    case 'answer': go(() => { S.quiz.a.push(+v); if (S.quiz.i < Q.length - 1) S.quiz.i++; else S.quizDone = true; }); return;
    case 'jobs-for': go(() => { S.jobFilter = v; S.tab = 'jobs'; S.sub = null; }); return;
    case 'apply': act(() => api.insert('applications', { job_id: id, learner_id: api.session.user.id }), 'Application sent'); return;
    case 'withdraw': act(() => api.update('applications?id=eq.' + enc(id), { status: 'withdrawn' }), 'Application withdrawn'); return;
    case 'del-hours': act(() => api.remove('hour_entries?id=eq.' + enc(id)), 'Entry deleted'); return;
    case 'app-status': if (v === 'hired') setTimeout(maybeAskReview, 2500); act(() => api.update('applications?id=eq.' + enc(id), { status: v }), { invited: 'Marked invited. Call them to set up an interview.', declined: 'Marked not a fit', hired: 'Marked hired' }[v]); return;
    case 'toggle-job': { const j = S.myJobs.find(x => x.id === id); act(() => api.update('jobs?id=eq.' + enc(id), { is_open: !j.is_open }), j.is_open ? 'Job closed' : 'Job reopened'); return; }
    case 'hours-status': act(() => api.update('hour_entries?id=eq.' + enc(id), { status: v }), v === 'approved' ? 'Hours approved' : 'Marked with a question. Talk with your apprentice.'); return;
    case 'skill-sign': act(() => api.update('skills?id=eq.' + enc(id), { signed_off_at: new Date().toISOString(), signed_by: S.me.full_name }), 'Skill approved'); return;
    case 'report': go(() => { S.sub = { t: 'report', job: b.dataset.job || null, user: b.dataset.user || null, back: S.sub }; }); return;
    case 'block': go(() => { S.sub = { t: 'block', user: b.dataset.user, name: b.dataset.name || 'this account', back: S.sub }; }); return;
    case 'block-yes': {
      const user = b.dataset.user;
      await act(() => api.insert('blocks', { blocker_id: api.session.user.id, blocked_id: user }), 'Blocked');
      go(() => { S.sub = null; }); return;
    }
    case 'unblock': act(() => api.remove('blocks?blocker_id=eq.' + enc(api.session.user.id) + '&blocked_id=eq.' + enc(b.dataset.user)), 'Unblocked'); return;
    case 'sign-out': await api.signOut(); toSignedOut(); toast('Signed out'); return;
    case 'delete-start': go(() => { S.sub = { t: 'delete' }; }); return;
    case 'delete-yes': {
      if (val('del-confirm').toUpperCase() !== 'DELETE') return;
      S.busy = true; b.disabled = true; b.textContent = 'Deleting…';
      try { await api.rpc('delete_my_account'); if (bioEmail() === api.session.user.email) await bioForget(); await api.signOut(); S.busy = false; toSignedOut(); toast('Your account was deleted'); }
      catch (err) { S.busy = false; fail(err); render(); }
      return;
    }
  }
});
document.addEventListener('change', e => {
  if (e.target.closest && e.target.closest('#view')) S.dirty = true;
  if (e.target.id === 'p-hours') { syncHours(); if (e.target.value === 'week') { const w = $('#p-wk'); if (w) w.focus(); } }
});
document.addEventListener('input', e => {
  if (e.target.closest && e.target.closest('#view')) S.dirty = true;
  if (e.target.id === 'del-confirm') { const btn = $('#del-btn'); if (btn) btn.disabled = e.target.value.trim().toUpperCase() !== 'DELETE'; }
  if (['in-code', 'in-totp', 'tf-code'].includes(e.target.id)) { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, uid = api.session && api.session.user.id;
  if (f.id === 'email-form') {
    const email = val('in-email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('Enter a valid email address'); return; }
    S.busy = true; render();
    try { const r = await api.requestCode(email); S.email = email; S.resendAt = Math.max(r.at + 60000, Date.now() + (r.status === 'limited' ? 60000 : 0)); S.view = 'code'; if (r.status !== 'sent') setTimeout(() => toast({ recent: 'We just sent you a code. Check your email.', limited: 'A code was sent less than a minute ago. Use it if you haven\'t yet, or tap Send a new code when the timer ends.' }[r.status]), 0); }
    catch (err) { fail(err); }
    S.busy = false; render(); tickResend();
    if (S.view === 'code') { const i = $('#in-code'); if (i) i.focus(); }
    return;
  }
  if (f.id === 'login-form') {
    const email = val('in-email').toLowerCase(), pw = (document.getElementById('in-pw') || {}).value || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('Enter a valid email address'); return; }
    if (!pw) { toast('Enter your password'); return; }
    S.busy = true; S.email = email; render();
    try {
      await api.signInPassword(email, pw); S.busy = false; S.forgot = false; S.view = 'boot'; render(); await refresh();
      if (S.view === 'app') { toast('Signed in'); await offerBio(email, pw); } else if (S.view === 'mfa') pendingBio = { email, pw, later: true };
    }
    catch (err) { S.busy = false; S.dirty = true; fail(err); render(); }
    return;
  }
  if (f.id === 'setpw-form' || f.id === 'pw-form') {
    const box = f.id === 'setpw-form' ? 'pw-new' : 'pw-change';
    const pw = (document.getElementById(box) || {}).value || '';
    if (pw.length < 8) { toast('Use at least 8 characters'); return; }
    if (f.id === 'setpw-form') {
      S.busy = true; render();
      try { await api.setPassword(pw); S.busy = false; S.forgot = false; S.view = 'app'; render(); toast('Password saved. Use it next time you sign in.'); await offerBio(api.session.user.email, pw); }
      catch (err) { S.busy = false; fail(err); render(); }
    } else {
      await act(() => api.setPassword(pw), 'Password saved');
      if (bioEmail() === api.session.user.email) { try { await BIO.setCredentials({ username: bioEmail(), password: pw, server: BIO_SERVER }); } catch (e) { /* keep going */ } }
    }
    return;
  }
  if (f.id === 'fb-form') {
    const msg = val('fb-msg'), kind = (f.querySelector('input[name=fb-kind]:checked') || {}).value || 'other';
    if (msg.length < 3) { toast('Tell us a little more'); return; }
    S.busy = true; render();
    try { await api.send('feedback', { user_id: uid, kind, message: msg }); S.sub = { t: 'account' }; toast('Thanks! Your feedback was sent.'); }
    catch (err) { S.dirty = true; fail(err); }
    S.busy = false; render(); window.scrollTo(0, 0);
    return;
  }
  if (f.id === 'mfa-form' || f.id === 'tf-form') {
    const code = val(f.id === 'mfa-form' ? 'in-totp' : 'tf-code');
    if (!/^\d{6}$/.test(code)) { toast('Enter the 6-digit code from your authenticator app'); return; }
    const factor = f.id === 'mfa-form' ? (api.session.user.factors[0] || {}).id : S.sub.f.id;
    S.busy = true; render();
    try {
      await api.checkTwoFactor(factor, code); S.busy = false;
      if (pendingBio && pendingBio.later) { const p = pendingBio; pendingBio = null; S.view = 'boot'; render(); await refresh(); if (S.view === 'app') await offerBio(p.email, p.pw); return; }
      if (f.id === 'tf-form') { S.sub = { t: 'account' }; toast('Two-factor login is on'); }
      S.view = 'boot'; render(); await refresh();
    } catch (err) { S.busy = false; fail(err); render(); }
    return;
  }
  if (f.id === 'code-form') {
    const code = val('in-code');
    if (!/^\d{6}$/.test(code)) { toast('Enter the 6-digit code from the email'); return; }
    S.busy = true; render();
    try { await api.verify(S.email, code); S.busy = false; S.view = 'boot'; render(); await refresh(); if (S.view === 'app') toast('Signed in'); }
    catch (err) { S.busy = false; fail(err); render(); }
    return;
  }
  if (f.id === 'ob-form' && S.me && S.me.role === 'shop') {
    const shopName = val('ob-shop'), town = val('ob-town'), phone = val('ob-phone'), lic = val('ob-lic');
    if (!shopName) { toast('Add your business name'); return; }
    if (!town) { toast('Add your town'); return; }
    if (phone.replace(/\D/g, '').length < 10) { toast('Add a business phone so we can verify your shop'); return; }
    const progs = Object.assign(progVals('ob'), contactVals('ob'));
    await act(() => api.insert('shops', Object.assign({ owner_id: uid, name: shopName, town, phone, license_number: lic || null }, progs)), 'Shop created. We\'ll verify your business, usually within 1 business day.');
    S.tab = 'home';
    return;
  }
  if (f.id === 'ob-form') {
    const role = S.pickRole || 'learner';
    const name = val('ob-name'), town = val('ob-town'), phone = val('ob-phone');
    const shopName = val('ob-shop'), lic = val('ob-lic');
    if (!name) { toast('Add your name'); return; }
    if (!town) { toast('Add your town'); return; }
    if (role === 'shop' && !shopName) { toast('Add your business name'); return; }
    if (role === 'shop' && phone.replace(/\D/g, '').length < 10) { toast('Add a business phone so we can verify your shop'); return; }
    if (!checked('ob-adult')) { toast('TradeStart is for adults 18 and older'); return; }
    const profile = { id: uid, role, full_name: name, town, adult_confirmed: true, phone: phone || null };
    if (role === 'learner') Object.assign(profile, contactVals('ob'), { trades: [...document.querySelectorAll('.ob-trade:checked')].map(x => x.value), has_license: checked('ob-lic'), is_veteran: checked('ob-vet'), tools: val('ob-tools') || null, about: val('ob-about') || null });
    else profile.phone = null;
    const progs = Object.assign(progVals('ob'), contactVals('ob'));
    await act(async () => {
      await api.insert('profiles', profile);
      if (role === 'shop') await api.insert('shops', Object.assign({ owner_id: uid, name: shopName, town, phone, license_number: lic || null }, progs));
    }, role === 'shop' ? 'Shop created. We\'ll verify your business, usually within 1 business day.' : 'Profile created');
    S.tab = 'home';
    return;
  }
  if (f.id === 'log-form') {
    const hrs = parseFloat(val('lg-hrs')), what = val('lg-what'), date = val('lg-date') || today();
    if (!(hrs > 0) || hrs > 16) { toast('Enter hours between 0.5 and 16'); return; }
    if (!what) { toast('Say what you worked on'); return; }
    if (date > today()) { toast('That date can\'t be in the future'); return; }
    act(() => api.insert('hour_entries', { apprenticeship_id: S.ap.id, work_date: date, hours: hrs, description: what }), 'Sent to your shop for approval');
    return;
  }
  if (f.id === 'post-form') {
    const title = val('p-title'), pay = val('p-pay'), town = val('p-town');
    if (!title) { toast('Give the job a title'); return; }
    if (!pay) { toast('Add the pay'); return; }
    if (!town) { toast('Add the town'); return; }
    let hours = val('p-hours') || null;
    if (hours === 'week') {
      const wk = parseInt(val('p-wk'), 10);
      if (!(wk >= 1 && wk <= 60)) { toast('Enter hours per week between 1 and 60'); return; }
      hours = wk + ' hrs/week';
    }
    const teach = val('p-teach').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12);
    const row = { shop_id: S.shop.id, trade: val('p-trade'), title, pay, town, hours, teach, needs: val('p-need') || null, gi_bill: S.shop.va_program === 'approved' && checked('p-gi') };
    await act(() => api.insert('jobs', row), 'Job posted. People in that trade get a message about it.');
    S.tab = 'home'; render();
    return;
  }
  if (f.id === 'ap-form') {
    const learner = f.dataset.learner, trade = f.dataset.trade;
    const prior = Math.max(0, parseFloat(val('ap-prior')) || 0), goal = Math.round(parseFloat(val('ap-goal')) || TRADES[trade].goal);
    if (goal < 100 || goal > 20000) { toast('Goal hours must be between 100 and 20,000'); return; }
    act(async () => {
      const [ap] = await api.insert('apprenticeships', { shop_id: S.shop.id, learner_id: learner, trade, prior_hours: prior, goal_hours: goal });
      await api.insert('skills', TRADES[trade].skills.map(name => ({ apprenticeship_id: ap.id, name })));
    }, 'Tracking started');
    return;
  }
  if (f.classList.contains('add-skill')) {
    const apId = f.dataset.ap, name = val('sk-' + apId);
    if (!name) return;
    act(() => api.insert('skills', { apprenticeship_id: apId, name }), 'Skill added');
    return;
  }
  if (f.id === 'report-form') {
    const sub = S.sub, reason = (f.querySelector('input[name=reason]:checked') || {}).value || 'other';
    S.busy = true; render();
    try {
      await api.insert('reports', { reporter_id: uid, job_id: sub.job || null, target_user_id: sub.user || null, reason, details: val('rp-details') || null });
      S.sub = sub.back || null; toast('Report sent. Thank you.');
    } catch (err) { fail(err); }
    S.busy = false; render(); window.scrollTo(0, 0);
    return;
  }
  if (f.id === 'acct-form') {
    const name = val('ac-name'), town = val('ac-town');
    if (!name || !town) { toast('Name and town are required'); return; }
    const learnerPatch = S.me.role === 'learner' ? { full_name: name, town, phone: val('ac-phone') || null, ...contactVals('ac'), trades: [...document.querySelectorAll('.ac-trade:checked')].map(x => x.value), has_license: checked('ac-lic'), is_veteran: checked('ac-vet'), tools: val('ac-tools') || null, about: val('ac-about') || null } : null;
    const shopPatch = S.me.role === 'shop' && S.shop ? { name: val('ac-shop') || S.shop.name, town, phone: val('ac-phone') || null, license_number: val('ac-lic') || null, ...progVals('ac'), ...contactVals('ac') } : null;
    await act(async () => {
      if (learnerPatch) await api.update('profiles?id=eq.' + enc(uid), learnerPatch);
      else {
        await api.update('profiles?id=eq.' + enc(uid), { full_name: name, town });
        if (shopPatch) await api.update('shops?id=eq.' + enc(S.shop.id), shopPatch);
      }
    }, 'Saved');
  }
});
$('#acct').addEventListener('click', () => { go(() => { S.sub = { t: 'account' }; }); });


/* ---------------- phone app extras (App Store / Google Play builds) ----
   Only active inside the installed app; the website skips all of this. */
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const plugin = n => { try { return NATIVE ? (window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin(n) : window.Capacitor.Plugins[n]) : null; } catch (e) { return null; } };
const BIO = plugin('NativeBiometric'), BIO_SERVER = 'tradestart';
let bioInfo = null, pendingBio = null;   // pendingBio: {email, pw} kept in memory only until they answer the Face ID question
async function bioCheck() {
  if (!BIO) return null;
  if (bioInfo) return bioInfo;
  try {
    const r = await BIO.isAvailable();
    if (!r || !r.isAvailable) return (bioInfo = { ok: false });
    const name = r.biometryType === 2 ? 'Face ID' : r.biometryType === 1 ? 'Touch ID' : 'fingerprint';
    return (bioInfo = { ok: true, name });
  } catch (e) { return (bioInfo = { ok: false }); }
}
const bioEmail = () => store.get('ts.bio');   // the email whose password is saved behind Face ID on this phone
async function bioSave(email, pw) {
  const b = await bioCheck(); if (!b || !b.ok) return false;
  await BIO.verifyIdentity({ reason: 'Turn on ' + b.name + ' sign-in for TradeStart', title: 'TradeStart' });
  await BIO.setCredentials({ username: email, password: pw, server: BIO_SERVER });
  store.set('ts.bio', email); return true;
}
async function bioForget() { try { if (BIO) await BIO.deleteCredentials({ server: BIO_SERVER }); } catch (e) { /* nothing saved */ } store.del('ts.bio'); }
async function bioSignIn() {
  const b = await bioCheck(); if (!b || !b.ok || !bioEmail()) return;
  try { await BIO.verifyIdentity({ reason: 'Sign in to TradeStart', title: 'TradeStart' }); }
  catch (e) { return; }   // they cancelled
  S.busy = true; render();
  try {
    const c = await BIO.getCredentials({ server: BIO_SERVER });
    await api.signInPassword(c.username, c.password);
    S.busy = false; S.view = 'boot'; render(); await refresh(); if (S.view === 'app') toast('Signed in');
  } catch (err) {
    S.busy = false;
    if (err && /match|credentials/i.test(friendly(err))) { await bioForget(); toast('Your password changed. Sign in with it once, and you can turn ' + b.name + ' back on.'); }
    else fail(err);
    render();
  }
}
// After a password sign-in (or a new password) in the app, offer Face ID once.
async function offerBio(email, pw) {
  const b = await bioCheck();
  if (!b || !b.ok) return;
  if (bioEmail() === email) { try { await BIO.setCredentials({ username: email, password: pw, server: BIO_SERVER }); } catch (e) { /* keep the old one */ } return; }
  if (store.get('ts.bio-asked-' + email)) return;
  pendingBio = { email, pw };
  if (S.view === 'app') { S.view = 'bio'; render(); }
}
function bioStep() {
  const name = (bioInfo && bioInfo.name) || 'Face ID';
  return `<div class="stack"><h1 class="h1">Sign in with ${esc(name)}?</h1>
  <p class="muted">Next time, just look at your phone${name === 'fingerprint' || name === 'Touch ID' ? ' (or touch the sensor)' : ''} to sign in. Your password stays locked on this phone.</p></div>
  <button type="button" class="btn block" data-act="bio-yes">Turn on ${esc(name)}</button>
  <button type="button" class="btn ghost block" data-act="bio-no">Not now</button>`;
}
// Ask for an App Store / Google Play rating at a good moment (the stores limit how often it really shows).
async function maybeAskReview() {
  const R = plugin('InAppReview'); if (!R) return;
  const last = store.get('ts.review') || 0;
  if (Date.now() - last < 120 * 86400000) return;
  store.set('ts.review', Date.now());
  try { await R.requestReview(); } catch (e) { /* not available */ }
}
function nativeStart() {
  if (!NATIVE) return;
  document.documentElement.classList.add('native');
  // iPhone: the page's dark header runs up behind the clock, so use light status-bar text.
  // Android draws its own light strip above the app, so use dark text there.
  try {
    const SB = plugin('StatusBar'), android = window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android';
    if (SB) SB.setStyle({ style: android ? 'LIGHT' : 'DARK' }).catch(() => {});
  } catch (e) { /* older phone */ }
  try { const SP = plugin('SplashScreen'); if (SP) setTimeout(() => SP.hide().catch(() => {}), 200); } catch (e) { /* no splash */ }
  bioCheck();
}

/* ---------------- start ------------------------------------------------ */
nativeStart();
if (api.session) refresh(); else { S.view = 'welcome'; render(); }

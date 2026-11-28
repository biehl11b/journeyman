// End-to-end test: a shop and a learner use the real app against the local
// Supabase stand-in (real database rules). Run with run_e2e.sh.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');

const BASE = 'http://localhost:8787/';
const OTP_LOG = '/tmp/jm-otp.json';
const SHOTS = process.env.SHOTS || '/tmp/jm-shots';
fs.mkdirSync(SHOTS, { recursive: true });
let passed = 0; const failed = [];
const psql = q => execFileSync('psql', ['-h', '/tmp/jm-pg/sock', '-p', '5499', '-U', 'postgres', '-d', 'jm', '-tAq', '-c', q]).toString().trim();

async function step(name, fn) {
  try { await fn(); passed++; console.log('  pass  ' + name); }
  catch (e) {
    failed.push(name); console.log('  FAIL  ' + name + '\n        ' + String(e.message).split('\n')[0]);
    for (const p of (global.pages || [])) { try { await p.screenshot({ path: `${SHOTS}/FAIL-${failed.length}-${p.who}.png`, fullPage: true }); } catch (x) { /* closed */ } }
  }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }

async function newUser(browser, name, path) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { window.JM_CONFIG = { url: 'http://localhost:8787', key: 'sb_publishable_localtest' }; });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('response', async r => { if (r.url().includes('/v1/') && r.status() >= 400 && !/verify/.test(r.url())) console.log(`        [${name}] ${r.status()} ${r.request().method()} ${r.url().replace(BASE, '/').slice(0, 80)} ${(await r.text().catch(() => '')).slice(0, 140)}`); });
  page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED|status of 4\d\d/.test(m.text())) page.errors.push(m.text()); });
  page.who = name; (global.pages = global.pages || []).push(page);
  await page.goto(BASE + (path || ''));
  return page;
}
const code = email => JSON.parse(fs.readFileSync(OTP_LOG, 'utf8'))[email];
// The same 6-digit code an authenticator app would show for this setup key.
function totp(secret) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
  for (const ch of secret.replace(/=+$/, '')) bits += A.indexOf(ch).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2)));
  const ctr = Buffer.alloc(8); ctr.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = require('crypto').createHmac('sha1', key).update(ctr).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0');
}
async function setPassword(page, pw) {
  await page.waitForSelector('#setpw-form');
  await page.fill('#pw-new', pw);
  await page.click('#setpw-form button[type=submit]');
  await toastMatch(page, /Password saved/);
}
// Wait until the toast shows the expected message (old messages don't count).
async function toastMatch(page, re) {
  try { await page.waitForFunction(src => { const t = document.querySelector('#toast'); return t && !t.hidden && new RegExp(src).test(t.textContent); }, re.source, { timeout: 15000 }); }
  catch (e) { throw new Error('expected message ' + re + ', saw: ' + await page.textContent('#toast')); }
}
const shot = (page, n) => page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true });
const settled = page => page.waitForFunction(() => !document.body.dataset.loading, null, { timeout: 20000 });
const tab = async (page, t) => { await page.click(`.tabs [data-v=${t}]`); await page.waitForTimeout(50); await settled(page); };
const see = async (page, text) => { await page.waitForSelector(`text=${text}`, { timeout: 15000 }); };
async function signIn(page, email, roleBtn) {
  await page.click(`.role-card[data-v=${roleBtn}]`);
  await page.fill('#in-email', email);
  await page.click('#email-form button[type=submit]');
  await page.waitForSelector('#in-code');
  await page.fill('#in-code', code(email));
  await page.click('#code-form button[type=submit]');
  await page.waitForLoadState('networkidle');
}

(async () => {
  const browser = await chromium.launch();
  const shop = await newUser(browser, 'shop');
  const learner = await newUser(browser, 'learner');

  console.log('\nShop signs up');
  await step('Welcome screen shows both account types', async () => {
    expect(await shop.isVisible('.role-card[data-v=learner]') && await shop.isVisible('.role-card[data-v=shop]'), 'role cards missing');
    await shot(shop, '01-welcome');
  });
  await step('Rejects a bad email address', async () => {
    await shop.click('.role-card[data-v=shop]');
    await shop.fill('#in-email', 'not-an-email');
    await shop.click('#email-form button[type=submit]');
    await toastMatch(shop, /valid email/);
  });
  await step('Wrong code is refused with a clear message', async () => {
    await shop.fill('#in-email', 'dale@soundside.test');
    await shop.click('#email-form button[type=submit]');
    await shop.waitForSelector('#in-code');
    await shot(shop, '02-code');
    await shop.fill('#in-code', code('dale@soundside.test') === '000000' ? '111111' : '000000');
    await shop.click('#code-form button[type=submit]');
    await toastMatch(shop, /didn't work|expired/);
  });
  await step('Asking for a code again right away goes to the code screen, not an error', async () => {
    const first = code('dale@soundside.test');
    await shop.click('[data-act=to-email]');
    await shop.fill('#in-email', 'dale@soundside.test');
    await shop.click('#email-form button[type=submit]');
    await shop.waitForSelector('#in-code');
    await toastMatch(shop, /just sent you a code/);
    expect(await shop.isDisabled('#resend'), 'resend should wait out the timer');
    // Same thing from a phone that doesn't remember the first request: the server says slow down.
    await shop.click('[data-act=to-email]');
    await shop.evaluate(() => localStorage.removeItem('jm.sent'));
    await shop.fill('#in-email', 'dale@soundside.test');
    await shop.click('#email-form button[type=submit]');
    await shop.waitForSelector('#in-code');
    await toastMatch(shop, /less than a minute ago/);
    expect(!(await shop.textContent('#toast')).includes('Too many'), 'still shows the lockout message');
    expect(code('dale@soundside.test') === first, 'a second code was sent');
  });
  await step('Right code signs in and asks to set up the shop', async () => {
    await shop.fill('#in-code', code('dale@soundside.test'));
    await shop.click('#code-form button[type=submit]');
    await see(shop, 'Set up your shop');
  });
  await step("Can't finish without confirming 18+", async () => {
    await shop.fill('#ob-name', 'Dale Ladner');
    await shop.fill('#ob-shop', 'Sound Side Heating & Air');
    await shop.fill('#ob-town', 'Gulfport');
    await shop.fill('#ob-phone', '(228) 555-0100');
    await shop.click('#ob-form button[type=submit]');
    await toastMatch(shop, /18 and older/);
    expect(psql('select count(*) from profiles') === '0', 'profile saved without 18+');
  });
  await step('Training program questions explain themselves and link to official pages', async () => {
    await see(shop, 'Training programs');
    const sums = await shop.$$('details.info summary');
    expect(sums.length === 2, 'expected two info sections, got ' + sums.length);
    for (const s of sums) await s.click();
    expect(await shop.getAttribute('a:has-text("VA.gov")', 'href') === 'https://www.va.gov/education/about-gi-bill-benefits/how-to-use-benefits/on-the-job-training-apprenticeships/', 'VA link wrong');
    expect((await shop.getAttribute('a:has-text("State Approving Agency")', 'href')).startsWith('https://www.msva.ms.gov/'), 'SAA link wrong');
    expect((await shop.getAttribute('a:has-text("Mississippi Apprenticeship Program")', 'href')).startsWith('https://www.mdes.ms.gov/'), 'MAP link wrong');
    expect(await shop.getAttribute('a:has-text("MGCCC")', 'target') === '_blank', 'links should open a new tab');
    expect(await shop.isChecked('input[name=ob-va][value=no]'), 'default should be Not right now');
    await shop.check('.ob-time[value=morning]');
    await shop.check('input[name=ob-method][value=call]');
    await shop.check('input[name=ob-va][value=approved]');
    await shop.check('input[name=ob-col][value=interested]');
    await shot(shop, '02b-shop-programs');
  });
  await step('After signing up, the shop is asked to create a password', async () => {
    await shop.check('#ob-adult');
    await shop.click('#ob-form button[type=submit]');
    await see(shop, 'Create a password');
    expect(await shop.getAttribute('#pw-new', 'autocomplete') === 'new-password', 'password box not marked for saving');
    expect(await shop.$eval('input[autocomplete=username]', e => e.value) === 'dale@soundside.test', 'email not paired with password for saving');
    await shop.fill('#pw-new', 'short');
    await shop.click('#setpw-form button[type=submit]');
    await toastMatch(shop, /at least 8/);
    await shot(shop, '02c-set-password');
    await setPassword(shop, 'Gulf-Coast-2026');
  });
  await step('Shop is created, waiting for verification', async () => {
    await see(shop, 'Checking your business');
    await see(shop, 'usually within 1 business day');
    expect(!(await shop.textContent('main')).includes("We'll call"), 'old call wording still shown');
    await shot(shop, '03-shop-unverified');
    expect(psql("select verified from shops where name='Sound Side Heating & Air'") === 'f', 'shop not saved unverified');
    expect(psql("select va_program||','||college_program from shops where name='Sound Side Heating & Air'") === 'approved,interested', 'program answers not saved');
    expect(psql("select contact_method||':'||array_to_string(contact_times, ',') from shops where name='Sound Side Heating & Air'") === 'call:morning', 'shop contact preference not saved');
    expect((await shop.textContent('.brand')).includes('TradeStart'), 'app name not TradeStart');
  });
  await step('Unverified shop sees no post form', async () => {
    await tab(shop, 'post');
    expect(!(await shop.isVisible('#post-form')), 'post form shown before verification');
  });

  console.log('\nTradeStart verifies the shop on the admin page');
  const admin = await newUser(browser, 'admin', 'admin');
  await step('Admin page asks for sign-in', async () => { await see(admin, 'TradeStart admin'); });
  await step('Admin signs in and sees the waiting shop with lookups', async () => {
    await admin.fill('#in-email', 'info@coastlinecode.com');
    await admin.click('#email-form button[type=submit]');
    await admin.waitForSelector('#in-code');
    await admin.fill('#in-code', code('info@coastlinecode.com'));
    await admin.click('#code-form button[type=submit]');
    await see(admin, 'Verify shops');
    await see(admin, 'Sound Side Heating & Air');
    const t = await admin.textContent('main');
    expect(t.includes('dale@soundside.test') && t.includes('(228) 555-0100'), 'owner email/phone missing');
    expect(t.includes('Business email @soundside.test'), 'business email hint missing');
    expect(t.includes('VA apprenticeship: says approved'), 'VA answer not shown to admin');
    expect(t.includes('Wants info on a college / registered apprenticeship'), 'interested note missing');
    expect(await admin.getAttribute('a:has-text("MS Secretary of State")', 'href') === 'https://corp.sos.ms.gov/corpreporting/Corp/BusinessSearch3', 'SOS link wrong');
    expect(await admin.getAttribute('a:has-text("Contractor license")', 'href') === 'https://search.msboc.us/ConsolidatedSearch.cfm', 'license link wrong');
    expect((await admin.getAttribute('a:has-text("Google this shop")', 'href')).includes('Sound%20Side'), 'Google link wrong');
    await shot(admin, '03b-admin-verify');
  });
  await step('Admin verifies the shop', async () => {
    await admin.click('[data-act=shop][data-v=verified]');
    await toastMatch(admin, /Verified/);
    expect(psql("select verified from shops where name='Sound Side Heating & Air'") === 't', 'not verified');
    await see(admin, 'No shops waiting');
  });
  console.log('\nShop posts a job');
  await step('Verified shop posts an opening', async () => {
    await tab(shop, 'home'); await tab(shop, 'post');
    await shop.fill('#p-title', 'Apprentice HVAC Tech');
    expect((await shop.$$eval('#p-trade option', o => o.map(x => x.textContent))).join() === 'HVAC,Electrical,Plumbing,Welding,Carpentry,Automotive', 'trade list wrong');
    await shop.selectOption('#p-trade', 'hvac');
    await shop.fill('#p-pay', '$16/hr');
    expect(await shop.isHidden('#p-wk'), 'hours-per-week box should start hidden');
    await shop.selectOption('#p-hours', 'week');
    await shop.waitForSelector('#p-wk', { state: 'visible' });
    await shop.fill('#p-wk', '90');
    await shop.click('#post-form button[type=submit]');
    await toastMatch(shop, /between 1 and 60/);
    await shop.fill('#p-wk', '40');
    await shop.fill('#p-teach', 'Service calls\nInstalls\nEPA 608 prep');
    await shop.fill('#p-need', "Driver's license");
    expect(await shop.isChecked('#p-gi'), 'GI Bill box should be on for a VA-approved shop');
    await shot(shop, '04-post-form');
    await shop.click('#post-form button[type=submit]');
    await toastMatch(shop, /posted/);
    await see(shop, 'Apprentice HVAC Tech');
    expect(psql('select count(*) from jobs where is_open') === '1', 'job not saved');
    expect(psql('select hours from jobs') === '40 hrs/week', 'hours saved as ' + psql('select hours from jobs'));
  });

  console.log('\nLearner signs up and applies');
  await step('Learner signs up (18+ confirmed)', async () => {
    await signIn(learner, 'marcus@example.test', 'learner');
    await see(learner, 'Tell shops about you');
    await learner.fill('#ob-name', 'Marcus <img src=x onerror=alert(1)> Thomas');
    await learner.fill('#ob-town', 'Gulfport');
    await learner.fill('#ob-phone', '228-555-0142');
    await learner.check('.ob-trade[value=hvac]');
    await learner.check('#ob-lic'); await learner.check('#ob-vet');
    await learner.check('.ob-time[value=afternoon]'); await learner.check('.ob-time[value=evening]');
    await learner.check('input[name=ob-method][value=text]');
    await learner.fill('#ob-about', 'Helped my uncle with roofing two summers.');
    await learner.check('#ob-adult');
    await shot(learner, '05-learner-onboard');
    await learner.click('#ob-form button[type=submit]');
    await setPassword(learner, 'Marcus-pass-1');
    await see(learner, 'Hiring near you');
  });
  await step('Learner sees the verified shop\'s job', async () => {
    await see(learner, 'Apprentice HVAC Tech');
    await shot(learner, '06-learner-home');
  });
  await step('GI Bill filter keeps the GI Bill job', async () => {
    await tab(learner, 'jobs');
    await learner.check('#vet-only');
    await see(learner, 'Apprentice HVAC Tech');
  });
  await step('Shop updates its college program answer from Account', async () => {
    await shop.click('#acct'); await settled(shop);
    expect(await shop.isChecked('input[name=ac-col][value=interested]'), 'saved answer not shown');
    await shop.check('input[name=ac-col][value=approved]');
    await shop.click('#acct-form button[type=submit]');
    await toastMatch(shop, /Saved/);
    expect(psql("select college_program from shops where name='Sound Side Heating & Air'") === 'approved', 'answer not updated');
    await shop.click('.back'); await settled(shop);
  });
  await step('Learner sees hours and the program badges on the job', async () => {
    await tab(learner, 'home'); await tab(learner, 'jobs');
    await learner.click('[data-act=open-job]'); await settled(learner);
    const t = await learner.textContent('main');
    expect(t.includes('40 hrs/week'), 'hours not shown');
    expect(t.includes('GI Bill eligible') && t.includes('Registered apprenticeship'), 'program badges missing');
    await shot(learner, '06b-job-detail');
    await learner.click('.back'); await settled(learner);
  });
  await step('Learner applies', async () => {
    await learner.click('[data-act=open-job]');
    await shot(learner, '07-job-detail');
    await learner.click('[data-act=apply]');
    await toastMatch(learner, /Application sent/);
    await see(learner, 'Withdraw application');
  });

  await step('Shop gets a message about the new applicant, with a badge', async () => {
    await tab(shop, 'home');
    expect((await shop.textContent('.tabs [data-v=msgs]')).match(/\d/), 'no unread badge on Messages');
    await see(shop, 'new message');
    await tab(shop, 'msgs');
    await see(shop, 'New applicant: Marcus');
    expect(await shop.$$eval('main img', x => x.length) === 0, 'name in a message ran as code');
    expect(!(await shop.textContent('.tabs [data-v=msgs]')).match(/\d/), 'badge should clear once read');
    await shot(shop, '07b-shop-messages');
    await shop.click('.note-item:has-text("New applicant")');
    await see(shop, '228-555-0142');
    expect(psql("select count(*) from notifications where kind='applied' and read_at is null") === '0', 'not marked read');
  });

  console.log('\nShop reviews, invites, hires and starts tracking');
  await step('Shop sees the applicant with phone, name shown as plain text', async () => {
    await tab(shop, 'people');
    await shop.click('[data-act=open-person]');
    await see(shop, '228-555-0142');
    await see(shop, 'Prefers a text · Best: Afternoon, Evening');
    expect(await shop.getAttribute('.contact-box a:has-text("Text")', 'href') === 'sms:2285550142', 'text button wrong');
    expect(await shop.getAttribute('.contact-box a:has-text("Call")', 'href') === 'tel:2285550142', 'call button wrong');
    expect((await shop.textContent('h1')).includes('<img'), 'name not shown as text');
    expect(await shop.$$eval('main img', x => x.length) === 0, 'injected image rendered');
    await shot(shop, '08-applicant');
  });
  await step('Invite, then hire', async () => {
    await shop.click('[data-act=app-status][data-v=invited]');
    await toastMatch(shop, /invited/i);
    await shop.click('[data-act=app-status][data-v=hired]');
    await see(shop, 'Start tracking hours');
  });
  await step('Learner sees they were hired, with messages for the interview and the hire', async () => {
    await tab(learner, 'home');
    await see(learner, 'Hired');
    await tab(learner, 'msgs');
    await see(learner, "You're hired!");
    await see(learner, 'Sound Side Heating & Air wants to interview you');
    await see(learner, 'You can also reach them at (228) 555-0100. (Prefers a call · Best: morning)');
    await shot(learner, '07c-learner-messages');
    await learner.click('.note-item:has-text("hired")');
    await see(learner, 'Apprentice HVAC Tech');
    await see(learner, 'Reach Sound Side Heating & Air');
    expect(await learner.getAttribute('.contact-box a:has-text("Call")', 'href') === 'tel:2285550100', 'shop call button wrong');
    await shot(learner, '07d-shop-contact');
    await learner.click('.back'); await settled(learner);
  });
  await step('Shop starts hours tracking with prior hours and starter skills', async () => {
    await shop.fill('#ap-prior', '380');
    await shop.click('#ap-form button[type=submit]');
    await toastMatch(shop, /Tracking started/);
    expect(psql('select count(*) from skills') === '6', 'starter skills not added');
  });

  console.log('\nHours and skills');
  await step('Learner can\'t log 20 hours in a day', async () => {
    await tab(learner, 'hours');
    await learner.fill('#lg-hrs', '20');
    await learner.fill('#lg-what', 'Too long');
    await learner.click('#log-form button[type=submit]');
    await toastMatch(learner, /between 0.5 and 16/);
  });
  await step('A failed save keeps what the learner typed', async () => {
    await learner.route('**/rest/v1/hour_entries', r => r.request().method() === 'POST' ? r.abort() : r.continue());
    await learner.fill('#lg-hrs', '8');
    await learner.fill('#lg-what', 'Kept after a failed save');
    await learner.click('#log-form button[type=submit]');
    await toastMatch(learner, /Can't reach TradeStart/);
    await settled(learner);
    expect(await learner.inputValue('#lg-what') === 'Kept after a failed save', 'typed text was lost');
    await learner.unroute('**/rest/v1/hour_entries');
  });
  await step('Learner logs 8 hours, waiting on shop', async () => {
    await learner.fill('#lg-hrs', '8');
    await learner.fill('#lg-what', 'Service calls with Ray, two blower motors');
    await learner.click('#log-form button[type=submit]');
    await toastMatch(learner, /for approval/);
    await see(learner, 'Waiting for approval');
    expect((await learner.textContent('main')).includes('380 / 4,000'), 'progress should not count pending hours');
    await shot(learner, '09-learner-hours');
  });
  await step('Shop signs off the hours and a skill, adds a skill', async () => {
    await tab(shop, 'sign');
    await see(shop, 'Service calls with Ray');
    await shot(shop, '10-shop-signoff');
    await shop.click('[data-act=hours-status][data-v=approved]');
    await toastMatch(shop, /Hours approved/);
    await shop.click('[data-act=skill-sign] >> nth=0');
    const id = await shop.getAttribute('form.add-skill', 'data-ap');
    await shop.fill('#sk-' + id, 'Braze a line set');
    await shop.click('form.add-skill button');
    await see(shop, 'Braze a line set');
  });
  await step('Learner sees 388 signed-off hours and the signed skill', async () => {
    await tab(learner, 'home'); await tab(learner, 'hours');
    const t = await learner.textContent('main');
    expect(t.includes('388 / 4,000'), 'total wrong: ' + (t.match(/\d[\d,]* \/ 4,000/) || [''])[0]);
    expect(t.includes('Approved by Dale Ladner'), 'skill approval not shown');
    expect(t.includes('Braze a line set'), 'added skill missing');
    await shot(learner, '11-learner-signed');
  });
  await step('Signed-off entry has no delete button', async () => {
    expect(await learner.$$eval('[data-act=del-hours]', x => x.length) === 0, 'delete shown on signed-off hours');
  });

  console.log('\nReport and block');
  await step('Learner reports the job', async () => {
    await tab(learner, 'jobs');
    await learner.click('[data-act=open-job]');
    await learner.click('[data-act=report]');
    await learner.check('input[name=reason][value=unsafe]');
    await learner.fill('#rp-details', 'Test report');
    await shot(learner, '12-report');
    await learner.click('#report-form button[type=submit]');
    await toastMatch(learner, /Report sent/);
    expect(psql("select reason from reports") === 'unsafe', 'report not saved');
  });
  await step('Admin sees the report and marks it reviewed', async () => {
    await admin.reload(); await see(admin, 'Verify shops');
    await admin.click('[data-act=tab][data-v=reports]');
    await see(admin, 'Unsafe work or situation');
    await see(admin, 'Test report');
    await shot(admin, '12b-admin-report');
    await admin.click('[data-act=report][data-v=reviewed]');
    await toastMatch(admin, /Marked reviewed/);
    expect(psql('select status from reports') === 'reviewed', 'report not reviewed');
  });
  await step('Regular user is kept out of the admin page', async () => {
    const p2 = await learner.context().newPage();
    await p2.goto(BASE + 'admin');
    await p2.waitForSelector("text=isn't a TradeStart admin", { timeout: 15000 });
    await p2.close();
  });
  await step('Learner blocks the shop and its jobs disappear', async () => {
    await learner.click('[data-act=block]');
    await see(learner, 'Block Sound Side');
    await learner.click('[data-act=block-yes]');
    await toastMatch(learner, /Blocked/);
    await tab(learner, 'jobs');
    expect(!(await learner.isVisible('text=Apprentice HVAC Tech')), 'job still visible after block');
  });
  await step('Blocked learner is hidden from the shop', async () => {
    await tab(shop, 'people');
    expect(!(await shop.isVisible('[data-act=open-person]')), 'applicant still visible after block');
  });
  await step('Learner unblocks from the account page', async () => {
    await learner.click('#acct');
    await learner.click('[data-act=unblock]');
    await toastMatch(learner, /Unblocked/);
    await learner.click('.back');
    await tab(learner, 'jobs');
    await see(learner, 'Apprentice HVAC Tech');
  });

  console.log('\nA shop TradeStart can\'t verify');
  const fake = await newUser(browser, 'fake-shop');
  await step('Second shop signs up and waits', async () => {
    await signIn(fake, 'owner@gmail.com', 'shop');
    await fake.fill('#ob-name', 'Ray Smith'); await fake.fill('#ob-shop', 'Fly-by-Night Contractors');
    await fake.fill('#ob-town', 'Biloxi'); await fake.fill('#ob-phone', '228-555-0199'); await fake.check('#ob-adult');
    await fake.click('#ob-form button[type=submit]');
    await fake.waitForSelector('#setpw-form');
    await fake.click('[data-act=skip-pw]');
    await see(fake, 'Checking your business');
  });
  await step('Admin sees it flagged as a personal email and marks it can\'t verify', async () => {
    await admin.reload(); await see(admin, 'Fly-by-Night Contractors');
    expect((await admin.textContent('main')).includes('Personal email'), 'personal email hint missing');
    await admin.click('[data-act=shop][data-v=rejected]');
    await toastMatch(admin, /can't verify/);
  });
  await step('That shop sees it couldn\'t be verified and how to fix it', async () => {
    await tab(fake, 'home');
    await see(fake, "We couldn't verify your business");
    await tab(fake, 'msgs');
    await see(fake, "We couldn't verify your shop");
    await tab(fake, 'home');
    await see(fake, 'info@coastlinecode.com');
    await shot(fake, '12c-shop-rejected');
  });

  console.log('\nAccount');
  await step('Learner edits their phone', async () => {
    await learner.click('#acct');
    await learner.fill('#ac-phone', '228-555-0199');
    await learner.click('#acct-form button[type=submit]');
    await toastMatch(learner, /Saved/);
    expect(psql("select phone from profiles where full_name like 'Marcus%'") === '228-555-0199', 'phone not saved');
  });
  await step('Sign out, then sign back in with email and password (no code)', async () => {
    await learner.click('#acct'); await learner.click('[data-act=sign-out]');
    await see(learner, 'Hire the next one');
    await learner.click('[data-act=to-login]');
    expect(await learner.getAttribute('#in-pw', 'autocomplete') === 'current-password', 'password box not set up for Face ID autofill');
    await learner.fill('#in-email', 'marcus@example.test');
    await learner.fill('#in-pw', 'wrong-password');
    await learner.click('#login-form button[type=submit]');
    await toastMatch(learner, /don't match/);
    await learner.click('[data-act=show-pw]');
    expect(await learner.getAttribute('#in-pw', 'type') === 'text', 'Show did not reveal the password');
    await learner.fill('#in-pw', 'Marcus-pass-1');
    const before = code('marcus@example.test');
    await learner.click('#login-form button[type=submit]');
    await see(learner, 'Hey Marcus');
    expect(code('marcus@example.test') === before, 'a code was emailed for a password sign-in');
  });
  await step('Forgot password: emailed code, then a new password', async () => {
    await learner.click('#acct'); await learner.click('[data-act=sign-out]');
    await learner.click('[data-act=to-login]');
    await learner.fill('#in-email', 'marcus@example.test');
    await learner.click('[data-act=forgot]');
    await see(learner, 'Reset your password');
    await learner.click('#email-form button[type=submit]');
    await learner.waitForSelector('#in-code');
    if (await learner.isDisabled('#resend')) {
      await learner.waitForSelector('#resend:not([disabled])', { timeout: 70000 });
      await learner.click('#resend'); await toastMatch(learner, /New code sent/);
    }
    await learner.fill('#in-code', code('marcus@example.test'));
    await learner.click('#code-form button[type=submit]');
    await see(learner, 'Set a new password');
    expect(!(await learner.isVisible('[data-act=skip-pw]')), 'reset should not be skippable');
    await setPassword(learner, 'Marcus-new-2');
    await see(learner, 'Hey Marcus');
  });
  await step('Turn on two-factor with an authenticator app', async () => {
    await learner.click('#acct');
    await learner.click('[data-act=tf-start]');
    await see(learner, 'Turn on two-factor login');
    const key = (await learner.textContent('.key')).trim();
    expect((await learner.getAttribute('a:has-text("Add to my authenticator app")', 'href')).startsWith('otpauth://totp/'), 'no authenticator link');
    expect(await learner.isVisible('.qr img'), 'no QR code');
    await shot(learner, '12d-two-factor-setup');
    await learner.fill('#tf-code', '000000' === totp(key) ? '111111' : '000000');
    await learner.click('#tf-form button[type=submit]');
    await toastMatch(learner, /didn't match/);
    await learner.fill('#tf-code', totp(key));
    await learner.click('#tf-form button[type=submit]');
    await toastMatch(learner, /Two-factor login is on/);
    await see(learner, 'On. You enter a code');
    learner.totpKey = key;
  });
  await step('With two-factor on, a password alone only gets to the code screen', async () => {
    await learner.click('[data-act=sign-out]');
    await learner.click('[data-act=to-login]');
    await learner.fill('#in-email', 'marcus@example.test'); await learner.fill('#in-pw', 'Marcus-new-2');
    await learner.click('#login-form button[type=submit]');
    await see(learner, 'Open your authenticator app');
    expect(!(await learner.isVisible('.tabs')), 'app shown before the second step');
    await shot(learner, '12e-two-factor-signin');
    await learner.fill('#in-totp', '000000' === totp(learner.totpKey) ? '111111' : '000000');
    await learner.click('#mfa-form button[type=submit]');
    await toastMatch(learner, /didn't match/);
    await learner.fill('#in-totp', totp(learner.totpKey));
    await learner.click('#mfa-form button[type=submit]');
    await see(learner, 'Hey Marcus');
  });
  await step('Expired session refreshes on its own', async () => {
    await learner.evaluate(() => { const s = JSON.parse(localStorage.getItem('jm.session')); s.expires_at = 1; localStorage.setItem('jm.session', JSON.stringify(s)); });
    await learner.reload(); await learner.waitForLoadState('networkidle');
    await see(learner, 'Hey Marcus');
  });
  await step('Offline shows a clear message', async () => {
    await learner.route('**/rest/v1/**', r => r.abort());
    await tab(learner, 'jobs');
    await see(learner, "Can't reach TradeStart");
    await learner.unroute('**/rest/v1/**');
    await learner.click('[data-act=retry]');
    await see(learner, 'Paid helper and apprentice jobs');
  });
  await step('New job in their trade shows up in the learner\'s messages', async () => {
    await tab(shop, 'post');
    await shop.fill('#p-title', 'HVAC Install Helper');
    await shop.fill('#p-pay', '$15/hr');
    await shop.click('#post-form button[type=submit]');
    await toastMatch(shop, /posted/);
    await tab(learner, 'home');
    await see(learner, 'new message');
    await tab(learner, 'msgs');
    await see(learner, 'New HVAC job: HVAC Install Helper');
  });
  await step('Learner sends feedback from Account', async () => {
    await learner.click('#acct');
    await learner.click('[data-act=feedback]');
    await see(learner, 'Send feedback');
    await learner.check('input[name=fb-kind][value=idea]');
    await learner.click('#fb-form button[type=submit]');
    await toastMatch(learner, /a little more/);
    await learner.fill('#fb-msg', 'Please add a map of jobs near me.');
    await learner.click('#fb-form button[type=submit]');
    await toastMatch(learner, /feedback was sent/);
    expect(psql("select kind||':'||message from feedback") === 'idea:Please add a map of jobs near me.', 'feedback not saved');
    await learner.click('.back'); await settled(learner);
  });
  await step('Learner can turn off email copies', async () => {
    await learner.click('#acct');
    await learner.click('#ac-mail');
    await toastMatch(learner, /Emails off/);
    expect(psql("select email_updates from profiles where full_name like 'Marcus%'") === 'f', 'email setting not saved');
    await learner.click('.back'); await settled(learner);
  });
  await step('Shop closes the job; learner no longer sees it in openings', async () => {
    await tab(shop, 'post');
    for (const id of psql('select id from jobs where is_open').split('\n').filter(Boolean)) {
      await settled(shop);
      await shop.click(`[data-act=toggle-job][data-id="${id}"]`);
      await toastMatch(shop, /closed/i);
    }
    await shot(shop, '13a-jobs-closed');
    await tab(learner, 'home'); await tab(learner, 'jobs');
    expect(!(await learner.isVisible('[data-act=open-job]')), 'closed job still in openings');
  });
  await step('Delete needs DELETE typed first', async () => {
    await learner.click('#acct');
    await learner.click('[data-act=delete-start]');
    expect(await learner.isDisabled('#del-btn'), 'delete enabled before typing');
    await learner.fill('#del-confirm', 'delete');
    expect(!(await learner.isDisabled('#del-btn')), 'delete not enabled after typing');
    await shot(learner, '13-delete');
  });
  await step('Learner deletes account; everything of theirs is gone', async () => {
    await learner.click('#del-btn');
    await see(learner, 'Hire the next one');
    expect(psql("select count(*) from auth.users where email='marcus@example.test'") === '0', 'login still exists');
    expect(psql("select count(*) from profiles where role='learner'") === '0', 'profile still exists');
    expect(psql('select count(*) from hour_entries') === '0', 'hours still exist');
    expect(psql('select count(*) from applications') === '0', 'applications still exist');
  });
  await step('Shop deletes account; shop and jobs are gone', async () => {
    await shop.click('#acct');
    await shop.click('[data-act=delete-start]');
    await shop.fill('#del-confirm', 'DELETE');
    await shop.click('#del-btn');
    await see(shop, 'Hire the next one');
    expect(psql("select count(*) from shops where name='Sound Side Heating & Air'") + psql('select count(*) from jobs') === '00', 'shop data left behind');
  });
  await step('No script errors on either side', async () => {
    const errs = shop.errors.concat(learner.errors, admin.errors, fake.errors);
    expect(errs.length === 0, errs.join(' | '));
  });

  await browser.close();
  console.log(`\n${passed} passed, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
})();

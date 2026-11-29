// Admin sign-in: one-time codes, sessions, registration and rate limits. Run: node --test tests/unit/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const lib = (f) => new URL('../../apps/hub/src/lib/' + f, import.meta.url).href;
const core = await import(lib('auth-core.ts'));
const store = await import(lib('store.ts'));
const { resetRateLimits } = await import(lib('ratelimit.ts'));

const OWNER = 'owner@test.example';
const SECRET = 'x'.repeat(48);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-test-'));

const configure = () => {
  process.env.ADMIN_EMAILS = OWNER + ', second@test.example';
  process.env.ADMIN_SESSION_SECRET = SECRET;
  process.env.DATA_DIR = tmp;
  delete process.env.ADMIN_SESSION_EPOCH;
  delete process.env.RESEND_API_KEY; delete process.env.OTP_FROM_EMAIL; delete process.env.CONTACT_FROM_EMAIL;
  process.env.NODE_ENV = 'development';
  resetRateLimits();
};
test.beforeEach(configure);
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

/** Requests a code the way the route does and returns what was "sent". */
async function request(email, ip = '1.1.1.1') {
  let sent = null;
  const r = await core.requestCode(email, ip, async (to, code) => { sent = { to, code }; return true; });
  return { r, sent };
}

test('the admin is off until an e-mail and a long secret are configured', () => {
  delete process.env.ADMIN_EMAILS; delete process.env.ADMIN_EMAIL;
  assert.equal(core.adminConfig().configured, false);
  process.env.ADMIN_EMAILS = OWNER; process.env.ADMIN_SESSION_SECRET = 'short';
  assert.equal(core.adminConfig().configured, false);
  assert.match(core.adminConfig().problems.join(' '), /32 characters/);
  process.env.ADMIN_SESSION_SECRET = SECRET;
  assert.equal(core.adminConfig().configured, true);
});

test('the first e-mail in ADMIN_EMAILS is the owner, and roles follow it', () => {
  assert.equal(core.ownerEmail(), OWNER);
  assert.equal(core.roleOf(OWNER), 'owner');
  assert.equal(core.roleOf('second@test.example'), 'admin');
  assert.equal(core.roleOf('SECOND@test.example '), 'admin');
});

test('a registered e-mail gets one 6-digit code; an unregistered one is told so and nothing is sent', async () => {
  const a = await request(OWNER);
  assert.equal(a.r.status, 200);
  assert.match(a.sent.code, /^[0-9]{6}$/);
  assert.equal(a.sent.to, OWNER);
  assert.ok(a.r.cookie, 'a registered address gets a challenge cookie');
  const b = await request('stranger@test.example', '2.2.2.2');
  assert.equal(b.sent, null, 'no code is sent to an address that is not registered');
  assert.equal(b.r.status, 404);
  assert.equal(b.r.body.ok, false);
  assert.match(b.r.body.message, /not registered/);
  assert.equal(b.r.cookie, undefined, 'no challenge cookie for an unregistered address');
});

test('the right code signs in, and only once', async () => {
  const { r, sent } = await request(OWNER);
  const ok = core.verifyCode(OWNER, sent.code, r.cookie, '1.1.1.1');
  assert.equal(ok.ok, true);
  assert.equal(core.verifySession(ok.token)?.sub, OWNER);
  const again = core.verifyCode(OWNER, sent.code, r.cookie, '1.1.1.1');
  assert.equal(again.ok, false, 'a code cannot be used twice');
});

test('wrong codes, other e-mails, tampered and expired challenges are all refused with one message', async () => {
  const { r, sent } = await request(OWNER);
  const wrong = core.verifyCode(OWNER, sent.code === '123456' ? '654321' : '123456', r.cookie, '1.1.1.1');
  assert.equal(wrong.ok, false); assert.equal(wrong.status, 401);
  const otherEmail = core.verifyCode('second@test.example', sent.code, r.cookie, '1.1.1.1');
  assert.equal(otherEmail.ok, false);
  const [body, sig] = r.cookie.split('.');
  const tampered = core.verifyCode(OWNER, sent.code, body + '.' + sig.slice(0, -2) + 'AA', '1.1.1.1');
  assert.equal(tampered.ok, false);
  const expired = core.verifyCode(OWNER, sent.code, r.cookie, '1.1.1.1', Date.now() + 11 * 60_000);
  assert.equal(expired.ok, false);
  assert.equal(wrong.message, expired.message, 'the same words for every failure');
  assert.equal(core.verifyCode(OWNER, sent.code, undefined, '1.1.1.1').ok, false, 'no cookie, no sign-in');
});

test('a code for a registered address cannot be used to sign in as an unregistered one', async () => {
  const { r, sent } = await request(OWNER);
  assert.equal(core.verifyCode('stranger@test.example', sent.code, r.cookie, '1.1.1.1').ok, false);
});

test('guessing is rate limited: five wrong tries per e-mail, then 429', async () => {
  const { r } = await request(OWNER);
  const results = [];
  for (let i = 0; i < 7; i++) results.push(core.verifyCode(OWNER, '000000', r.cookie, '9.9.9.' + i));
  assert.equal(results.slice(0, 5).every((x) => x.status === 401), true);
  assert.equal(results[5].status, 429);
});

test('asking for codes is rate limited per e-mail and per address', async () => {
  for (let i = 0; i < 3; i++) assert.equal((await request(OWNER, '3.3.3.' + i)).r.status, 200);
  assert.equal((await request(OWNER, '3.3.3.9')).r.status, 429, 'a 4th code for one e-mail in 10 minutes');
  resetRateLimits();
  process.env.ADMIN_EMAILS = OWNER + ',' + Array.from({ length: 11 }, (_, i) => 'u' + i + '@test.example').join(',');
  let last;
  for (let i = 0; i < 11; i++) last = await request('u' + i + '@test.example', '4.4.4.4');
  assert.equal(last.r.status, 429, 'an 11th request from one address in 15 minutes');
});

test('input is validated before anything happens', async () => {
  assert.equal((await request('not-an-email')).r.status, 400);
  assert.equal((await request(undefined)).r.status, 400);
  assert.equal((await request({ a: 1 })).r.status, 400);
  assert.equal(core.verifyCode(OWNER, '12345', 'x.y', '1.1.1.1').status, 400);
  assert.equal(core.verifyCode(OWNER, 123456, 'x.y', '1.1.1.1').status, 400);
});

test('sign-in refuses to start when no way to deliver the code exists in production', async () => {
  process.env.NODE_ENV = 'production';
  assert.equal(core.otpDelivery(), 'none');
  const { r, sent } = await request(OWNER);
  assert.equal(r.status, 503); assert.equal(sent, null);
  process.env.RESEND_API_KEY = 're_test'; process.env.OTP_FROM_EMAIL = 'a@test.example';
  assert.equal(core.otpDelivery(), 'email');
});

test('sessions: tampering, expiry, epoch change and removal of the admin all end them', () => {
  const t = core.createSession(OWNER);
  assert.equal(core.verifySession(t)?.sub, OWNER);
  const [b, s] = t.split('.');
  assert.equal(core.verifySession(b + '.' + s.slice(0, -2) + 'AA'), null);
  assert.equal(core.verifySession(Buffer.from('{"sub":"owner@test.example","exp":9999999999,"epoch":"0"}').toString('base64url') + '.' + s), null, 'a forged body with a real signature');
  assert.equal(core.verifySession(t, Date.now() + (core.SESSION_TTL_S + 5) * 1000), null);
  process.env.ADMIN_SESSION_EPOCH = '2';
  assert.equal(core.verifySession(t), null, 'bumping the epoch signs everyone out');
  delete process.env.ADMIN_SESSION_EPOCH;
  process.env.ADMIN_EMAILS = 'someone-else@test.example';
  assert.equal(core.verifySession(t), null, 'an address no longer registered cannot keep a session');
  process.env.ADMIN_EMAILS = OWNER; process.env.ADMIN_SESSION_SECRET = 'y'.repeat(48);
  assert.equal(core.verifySession(t), null, 'a different secret does not verify');
});

test('admins the owner registers in Settings can sign in, and removal takes effect', async () => {
  assert.equal(core.isRegistered('new@test.example'), false);
  await store.addAdmin('New@Test.example', OWNER);
  assert.equal(core.isRegistered('new@test.example'), true);
  const { r, sent } = await request('new@test.example');
  assert.ok(sent);
  const ok = core.verifyCode('new@test.example', sent.code, r.cookie, '5.5.5.5');
  assert.equal(ok.ok, true);
  assert.equal(core.roleOf('new@test.example'), 'admin');
  assert.equal(await store.addAdmin('new@test.example', OWNER), undefined, 'no duplicates');
  assert.equal(await store.removeAdmin('new@test.example'), true);
  assert.equal(core.verifySession(ok.token), null, 'removing an admin ends their session');
});

test('cookies are HttpOnly and SameSite=Strict, and Secure over https', () => {
  const c = core.sessionCookie('tok', true);
  assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Strict/); assert.match(c, /Secure/); assert.match(c, /Path=\//);
  assert.doesNotMatch(core.sessionCookie('tok', false), /Secure/);
  assert.match(core.clearSessionCookie(true), /Max-Age=0/);
  assert.equal(core.readCookie('a=1; nx_admin=abc; b=2', 'nx_admin'), 'abc');
  assert.equal(core.readCookie(null, 'nx_admin'), undefined);
});

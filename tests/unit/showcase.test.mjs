// Featured websites: which addresses are accepted, that internal addresses are refused, how a page is read, the review store and the install counter.
// Offline: nothing here touches the network. Run: node --test tests/unit/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const lib = (f) => new URL('../../apps/hub/src/lib/' + f, import.meta.url).href;
const { checkSiteUrl, siteKey } = await import(lib('siteurl.ts'));
const { isPublicIp, readHtml } = await import(lib('linkpreview.ts'));
const store = await import(lib('store.ts'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-showcase-'));
process.env.DATA_DIR = tmp;

test('real domains on verified extensions are accepted', () => {
  for (const u of ['nexxbuild.org', 'https://www.google.com/page?x=1', 'shop.example.co.uk', 'site.gh', 'mysite.dev', 'x.io', 'HTTP://Example.COM']) {
    const r = checkSiteUrl(u);
    assert.equal(r.ok, true, u);
    assert.match(r.url, /^https:\/\//);
  }
});

test('vercel.app addresses are accepted, the bare vercel.app is not', () => {
  assert.equal(checkSiteUrl('my-app.vercel.app').ok, true);
  assert.equal(checkSiteUrl('https://my-app-git-main-team.vercel.app').kind, 'vercel');
  assert.equal(checkSiteUrl('vercel.app').ok, false);
});

test('free-hosting addresses and anything else are refused', () => {
  for (const u of ['foo.netlify.app', 'foo.github.io', 'foo.pages.dev', 'foo.onrender.com', 'foo.herokuapp.com', 'foo.web.app', 'localhost', '127.0.0.1', 'http://192.168.1.4', '[::1]', 'https://example.com:8080', 'user:pw@example.com', 'notadomain', 'example.fakeext', 'ftp://example.com', 'javascript:alert(1)', '', '   ']) {
    assert.equal(checkSiteUrl(u).ok, false, u);
  }
  assert.equal(checkSiteUrl('a'.repeat(400) + '.com').ok, false);
});

test('www and no-www are the same site', () => { assert.equal(siteKey('www.a.com'), siteKey('a.com')); });

test('private, internal and reserved addresses are never public', () => {
  for (const ip of ['10.0.0.1', '127.0.0.1', '169.254.169.254', '172.16.5.1', '192.168.1.1', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', 'not-an-ip']) assert.equal(isPublicIp(ip), false, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700::1111']) assert.equal(isPublicIp(ip), true, ip);
});

test('a page is read for its name, description, picture and icon', () => {
  const html = `<html><head><title>Plain title</title>
    <meta property="og:title" content="Acme &amp; Co" /><meta property="og:site_name" content="Acme" />
    <meta name="description" content="Fallback text">
    <meta property="og:description" content="We make &quot;good&quot; things">
    <meta property="og:image" content="/img/cover.png">
    <link rel="icon" href="/fav.png"><link rel="apple-touch-icon" href="/touch.png"></head></html>`;
  const r = readHtml(html, 'https://acme.com/');
  assert.equal(r.title, 'Acme & Co');
  assert.equal(r.siteName, 'Acme');
  assert.equal(r.description, 'We make "good" things');
  assert.equal(r.imageUrl, 'https://acme.com/img/cover.png');
  assert.equal(r.iconUrl, 'https://acme.com/touch.png');
});

test('a page with no tags falls back to the title and the default icon; http pictures are dropped', () => {
  const r = readHtml('<title> Just a title </title><meta property="og:image" content="http://insecure.example/x.png">', 'https://acme.com/');
  assert.equal(r.title, 'Just a title');
  assert.equal(r.imageUrl, null);
  assert.equal(r.iconUrl, 'https://acme.com/favicon.ico');
});

test('the showcase keeps sites pending until they are approved, and removes their pictures', async () => {
  const id = '11111111-2222-3333-4444-555555555555';
  const png = Buffer.concat([Buffer.from([0x89]), Buffer.from('PNG'), Buffer.alloc(80)]);
  const file = store.savePicture(id, 'image', { bytes: png, ext: 'png' });
  await store.addSite({ id, name: 'Acme', url: 'https://acme.com', host: 'acme.com', description: '', components: ['bar-chart'], image: file, icon: null, status: 'pending', source: 'visitor', ipHash: 'x' });
  assert.equal(store.listSites('approved').length, 0);
  assert.equal(store.siteCounts().pending, 1);
  assert.ok(store.readPicture(file));
  await store.setSiteStatus(id, 'approved');
  assert.equal(store.listSites('approved').length, 1);
  assert.equal(await store.deleteSite(id), true);
  assert.equal(store.readPicture(file), null);
  assert.equal(await store.deleteSite(id), false);
});

test('a picture name can never point outside the showcase folder', () => {
  for (const bad of ['../sites.json', '..\\sites.json', '11111111-2222-3333-4444-555555555555-image.svg', '/etc/passwd', 'x']) assert.equal(store.readPicture(bad), null, bad);
});

test('installs are counted per component per day, and old days are dropped', async () => {
  await store.recordInstall('bar-chart', new Date('2026-12-01T10:00:00Z'));
  await store.recordInstall('bar-chart', new Date('2026-12-01T11:00:00Z'));
  await store.recordInstall('bar-chart', new Date('2026-12-02T09:00:00Z'));
  await store.recordInstall('old-one', new Date('2024-01-01T00:00:00Z'));
  await store.recordInstall('old-one', new Date('2026-12-03T00:00:00Z'));
  await store.recordInstall('bar-chart', new Date('2026-12-03T00:00:00Z'));
  const all = store.readInstalls();
  assert.deepEqual(all['bar-chart'], { '2026-12-01': 2, '2026-12-02': 1, '2026-12-03': 1 });
  assert.deepEqual(all['old-one'], { '2026-12-03': 1 }); // the 2024 day is more than 400 days old by now and is dropped
});

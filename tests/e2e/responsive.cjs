// Responsive audit: loads every public and admin route at 11 widths and reports sideways overflow, the elements that cause it,
// controls too small to tap, and text that is clipped. Run against `next dev` (admin sign-in needs the dev code):
//   node tests/e2e/responsive.cjs [--quick]     (--quick: 4 widths)
const fs = require('fs');
const path = require('path');
const pw = require('C:/Users/USER/.claude/skills/app-designer/node_modules/playwright-core');
const base = process.env.BASE_URL || 'http://localhost:3101';
const env = Object.fromEntries(fs.readFileSync(path.join(__dirname, '..', '..', 'apps', 'hub', '.env.local'), 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const email = env.ADMIN_EMAILS.split(',')[0].trim();
const WIDTHS = process.argv.includes('--quick') ? [320, 390, 768, 1280] : [320, 360, 375, 390, 430, 600, 768, 1024, 1280, 1440, 1920];
const PUBLIC = ['/', '/components', '/components/animated-tabs', '/components/product-rail-gallery', '/components/advanced-data-table', '/components/activity-heatmap', '/collections', '/themes', '/references', '/mcp', '/status', '/about', '/projects', '/contact', '/contact?topic=hire', '/submit', '/support', '/privacy', '/guides', '/guides/install-a-component', '/admin/login'];
const ADMIN = ['/admin', '/admin/seo', '/admin/search', '/admin/geo', '/admin/technical', '/admin/health', '/admin/messages', '/admin/integrations', '/admin/settings'];

const probe = () => {
  const vw = document.documentElement.clientWidth;
  const out = { vw, scrollW: document.documentElement.scrollWidth, over: [], small: 0, clipped: [] };
  // An element that sticks out is fine when it lives inside a box that scrolls sideways on purpose.
  const inScroller = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true; } return false; };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const s = getComputedStyle(el);
    if (s.position === 'fixed' || s.visibility === 'hidden' || s.display === 'none') continue;
    if (r.right > vw + 1 && !inScroller(el)) out.over.push((el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '')).slice(0, 90) + ' right=' + Math.round(r.right));
    if (/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName) && r.right <= vw && (r.width < 24 || r.height < 24) && !el.closest('[aria-hidden="true"]') && s.opacity !== '0' && !el.classList.contains('sr-only')) out.small++;
    if (el.children.length === 0 && el.textContent.trim() && /(hidden|clip)/.test(s.overflow) && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2 && s.whiteSpace === 'nowrap') out.clipped.push(el.textContent.trim().slice(0, 30));
  }
  out.over = [...new Set(out.over)].slice(0, 4);
  return out;
};

(async () => {
  const browser = await pw.chromium.launch({ channel: 'chrome' }).catch(() => pw.chromium.launch());
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const h = { 'content-type': 'application/json', origin: base, 'x-forwarded-for': '203.0.113.' + (Math.floor(Math.random() * 200) + 1) };
  const r = await ctx.request.post(base + '/api/admin/login/request', { headers: h, data: { email } });
  const j = await r.json();
  if (!j.devCode) console.log('cannot sign in (no devCode): admin pages will be skipped');
  else await ctx.request.post(base + '/api/admin/login/verify', { headers: h, data: { email, code: j.devCode } });
  const routes = [...PUBLIC, ...(j.devCode ? ADMIN : [])];
  const page = await ctx.newPage();
  const bad = [];
  let n = 0;
  for (const route of routes) {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: w < 700 ? 800 : 900 });
      try { await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(w === WIDTHS[0] ? 1400 : 600); }
      catch (e) { bad.push({ route, w, err: 'load failed: ' + e.message.slice(0, 60), over: [], clipped: [] }); continue; }
      const res = await page.evaluate(probe);
      n++;
      const overflow = res.scrollW > res.vw + 1;
      if (overflow || res.over.length || res.clipped.length || res.small) bad.push({ route, w, overflow: overflow ? res.scrollW + ' > ' + res.vw : '', over: res.over, small: res.small, clipped: res.clipped.slice(0, 3) });
    }
  }
  await browser.close();
  console.log(`checked ${n} page views across ${routes.length} routes and ${WIDTHS.length} widths`);
  const byRoute = {};
  for (const b of bad) (byRoute[b.route] ||= []).push(b);
  for (const [route, list] of Object.entries(byRoute)) {
    console.log('\n' + route);
    for (const b of list) console.log('  ' + b.w + 'px', b.err || [b.overflow && 'OVERFLOW ' + b.overflow, b.over.length && 'wide: ' + b.over.join(' | '), b.small && 'tiny controls: ' + b.small, b.clipped.length && 'clipped: ' + b.clipped.join(', ')].filter(Boolean).join('  '));
  }
  console.log(bad.length ? `\n${bad.length} findings` : '\nno findings');
  fs.writeFileSync(path.join(__dirname, 'responsive-report.json'), JSON.stringify(bad, null, 1));
})();

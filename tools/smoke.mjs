// Headless end-to-end smoke check (Playwright optional in CI, or local CDP smoke via webapp-kit).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, resolve, relative, sep } from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png'
};

function startLocalServer(root) {
  const server = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    const rel = (pathname.endsWith('/') ? pathname + 'index.html' : pathname).replace(/^\/+/, '');
    const full = resolve(root, rel);
    const check = relative(root, full);
    if (!check || check.startsWith('..') || check.includes('..' + sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      if (!statSync(full).isFile()) throw Error('not file');
      res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream' });
      res.end(readFileSync(full));
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise(res => server.listen(0, '127.0.0.1', () => {
    res({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() });
  }));
}

const urlIdx = process.argv.indexOf('--url');
const externalUrl = urlIdx >= 0 ? process.argv[urlIdx + 1] : null;
const { chromium } = await import('playwright');
const srv = externalUrl ? null : await startLocalServer(resolve('.'));
const target = externalUrl || srv.url;
const browser = await chromium.launch();
const consoleErrors = [];
const pageErrors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => pageErrors.push(e.message));
  await page.goto(target + '?lang=zh-TW', { waitUntil: 'networkidle' });

  // Desktop setup check
  const deskOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(deskOverflow, false, 'Desktop overflow detected');

  // Set 2 players, 3 rounds, turn off blind mode for quick flow, start game
  await page.click('#btnPMinus');
  await page.click('#btnPMinus');
  await page.click('[data-rounds="3"]');
  await page.click('#btnStartGame');
  await page.waitForSelector('#screen-play:not([hidden])');
  await page.click('#btnStepUpBig');
  await page.click('#btnLockGuess');
  await page.click('#btnPassConfirm');
  await page.click('#btnStepDown');
  await page.click('#btnLockGuess');
  await page.waitForSelector('#screen-reveal:not([hidden])');
  assert.ok((await page.locator('#revealRuler line').count()) > 5, 'Reveal ruler should render ticks');

  // Mobile overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  const mobOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(mobOverflow, false, 'Mobile overflow detected');

  // Help dialog & custom paste check
  await page.click('#help');
  await page.click('#customPack summary');
  await page.click('#btnCustomSample');
  await page.click('#btnCustomSave');
  await page.click('#close');

  assert.equal(consoleErrors.length, 0, 'Console errors: ' + consoleErrors.join('; '));
  assert.equal(pageErrors.length, 0, 'Page errors: ' + pageErrors.join('; '));
  console.log('PASS life-dial smoke:', target);
} finally {
  await browser.close();
  srv?.close();
}

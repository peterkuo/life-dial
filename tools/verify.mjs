import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const { PLAYER_COLORS, PACK_ORDER, QUESTIONS, GAME_UI } = createRequire(import.meta.url)('../game-data.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const stripAllowedExternalLinks = html =>
  html
    .replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"[^>]*>[^<]*<\/a>/, '')
    .replace(/<a id="feedbackLink" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/[^"]*" target="_blank" rel="noopener noreferrer"[^>]*>[^<]*<\/a>/, '');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('18 languages shell complete and primary language fallback', () => {
  assert.equal(Object.keys(messages).length, 18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['pl-PL', 'pt-BR']), 'en');
  assert.equal(detectLanguage(['zh-Hant-CN']), 'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']), 'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'), 'fr');
});

test('one portable file with same version, allowed links and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  assert.match(html, /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /<a id="feedbackLink" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\//);
  assert.doesNotMatch(stripAllowedExternalLinks(html), /(?<!\.)\b(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline\.html" download="life-dial\.html"/);
});

test('header displays v001 · Beta and plain-text by TaiOne with no duplicate IDs', () => {
  const html = read('index.html');
  const header = html.match(/<header\b[\s\S]*?<\/header>/)[0];
  assert.match(header, /<small class="release" dir="ltr"><span id="version">v\d{3,}<\/span><span class="beta-tag"> · Beta<\/span> by TaiOne<\/small>/);
  assert.doesNotMatch(header, /<a\b/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size, 'Duplicate id found');
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/, 'No hardcoded root-relative paths');
});

test('keyboard shortcuts trigger the offline download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local and consistent with sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('localized public directory names (18 locales)', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  validateDirectoryNames(names, 'life-dial');
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/life-dial/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=zh-TW&secret=1#x', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/life-dial/');
    assert.equal(u.searchParams.get('t'), 'life-dial');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///life-dial/index.html', 'http://localhost/life-dial/',
    'https://example.org/life-dial/', entry + 'offline.html']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('history index is valid and clean', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  assert.deepEqual(readdirSync('history').sort(), ['index.json', ...rows.map(r => r.version + '.html')].sort());
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    assert.ok(isAllowedPreviewFile(f.replace(/^\.\//, '')), 'preview.mjs must allow ' + f);
  }
});

test('question bank has 88 valid unique timeless specs and complete zh-TW/en GAME_UI', () => {
  assert.ok(QUESTIONS.length >= 80, 'Expected at least 80 questions');
  assert.equal(QUESTIONS.length, 88);
  assert.equal(PLAYER_COLORS.length, 8);
  const ids = new Set();
  const packs = new Set(PACK_ORDER.filter(p => p !== 'all'));
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), 'Duplicate question id: ' + q.id);
    ids.add(q.id);
    assert.ok(packs.has(q.pack), 'Invalid pack: ' + q.pack);
    assert.ok(q.min < q.max, q.id + ' min < max');
    assert.ok(q.answer >= q.min && q.answer <= q.max, q.id + ' answer within range');
    assert.ok(q.step > 0 && Number.isFinite(q.step), q.id + ' positive step');
    for (const loc of ['zh-TW', 'en']) {
      assert.ok(q.q[loc]?.trim(), q.id + ' missing prompt ' + loc);
      assert.ok(q.unit[loc]?.trim(), q.id + ' missing unit ' + loc);
      assert.ok(q.note[loc]?.trim(), q.id + ' missing note ' + loc);
    }
  }
  assert.deepEqual(Object.keys(GAME_UI['zh-TW']).sort(), Object.keys(GAME_UI.en).sort());
  for (const loc of ['zh-TW', 'en']) {
    for (const [k, v] of Object.entries(GAME_UI[loc])) {
      if (k === 'guide') assert.ok(Array.isArray(v) && v.length >= 5);
      else if (k === 'packs') assert.ok(Object.keys(v).length >= 7);
      else assert.ok(typeof v === 'string' && v.trim(), loc + ' ' + k);
    }
  }
  const code = read('game-data.js') + '\n' + read('app.js');
  assert.doesNotMatch(code, /\bfetch\s*\(|XMLHttpRequest|WebSocket|https?:\/\/(?!peterkuo\.github\.io\/(?:life-dial\/|webApps\/feedback\/)|www\.w3\.org\/2000\/svg)/);
});

test('R2 baseline: OG meta, CSS tokens, reduced motion, error boundary, schemaVersion & CI', () => {
  const html = read('index.html');
  const css = read('style.css');
  const app = read('app.js');
  const ver = read('version.js').trim().match(/^const RELEASE = '(v\d+)';$/)[1];

  assert.ok(html.includes(`<span id="version">${ver}</span>`));
  for (const prop of ['og:type', 'og:title', 'og:description']) {
    assert.match(html, new RegExp(`<meta property="${prop}" content="[^"]+">`));
  }
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min: 44px', '--top-gap:']) {
    assert.ok(css.includes(token), 'Missing CSS token ' + token);
  }
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /#language\s*\{[\s\S]*?min-width:\s*max\(7\.4rem,\s*112px\)[\s\S]*?white-space:\s*nowrap/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible\s*\{/);

  assert.match(app, /SETUP_SCHEMA_VERSION\s*=\s*1/);
  assert.match(app, /schemaVersion:\s*SETUP_SCHEMA_VERSION/);
  assert.match(app, /TOAST_MS\s*=\s*1800/);
  assert.match(app, /addEventListener\('error'/);
  assert.match(app, /addEventListener\('unhandledrejection'/);
  assert.match(html, /id="errorBoundary"[^>]*hidden/);
  assert.match(app, /e\.key === '\?'/);
  assert.match(app, /e\.key === 'Escape'/);
  assert.doesNotMatch(
    stripAllowedExternalLinks(html).replace(/<link rel="canonical" href="https:\/\/peterkuo\.github\.io\/life-dial\/">/, ''),
    /(?:href|src)="https?:\/\//i
  );
  assert.ok(existsSync('tools/smoke.mjs'));
});

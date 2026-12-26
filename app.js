'use strict';

const SETUP_SCHEMA_VERSION = 1;
const TOAST_MS = 1800;
const STORE_KEY = 'life-dial:setup:v1';
const CUSTOM_KEY = 'life-dial:custom:v1';
const LANG_KEY = 'language';
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;

let currentScreen = 'setup';
let manualLang = '';
let activeLang = 'en';
let toastTimer = null;
let toastUndoFn = null;
let renameIndex = -1;
let reestPlayerIdx = -1;
let audioCtx = null;
let lastTickMs = 0;
const usedQuestionIds = new Set();

// Persistent user setup
let setup = {
  schemaVersion: SETUP_SCHEMA_VERSION,
  playerCount: 4,
  playerNames: Array.from({ length: MAX_PLAYERS }, (_, i) => ''),
  pack: 'all',
  roundChoice: '5',
  blindMode: true,
  sound: true
};
let customQuestions = [];

// Live game state
let game = {
  deck: [],
  qIndex: 0,
  turnOrder: [],
  turnPos: 0,
  activePlayer: 0,
  currentVal: 0,
  dialAngle: 0,
  guesses: {},     // playerIndex -> number
  scores: [],      // playerIndex -> total points
  wins: [],        // playerIndex -> closest-call count
  errSum: [],      // playerIndex -> sum of pct errors
  errCount: [],    // playerIndex -> answered count
  bestCall: [],    // playerIndex -> { qText, errPct } | null
  lastRoundResults: []
};

// Dial drag state
let dialDragging = false;
let dialLastAngle = 0;
let dialAccumRad = 0;
let dialRafId = 0;
let holdRepeatTimer = null;
let holdRepeatDelay = null;

function el(id) {
  return document.getElementById(id);
}

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function safeSet(key, val) {
  try { localStorage.setItem(key, val); } catch { /* private mode or quota */ }
}

function safeRemove(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

function hideToast() {
  const node = el('toast');
  if (!node) return;
  node.classList.remove('show');
  toastUndoFn = null;
  const undoBtn = el('toastUndo');
  if (undoBtn) undoBtn.hidden = true;
  if (typeof node.hidePopover === 'function') {
    try { if (node.matches(':popover-open')) node.hidePopover(); } catch { /* ignore */ }
  }
}

function showToast(msg, opts = {}) {
  const node = el('toast');
  if (!node) return;
  const msgEl = el('toastMsg');
  const undoBtn = el('toastUndo');
  if (msgEl) msgEl.textContent = msg;
  else node.textContent = msg;
  if (undoBtn) {
    if (opts && typeof opts.onUndo === 'function') {
      toastUndoFn = opts.onUndo;
      undoBtn.textContent = opts.undoLabel || ui().undoBtn;
      undoBtn.hidden = false;
    } else {
      toastUndoFn = null;
      undoBtn.hidden = true;
    }
  }
  if (typeof node.showPopover === 'function') {
    try {
      if (node.matches(':popover-open')) node.hidePopover();
      node.showPopover();
    } catch { /* fallback to fixed z-index */ }
  }
  node.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  const ms = (opts && Number(opts.durationMs)) || (opts && opts.onUndo ? 4500 : TOAST_MS);
  toastTimer = setTimeout(() => {
    toastTimer = null;
    hideToast();
  }, ms);
}

function showErrorBoundary(msg) {
  const box = el('errorBoundary');
  const txt = el('errorBoundaryMsg');
  if (!box || !txt) return;
  txt.textContent = msg || ui().errGeneric;
  box.hidden = false;
}

window.addEventListener('error', () => {
  showErrorBoundary(ui().errGeneric);
});

window.addEventListener('unhandledrejection', () => {
  showErrorBoundary(ui().errGeneric);
});

function ui() {
  return getGameUi(activeLang);
}

function shellText(key) {
  return (messages[activeLang] && messages[activeLang][key]) || messages.en[key] || '';
}

function formatStr(tpl, vars) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function pickLocalized(obj) {
  if (typeof obj === 'string') return obj;
  if (!obj || typeof obj !== 'object') return '';
  return obj[activeLang] || obj['en'] || obj['zh-TW'] || Object.values(obj)[0] || '';
}

function playerDisplayName(idx) {
  const custom = (setup.playerNames[idx] || '').trim();
  return custom || formatStr(ui().defaultPlayer, { n: idx + 1 });
}

// ==================== STORAGE ====================
function loadState() {
  const rawLang = safeGet(LANG_KEY);
  if (rawLang && Object.hasOwn(messages, rawLang)) manualLang = rawLang;

  const rawSetup = safeGet(STORE_KEY);
  if (rawSetup) {
    try {
      const parsed = JSON.parse(rawSetup);
      if (parsed && typeof parsed === 'object') {
        const count = Number(parsed.playerCount);
        if (Number.isInteger(count) && count >= MIN_PLAYERS && count <= MAX_PLAYERS) {
          setup.playerCount = count;
        }
        if (Array.isArray(parsed.playerNames)) {
          setup.playerNames = Array.from({ length: MAX_PLAYERS }, (_, i) =>
            typeof parsed.playerNames[i] === 'string' ? parsed.playerNames[i].slice(0, 16) : ''
          );
        }
        if (typeof parsed.pack === 'string' && (PACK_ORDER.includes(parsed.pack) || parsed.pack === 'custom')) {
          setup.pack = parsed.pack;
        }
        if (['3', '5', '7', '10', 'all'].includes(String(parsed.roundChoice))) {
          setup.roundChoice = String(parsed.roundChoice);
        }
        if (typeof parsed.blindMode === 'boolean') setup.blindMode = parsed.blindMode;
        if (typeof parsed.sound === 'boolean') setup.sound = parsed.sound;
      }
    } catch {
      safeRemove(STORE_KEY);
    }
  }

  const rawCustom = safeGet(CUSTOM_KEY);
  if (rawCustom) {
    try {
      const list = JSON.parse(rawCustom);
      if (Array.isArray(list)) {
        customQuestions = list.filter(isValidQuestionObj);
      }
    } catch {
      safeRemove(CUSTOM_KEY);
      customQuestions = [];
    }
  }
  if (setup.pack === 'custom' && customQuestions.length === 0) {
    setup.pack = 'all';
  }
  syncCustomTextarea();
}

function serializeCustomQuestions(list) {
  return (list || []).map(q => {
    const prompt = typeof q.q === 'string' ? q.q : (q.q?.['zh-TW'] || q.q?.en || '');
    const unit = typeof q.unit === 'string' ? q.unit : (q.unit?.['zh-TW'] || q.unit?.en || '');
    const note = typeof q.note === 'string' ? q.note : (q.note?.['zh-TW'] || q.note?.en || '');
    const cols = [prompt, String(q.answer), unit, String(q.min), String(q.max)];
    if (note) cols.push(note);
    return cols.join(' | ');
  }).join('\n');
}

function syncCustomTextarea() {
  const ta = el('customInput');
  if (!ta) return;
  if (customQuestions.length > 0 && !ta.value.trim()) {
    ta.value = serializeCustomQuestions(customQuestions);
  }
}

function saveSetup() {
  setup.schemaVersion = SETUP_SCHEMA_VERSION;
  try {
    safeSet(STORE_KEY, JSON.stringify(setup));
  } catch { /* ignore */ }
}

function isValidQuestionObj(q) {
  return q && typeof q === 'object' &&
    typeof q.min === 'number' && Number.isFinite(q.min) &&
    typeof q.max === 'number' && Number.isFinite(q.max) &&
    q.max > q.min &&
    typeof q.answer === 'number' && Number.isFinite(q.answer) &&
    q.answer >= q.min && q.answer <= q.max &&
    typeof q.step === 'number' && q.step > 0 && Number.isFinite(q.step);
}

// ==================== AUDIO (MECHANICAL RATCHET SYNTH) ====================
function ensureAudio() {
  if (!setup.sound) return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playRatchetTick(direction = 1) {
  if (!setup.sound) return;
  const nowMs = performance.now();
  if (nowMs - lastTickMs < 24) return;
  lastTickMs = nowMs;

  const ctx = ensureAudio();
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;

  // Crisp brass/wood escapement click: short filtered impulse + body click
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  const baseFreq = direction >= 0 ? 1180 : 980;
  osc.frequency.setValueAtTime(baseFreq, t);
  osc.frequency.exponentialRampToValueAtTime(220, t + 0.018);

  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(0.11, t + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.022);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.026);
}

function playLockSound() {
  if (!setup.sound) return;
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  [440, 660].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = t + i * 0.045;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.16);
  });
}

function playRevealChord() {
  if (!setup.sound) return;
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = t + i * 0.055;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.09, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.48);
  });
}

function suspendAudio() {
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {});
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendAudio();
});

window.addEventListener('pagehide', () => {
  if (audioCtx) {
    try { audioCtx.close().catch(() => {}); } catch { /* ignore */ }
    audioCtx = null;
  }
});

// ==================== NUMERIC HELPERS ====================
function decimalsOf(step) {
  const s = String(step);
  if (s.includes('e-')) {
    const parts = s.split('e-');
    return Number(parts[1]) + (parts[0].split('.')[1] || '').length;
  }
  const idx = s.indexOf('.');
  return idx === -1 ? 0 : s.length - idx - 1;
}

function clampAndSnap(val, q) {
  const clamped = Math.max(q.min, Math.min(q.max, val));
  const steps = Math.round((clamped - q.min) / q.step);
  const snapped = q.min + steps * q.step;
  const dec = decimalsOf(q.step);
  const rounded = Number(snapped.toFixed(dec));
  return Math.max(q.min, Math.min(q.max, rounded));
}

function formatNum(val, step) {
  const dec = decimalsOf(step);
  const fixed = Number(val).toFixed(dec);
  const [intPart, fracPart] = fixed.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fracPart !== undefined ? `${withCommas}.${fracPart}` : withCommas;
}

function formatPct(pct) {
  if (pct === 0) return '0';
  if (pct < 1) return pct.toFixed(2);
  if (pct < 10) return pct.toFixed(1);
  return String(Math.round(pct));
}

function isStepDivisible(val, min, step) {
  if (!(step > 0)) return false;
  const ratio = (val - min) / step;
  return Math.abs(ratio - Math.round(ratio)) < 1e-7;
}

function computeAutoStep(min, max, answer) {
  const span = Math.abs(max - min);
  const allInts = Number.isInteger(min) && Number.isInteger(max) &&
    (answer === undefined || Number.isInteger(answer));
  let step;
  if (span <= 2) step = 0.05;
  else if (span <= 10) step = 0.1;
  else if (span <= 50) step = allInts ? 1 : 0.5;
  else if (span <= 500) step = 1;
  else if (span <= 2500) step = 5;
  else if (span <= 10000) step = 10;
  else if (span <= 50000) step = 100;
  else step = 500;

  if (answer !== undefined && Number.isFinite(answer) && !isStepDivisible(answer, min, step)) {
    const candidates = [100, 50, 10, 5, 1, 0.5, 0.1, 0.05, 0.01, 0.005, 0.001, 0.0001];
    for (const c of candidates) {
      if (c < step && isStepDivisible(answer, min, c)) {
        step = c;
        break;
      }
    }
    if (!isStepDivisible(answer, min, step)) {
      const dec = Math.min(4, Math.max(decimalsOf(answer), decimalsOf(min)));
      step = Number((Math.pow(10, -dec)).toFixed(dec));
    }
  }
  return step;
}

function shuffle(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ==================== LANGUAGE ====================
function resolveLanguage() {
  const param = new URLSearchParams(location.search).get('lang');
  if (param && Object.hasOwn(messages, param)) return param;
  if (manualLang && Object.hasOwn(messages, manualLang)) return manualLang;
  return detectLanguage(navigator.languages, navigator.language);
}

function populateLanguageSelect() {
  const sel = el('language');
  if (!sel) return;
  sel.replaceChildren();
  const autoOpt = document.createElement('option');
  autoOpt.value = '';
  autoOpt.textContent = shellText('auto');
  sel.appendChild(autoOpt);
  for (const [code, dict] of Object.entries(messages)) {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = dict.name;
    sel.appendChild(opt);
  }
  sel.value = manualLang;
}

function applyLanguage() {
  activeLang = resolveLanguage();
  document.documentElement.lang = activeLang;
  document.documentElement.dir = activeLang === 'ar' ? 'rtl' : 'ltr';
  const t = ui();
  const appName = t.appName;
  document.title = appName;
  el('brandName').textContent = appName;
  const verEl = el('version');
  if (verEl && typeof RELEASE === 'string') verEl.textContent = RELEASE;
  const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appleTitle) appleTitle.setAttribute('content', appName);
  const appNameMeta = document.querySelector('meta[name="application-name"]');
  if (appNameMeta) appNameMeta.setAttribute('content', appName);

  // Shell data-text bindings
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    const text = shellText(key);
    if (text) node.textContent = text;
  }
  // Game UI data-ui bindings
  for (const node of document.querySelectorAll('[data-ui]')) {
    const key = node.dataset.ui;
    if (typeof t[key] === 'string') node.textContent = t[key];
  }

  // Update feedback link with current version and language
  const fb = el('feedbackLink');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    fb.href = `https://peterkuo.github.io/webApps/feedback/?app=life-dial&v=${encodeURIComponent(ver)}&lang=${encodeURIComponent(activeLang)}`;
  }

  // Update help dialog guide paragraphs
  const gc = el('guideContent');
  if (gc) {
    gc.replaceChildren();
    for (const para of t.guide) {
      const p = document.createElement('p');
      p.textContent = para;
      gc.appendChild(p);
    }
  }
  el('customInput').placeholder = t.customPlaceholder;
  el('customStatus').textContent = customQuestions.length
    ? formatStr(t.customLoaded, { n: customQuestions.length })
    : t.customEmpty;

  // Buttons labels & aria
  el('help').setAttribute('aria-label', shellText('help'));
  el('close').setAttribute('aria-label', shellText('close'));
  el('language').setAttribute('aria-label', shellText('language'));
  el('btnRestartTop').setAttribute('aria-label', t.restartBtn);
  el('btnRestartTop').setAttribute('title', t.restartBtn);
  updateSoundButton();
  el('btnRoundAll').textContent = t.roundAll;
  el('btnErrorReload').textContent = t.errReload;
  el('btnErrorReset').textContent = t.errReset;

  populateLanguageSelect();
  renderCurrentScreen();
}

function updateSoundButton() {
  const btn = el('btnSound');
  const label = setup.sound ? ui().soundOn : ui().soundOff;
  btn.setAttribute('aria-pressed', String(setup.sound));
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
  el('iconSoundOn').hidden = !setup.sound;
  el('iconSoundOff').hidden = setup.sound;
}

// ==================== NAVIGATION ====================
function setScreen(name) {
  currentScreen = name;
  for (const s of ['setup', 'play', 'reveal', 'summary']) {
    const node = el('screen-' + s);
    if (!node) continue;
    const active = s === name;
    node.hidden = !active;
    node.classList.toggle('active', active);
  }
  el('btnRestartTop').hidden = name === 'setup';
  renderCurrentScreen();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function renderCurrentScreen() {
  if (currentScreen === 'setup') renderSetup();
  else if (currentScreen === 'play') renderPlay();
  else if (currentScreen === 'reveal') renderReveal();
  else if (currentScreen === 'summary') renderSummary();
}

// ==================== SCREEN 1: SETUP ====================
function renderSetup() {
  const t = ui();
  el('valPlayers').textContent = String(setup.playerCount);
  el('btnPMinus').disabled = setup.playerCount <= MIN_PLAYERS;
  el('btnPPlus').disabled = setup.playerCount >= MAX_PLAYERS;
  el('chkBlindMode').checked = setup.blindMode;

  // Rounds segmented buttons
  for (const btn of el('roundsGroup').querySelectorAll('.seg-btn')) {
    btn.classList.toggle('active', btn.dataset.rounds === setup.roundChoice);
  }

  // Player chips
  const chips = el('playerChips');
  chips.replaceChildren();
  for (let i = 0; i < setup.playerCount; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'player-chip';
    const badge = document.createElement('span');
    badge.className = 'chip-num';
    badge.style.background = PLAYER_COLORS[i % PLAYER_COLORS.length];
    badge.textContent = String(i + 1).padStart(2, '0');
    const name = document.createElement('span');
    name.className = 'chip-name';
    name.textContent = playerDisplayName(i);
    btn.append(badge, name);
    btn.addEventListener('click', () => openRenameModal(i));
    chips.appendChild(btn);
  }

  // Pack grid
  const packList = customQuestions.length > 0 ? [...PACK_ORDER, 'custom'] : PACK_ORDER;
  if (!packList.includes(setup.pack)) setup.pack = 'all';
  const grid = el('packGrid');
  grid.replaceChildren();
  for (const key of packList) {
    const count = getPackQuestions(key, customQuestions).length;
    const [title, desc] = t.packs[key] || [key, ''];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'pack-card' + (setup.pack === key ? ' active' : '');
    const top = document.createElement('div');
    top.className = 'pack-card-top';
    const strong = document.createElement('strong');
    strong.textContent = title;
    const cnt = document.createElement('span');
    cnt.className = 'pack-card-cnt';
    cnt.textContent = formatStr(t.packCount, { n: count });
    top.append(strong, cnt);
    const small = document.createElement('small');
    small.textContent = desc;
    card.append(top, small);
    card.addEventListener('click', () => {
      setup.pack = key;
      saveSetup();
      renderSetup();
    });
    grid.appendChild(card);
  }

  const activeCount = getPackQuestions(setup.pack, customQuestions).length;
  el('packCountHint').textContent = formatStr(t.packCount, { n: activeCount });
}

function openRenameModal(idx) {
  renameIndex = idx;
  el('renameBadge').textContent = String(idx + 1).padStart(2, '0');
  el('renameBadge').style.background = PLAYER_COLORS[idx % PLAYER_COLORS.length];
  el('renameInput').value = setup.playerNames[idx] || '';
  el('renameInput').placeholder = formatStr(ui().defaultPlayer, { n: idx + 1 });
  el('renameModal').hidden = false;
  setTimeout(() => el('renameInput').focus(), 20);
}

function saveRename() {
  if (renameIndex >= 0 && renameIndex < MAX_PLAYERS) {
    setup.playerNames[renameIndex] = el('renameInput').value.trim().slice(0, 16);
    saveSetup();
    renderSetup();
  }
  el('renameModal').hidden = true;
  renameIndex = -1;
}

// ==================== GAME FLOW ====================
function startGame() {
  ensureAudio();
  const pool = getPackQuestions(setup.pack, customQuestions);
  if (!pool.length) {
    showToast(ui().customEmptyErr);
    return;
  }
  const limit = setup.roundChoice === 'all' ? pool.length : Math.min(pool.length, Number(setup.roundChoice) || 5);
  const unseen = pool.filter(q => !usedQuestionIds.has(q.id));
  const seen = pool.filter(q => usedQuestionIds.has(q.id));
  let picked;
  if (unseen.length >= limit) {
    picked = shuffle(unseen).slice(0, limit);
  } else {
    for (const q of pool) usedQuestionIds.delete(q.id);
    picked = [...shuffle(unseen), ...shuffle(seen).slice(0, limit - unseen.length)];
  }
  for (const q of picked) usedQuestionIds.add(q.id);

  game.deck = picked;
  game.qIndex = 0;
  game.scores = Array(setup.playerCount).fill(0);
  game.wins = Array(setup.playerCount).fill(0);
  game.errSum = Array(setup.playerCount).fill(0);
  game.errCount = Array(setup.playerCount).fill(0);
  game.bestCall = Array(setup.playerCount).fill(null);
  startRound(0);
  setScreen('play');
}

function startRound(idx) {
  game.qIndex = idx;
  game.guesses = {};
  const shift = idx % setup.playerCount;
  game.turnOrder = Array.from({ length: setup.playerCount }, (_, k) => (k + shift) % setup.playerCount);
  game.turnPos = 0;
  game.activePlayer = game.turnOrder[0];
  initDialValueForCurrentPlayer();
}

function currentQuestion() {
  return game.deck[game.qIndex] || QUESTIONS[0];
}

function initDialValueForCurrentPlayer() {
  const q = currentQuestion();
  if (!setup.blindMode && Object.hasOwn(game.guesses, game.activePlayer)) {
    game.currentVal = clampAndSnap(game.guesses[game.activePlayer], q);
  } else {
    // Neutral midpoint so we never spoil the answer or leak blind guesses
    game.currentVal = clampAndSnap((q.min + q.max) / 2, q);
  }
  const ratio = (game.currentVal - q.min) / (q.max - q.min || 1);
  game.dialAngle = ratio * Math.PI * 2;
}

function openReestModal(pIdx) {
  reestPlayerIdx = pIdx;
  const t = ui();
  el('reestHeading').textContent = formatStr(t.reestTitle, { name: playerDisplayName(pIdx) });
  el('reestSub').textContent = t.reestSub;
  el('reestModal').hidden = false;
}

function createLockSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'lock-ico');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const rect = document.createElementNS(ns, 'rect');
  rect.setAttribute('x', '4');
  rect.setAttribute('y', '11');
  rect.setAttribute('width', '16');
  rect.setAttribute('height', '10');
  rect.setAttribute('rx', '2');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M8 11V7a4 4 0 0 1 8 0v4');
  svg.append(rect, path);
  return svg;
}

function renderPlay() {
  const t = ui();
  const q = currentQuestion();
  const unitText = pickLocalized(q.unit);
  const packTitle = (t.packs[q.pack] || t.packs[setup.pack] || [q.pack])[0];
  const doneCount = Object.keys(game.guesses).length;

  el('qProgress').textContent = formatStr(t.questionOf, { i: game.qIndex + 1, total: game.deck.length });
  el('qPackTag').textContent = packTitle;
  el('lockedSummary').textContent = formatStr(t.lockedCount, { done: doneCount, total: setup.playerCount });

  // Turn strip
  const strip = el('turnStrip');
  strip.replaceChildren();
  for (const pIdx of game.turnOrder) {
    const locked = Object.hasOwn(game.guesses, pIdx);
    const active = pIdx === game.activePlayer;
    const blindLocked = setup.blindMode && locked;
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'turn-pill' + (active ? ' active' : locked ? ' done' : '') + (blindLocked ? ' blind-locked' : '');
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = PLAYER_COLORS[pIdx % PLAYER_COLORS.length];
    const lbl = document.createElement('span');
    lbl.textContent = playerDisplayName(pIdx) + (locked && !blindLocked ? ' ✓' : '');
    pill.append(dot, lbl);
    if (blindLocked) {
      pill.appendChild(createLockSvg());
      pill.setAttribute('aria-label', formatStr(t.reestAria, { name: playerDisplayName(pIdx) }));
    }
    pill.addEventListener('click', () => {
      if (active) return;
      if (blindLocked) {
        openReestModal(pIdx);
        return;
      }
      game.activePlayer = pIdx;
      initDialValueForCurrentPlayer();
      renderPlay();
    });
    strip.appendChild(pill);
  }

  el('activePlayerDot').style.background = PLAYER_COLORS[game.activePlayer % PLAYER_COLORS.length];
  el('turnLabel').textContent = formatStr(t.turnOf, { name: playerDisplayName(game.activePlayer) });
  el('questionText').textContent = pickLocalized(q.q);
  el('readoutUnit').textContent = unitText;
  el('rangeCaption').textContent = `${t.rangeLabel} ${formatNum(q.min, q.step)} – ${formatNum(q.max, q.step)} ${unitText}`;

  const slider = el('quickScrubber');
  slider.min = String(q.min);
  slider.max = String(q.max);
  slider.step = String(q.step);
  el('scrubStepHint').textContent = formatStr(t.scrubStep, { step: formatNum(q.step, q.step), unit: unitText });

  const canvas = el('dialCanvas');
  canvas.setAttribute('aria-valuemin', String(q.min));
  canvas.setAttribute('aria-valuemax', String(q.max));

  const big = q.step * 10;
  el('btnStepDownBig').textContent = `−${formatNum(big, q.step)}`;
  el('btnStepUpBig').textContent = `+${formatNum(big, q.step)}`;

  const noteEl = el('othersLockedNote');
  if (!setup.blindMode && doneCount > 0) {
    noteEl.textContent = formatStr(t.othersLockedNote, { n: doneCount });
    noteEl.hidden = false;
  } else {
    noteEl.hidden = true;
  }

  syncDialReadout();
  scheduleDialDraw();
}

function syncDialReadout() {
  const t = ui();
  const q = currentQuestion();
  const valStr = formatNum(game.currentVal, q.step);
  const unitText = pickLocalized(q.unit);
  el('dialCenterVal').textContent = valStr;
  el('quickScrubber').value = String(game.currentVal);
  const canvas = el('dialCanvas');
  canvas.setAttribute('aria-valuenow', String(game.currentVal));
  canvas.setAttribute('aria-valuetext', `${valStr} ${unitText}`);

  const allOthersLocked = Object.keys(game.guesses).filter(k => Number(k) !== game.activePlayer).length >= setup.playerCount - 1;
  el('btnLockText').textContent = allOthersLocked
    ? t.revealBtn
    : formatStr(t.lockBtn, { val: valStr, unit: unitText });
}

function setDialValue(newVal, playTick = false, direction = 1) {
  const q = currentQuestion();
  const snapped = clampAndSnap(newVal, q);
  if (snapped === game.currentVal) return false;
  game.currentVal = snapped;
  syncDialReadout();
  scheduleDialDraw();
  if (playTick) {
    playRatchetTick(direction);
    try { navigator.vibrate?.(5); } catch { /* ignore */ }
  }
  return true;
}

function nudgeDial(stepsDelta) {
  const q = currentQuestion();
  const target = game.currentVal + stepsDelta * q.step;
  const changed = setDialValue(target, true, stepsDelta >= 0 ? 1 : -1);
  if (changed) {
    game.dialAngle += stepsDelta * ((Math.PI * 2) / 60);
    scheduleDialDraw();
  }
}

// ==================== CANVAS PRECISION RATCHET DIAL ====================
function scheduleDialDraw() {
  if (dialRafId) return;
  dialRafId = requestAnimationFrame(() => {
    dialRafId = 0;
    drawDialCanvas();
  });
}

function drawDialCanvas() {
  const canvas = el('dialCanvas');
  if (!canvas || currentScreen !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const size = Math.max(180, Math.round(rect.width || 300));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.48;
  const q = currentQuestion();
  const ratio = (game.currentVal - q.min) / (q.max - q.min || 1);

  // Outer machined shadow disc
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = '#EAE5D9';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#9B9382';
  ctx.stroke();

  // Rotating knurled ring notches (96 teeth)
  const teeth = 96;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(game.dialAngle);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const isMajor = i % 8 === 0;
    const rOut = R - 3;
    const rIn = isMajor ? R - 13 : R - 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.strokeStyle = isMajor ? '#171614' : '#9B9382';
    ctx.stroke();
  }
  ctx.restore();

  // Recessed dark track ring showing normalized progress (0% -> 100%)
  const trackR = R - 23;
  ctx.beginPath();
  ctx.arc(cx, cy, trackR, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#D4CEC0';
  ctx.stroke();

  const startArc = -Math.PI * 0.5;
  const endArc = startArc + Math.max(0.015, ratio) * Math.PI * 2;
  ctx.beginPath();
  ctx.arc(cx, cy, trackR, startArc, endArc);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#B9381E';
  ctx.stroke();
  ctx.lineCap = 'butt';

  // Inner paper-white dial face
  const faceR = R - 32;
  ctx.beginPath();
  ctx.arc(cx, cy, faceR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#D4CEC0';
  ctx.stroke();

  // Scale ticks inside face (rotating subtly with value angle for tactile feel)
  const ticks = 60;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(game.dialAngle);
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const major = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (faceR - (major ? 14 : 8)), Math.sin(a) * (faceR - (major ? 14 : 8)));
    ctx.lineTo(Math.cos(a) * (faceR - 3), Math.sin(a) * (faceR - 3));
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.strokeStyle = major ? '#171614' : '#B6AE9E';
    ctx.stroke();
  }
  ctx.restore();

  // Show locked markers from other players if blind mode is OFF
  if (!setup.blindMode) {
    for (const [k, val] of Object.entries(game.guesses)) {
      const pIdx = Number(k);
      if (pIdx === game.activePlayer) continue;
      const pr = (val - q.min) / (q.max - q.min || 1);
      const pa = startArc + pr * Math.PI * 2;
      const px = cx + Math.cos(pa) * trackR;
      const py = cy + Math.sin(pa) * trackR;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = PLAYER_COLORS[pIdx % PLAYER_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    }
  }

  // Active knob pip on track ring
  const kx = cx + Math.cos(endArc) * trackR;
  const ky = cy + Math.sin(endArc) * trackR;
  ctx.beginPath();
  ctx.arc(kx, ky, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#171614';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Fixed 12 o'clock vernier red triangle index
  ctx.beginPath();
  ctx.moveTo(cx, cy - R + 18);
  ctx.lineTo(cx - 7, cy - R + 3);
  ctx.lineTo(cx + 7, cy - R + 3);
  ctx.closePath();
  ctx.fillStyle = '#B9381E';
  ctx.fill();
}

function pointerAngleOnCanvas(e) {
  const rect = el('dialCanvas').getBoundingClientRect();
  return Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
}

function initDialPointerEvents() {
  const canvas = el('dialCanvas');
  canvas.addEventListener('pointerdown', e => {
    if (currentScreen !== 'play') return;
    ensureAudio();
    dialDragging = true;
    dialLastAngle = pointerAngleOnCanvas(e);
    dialAccumRad = 0;
    canvas.classList.add('dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });

  canvas.addEventListener('pointermove', e => {
    if (!dialDragging || currentScreen !== 'play') return;
    const ang = pointerAngleOnCanvas(e);
    let delta = ang - dialLastAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    dialLastAngle = ang;

    const q = currentQuestion();
    // Physical mechanical stop when already pinned at min or max
    if ((delta > 0 && game.currentVal >= q.max) || (delta < 0 && game.currentVal <= q.min)) {
      dialAccumRad = 0;
      return;
    }

    const totalSteps = Math.max(1, Math.round((q.max - q.min) / q.step));
    const stepsPerTurn = totalSteps <= 64
      ? Math.max(24, totalSteps)
      : Math.max(64, Math.round(totalSteps * 0.5));
    const radPerStep = (Math.PI * 2) / stepsPerTurn;

    dialAccumRad += delta;
    const steps = Math.trunc(dialAccumRad / radPerStep);
    if (steps !== 0) {
      dialAccumRad -= steps * radPerStep;
      const moved = setDialValue(game.currentVal + steps * q.step, true, steps > 0 ? 1 : -1);
      if (moved) {
        game.dialAngle += delta;
        scheduleDialDraw();
      } else {
        dialAccumRad = 0;
      }
    } else {
      game.dialAngle += delta;
      scheduleDialDraw();
    }
  });

  const endDrag = e => {
    if (!dialDragging) return;
    dialDragging = false;
    canvas.classList.remove('dragging');
    try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Keyboard support directly on dial canvas
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      nudgeDial(e.shiftKey ? 10 : 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      nudgeDial(e.shiftKey ? -10 : -1);
    }
  });
}

function bindHoldButton(btnId, steps) {
  const btn = el(btnId);
  const stop = () => {
    if (holdRepeatDelay) { clearTimeout(holdRepeatDelay); holdRepeatDelay = null; }
    if (holdRepeatTimer) { clearInterval(holdRepeatTimer); holdRepeatTimer = null; }
  };
  btn.addEventListener('pointerdown', e => {
    if (e.button && e.button !== 0) return;
    stop();
    ensureAudio();
    nudgeDial(steps);
    holdRepeatDelay = setTimeout(() => {
      holdRepeatTimer = setInterval(() => nudgeDial(steps), 75);
    }, 320);
  });
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointercancel', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      nudgeDial(steps);
    }
  });
}

// ==================== LOCKING & SCORING ====================
function lockCurrentGuess() {
  ensureAudio();
  const prevIdx = game.activePlayer;
  game.guesses[prevIdx] = game.currentVal;
  playLockSound();

  // Find next unlocked player following turnOrder
  const nextIdx = game.turnOrder.find(p => !Object.hasOwn(game.guesses, p));
  if (nextIdx === undefined) {
    computeRoundScores();
    playRevealChord();
    setScreen('reveal');
    return;
  }

  game.activePlayer = nextIdx;
  initDialValueForCurrentPlayer();

  if (setup.blindMode) {
    const t = ui();
    el('passSub').textContent = formatStr(t.passSub, { prev: playerDisplayName(prevIdx) });
    el('btnPassConfirmText').textContent = formatStr(t.passNext, { name: playerDisplayName(nextIdx) });
    el('passModal').hidden = false;
  } else {
    renderPlay();
  }
}

function computeRoundScores() {
  const q = currentQuestion();
  const span = Math.max(q.max - q.min, 1e-6);
  const useSpanPct = Boolean(q.isYear) || q.answer === 0;
  const rows = [];

  for (let i = 0; i < setup.playerCount; i++) {
    const guess = Object.hasOwn(game.guesses, i) ? game.guesses[i] : clampAndSnap((q.min + q.max) / 2, q);
    const absErr = Math.abs(guess - q.answer);
    const pctErr = useSpanPct
      ? (absErr / span) * 100
      : (absErr / Math.abs(q.answer)) * 100;
    rows.push({ idx: i, guess, absErr, pctErr, pts: 0, isClosest: false, isExact: false });
  }

  const minErr = Math.min(...rows.map(r => r.absErr));
  const maxErr = Math.max(...rows.map(r => r.absErr));
  for (const r of rows) {
    if (Math.abs(r.absErr - minErr) < 1e-9) {
      r.isClosest = true;
      r.pts = 100;
      game.wins[r.idx] += 1;
    } else if (maxErr > minErr) {
      const ratio = 1 - (r.absErr - minErr) / (maxErr - minErr);
      r.pts = Math.max(10, Math.round(10 + ratio * 75));
    } else {
      r.pts = 100;
    }
    if (r.pctErr <= 2) {
      r.isExact = true;
      r.pts += 30;
    }
    game.scores[r.idx] += r.pts;
    game.errSum[r.idx] += r.pctErr;
    game.errCount[r.idx] += 1;
    const prevBest = game.bestCall[r.idx];
    if (!prevBest || r.pctErr < prevBest.errPct) {
      game.bestCall[r.idx] = { qText: pickLocalized(q.q), errPct: r.pctErr };
    }
  }

  rows.sort((a, b) => a.absErr - b.absErr || b.pts - a.pts);
  game.lastRoundResults = rows;
}

// ==================== SCREEN 3: REVEAL ====================
function renderReveal() {
  const t = ui();
  const q = currentQuestion();
  const unitText = pickLocalized(q.unit);
  const packTitle = (t.packs[q.pack] || t.packs[setup.pack] || [q.pack])[0];

  el('revProgress').textContent = formatStr(t.questionOf, { i: game.qIndex + 1, total: game.deck.length });
  el('revPackTag').textContent = packTitle;
  el('revQuestionText').textContent = pickLocalized(q.q);
  el('revealAnswerVal').textContent = formatNum(q.answer, q.step);
  el('revealAnswerUnit').textContent = unitText;
  el('revealNote').textContent = pickLocalized(q.note) || '';

  const isLast = game.qIndex >= game.deck.length - 1;
  el('btnNextQText').textContent = isLast ? t.finishBtn : t.nextQBtn;

  drawRevealRuler(q, game.lastRoundResults);

  const list = el('revealResults');
  list.replaceChildren();
  game.lastRoundResults.forEach((r, pos) => {
    const row = document.createElement('div');
    row.className = 'result-row' + (r.isClosest ? ' winner' : '');

    const left = document.createElement('div');
    left.className = 'res-left';
    const rank = document.createElement('span');
    rank.className = 'res-rank';
    rank.textContent = String(pos + 1);
    const bar = document.createElement('span');
    bar.className = 'res-color';
    bar.style.background = PLAYER_COLORS[r.idx % PLAYER_COLORS.length];

    const info = document.createElement('div');
    info.className = 'res-info';
    const nameLine = document.createElement('div');
    nameLine.className = 'res-name-line';
    const pid = document.createElement('span');
    pid.className = 'res-player-id';
    pid.style.background = PLAYER_COLORS[r.idx % PLAYER_COLORS.length];
    pid.textContent = '#' + (r.idx + 1);
    const name = document.createElement('span');
    name.className = 'res-name';
    name.textContent = playerDisplayName(r.idx);
    nameLine.append(pid, name);
    if (r.isClosest) {
      const badge = document.createElement('span');
      badge.className = 'res-tag';
      badge.textContent = t.closestBadge;
      nameLine.appendChild(badge);
    }
    if (r.isExact) {
      const bonus = document.createElement('span');
      bonus.className = 'res-tag bonus';
      bonus.textContent = t.exactBonus;
      nameLine.appendChild(bonus);
    }
    const detail = document.createElement('span');
    detail.className = 'res-detail mono';
    const errText = q.isYear
      ? formatStr(t.errAbs, { v: formatNum(r.absErr, q.step), unit: unitText })
      : formatStr(t.errPct, { v: formatPct(r.pctErr) });
    detail.textContent = `${errText} · ${formatStr(t.totalPts, { pts: game.scores[r.idx] })}`;
    info.append(nameLine, detail);
    left.append(rank, bar, info);

    const right = document.createElement('div');
    right.className = 'res-right';
    const guessEl = document.createElement('span');
    guessEl.className = 'res-guess';
    guessEl.textContent = `${formatNum(r.guess, q.step)} ${unitText}`;
    const ptsEl = document.createElement('span');
    ptsEl.className = 'res-pts';
    ptsEl.textContent = formatStr(t.ptsEarned, { pts: r.pts });
    right.append(guessEl, ptsEl);

    row.append(left, right);
    list.appendChild(row);
  });
}

function drawRevealRuler(q, results) {
  const svg = el('revealRuler');
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    return n;
  };
  svg.replaceChildren();

  const W = 640;
  const H = 210;
  const padX = 36;
  const axisY = 128;
  const span = q.max - q.min || 1;
  const toX = v => padX + ((v - q.min) / span) * (W - padX * 2);

  // Subtle background band
  svg.appendChild(mk('rect', { x: 0, y: 0, width: W, height: H, rx: 10, fill: '#F9F7F2' }));

  // Ruler ticks (20 intervals)
  for (let i = 0; i <= 20; i++) {
    const tx = padX + (i / 20) * (W - padX * 2);
    const major = i % 5 === 0;
    svg.appendChild(mk('line', {
      x1: tx, y1: axisY, x2: tx, y2: axisY + (major ? 14 : 7),
      stroke: major ? '#5C574E' : '#B6AE9E', 'stroke-width': major ? 1.6 : 1
    }));
  }
  // Baseline
  svg.appendChild(mk('line', { x1: padX, y1: axisY, x2: W - padX, y2: axisY, stroke: '#171614', 'stroke-width': 2 }));

  // Min / Mid / Max labels
  const labels = [
    { x: padX, anchor: 'start', text: formatNum(q.min, q.step) },
    { x: W / 2, anchor: 'middle', text: formatNum((q.min + q.max) / 2, q.step) },
    { x: W - padX, anchor: 'end', text: formatNum(q.max, q.step) }
  ];
  for (const lb of labels) {
    const txt = mk('text', {
      x: lb.x, y: axisY + 34, 'text-anchor': lb.anchor,
      fill: '#5C574E', 'font-size': 13, 'font-family': 'ui-monospace, Consolas, monospace'
    });
    txt.textContent = lb.text;
    svg.appendChild(txt);
  }

  // Player error bands & staggered flag pins (sorted by x so neighboring tags alternate vertical tiers)
  const ansX = toX(q.answer);
  const byX = results.slice().sort((a, b) => a.guess - b.guess);
  const tiers = [82, 54, 28];
  const lastAtTier = [-999, -999, -999];

  for (const r of byX) {
    const gx = toX(r.guess);
    const col = PLAYER_COLORS[r.idx % PLAYER_COLORS.length];

    // Error connector line on axis
    svg.appendChild(mk('line', {
      x1: gx, y1: axisY, x2: ansX, y2: axisY,
      stroke: col, 'stroke-width': 4, 'stroke-opacity': 0.25
    }));

    // Pick tier with space
    let tierIdx = 0;
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      if (gx - lastAtTier[tIdx] > 66) { tierIdx = tIdx; break; }
      tierIdx = tIdx;
    }
    const labelY = tiers[tierIdx];
    lastAtTier[tierIdx] = gx;

    svg.appendChild(mk('line', {
      x1: gx, y1: axisY, x2: gx, y2: labelY + 10,
      stroke: col, 'stroke-width': 1.8
    }));
    svg.appendChild(mk('circle', {
      cx: gx, cy: axisY, r: 5.5, fill: col, stroke: '#FFFFFF', 'stroke-width': 1.8
    }));
    const badgeW = 46;
    const bx = Math.max(8, Math.min(W - badgeW - 8, gx - badgeW / 2));
    svg.appendChild(mk('rect', {
      x: bx, y: labelY - 12, width: badgeW, height: 22, rx: 5, fill: col
    }));
    const pTxt = mk('text', {
      x: bx + badgeW / 2, y: labelY + 3, 'text-anchor': 'middle',
      fill: '#FFFFFF', 'font-size': 11, 'font-weight': 700,
      'font-family': 'ui-monospace, Consolas, monospace'
    });
    pTxt.textContent = '#' + (r.idx + 1);
    svg.appendChild(pTxt);
  }

  // Correct answer red vernier line on top
  svg.appendChild(mk('line', {
    x1: ansX, y1: 12, x2: ansX, y2: axisY + 20,
    stroke: '#B9381E', 'stroke-width': 3, 'stroke-dasharray': '5,3'
  }));
  svg.appendChild(mk('polygon', {
    points: `${ansX - 7},${axisY + 2} ${ansX + 7},${axisY + 2} ${ansX},${axisY + 13}`,
    fill: '#B9381E'
  }));
  const ansPillW = 88;
  const ax = Math.max(8, Math.min(W - ansPillW - 8, ansX - ansPillW / 2));
  svg.appendChild(mk('rect', {
    x: ax, y: axisY + 42, width: ansPillW, height: 26, rx: 6, fill: '#B9381E'
  }));
  const ansTxt = mk('text', {
    x: ax + ansPillW / 2, y: axisY + 60, 'text-anchor': 'middle',
    fill: '#FFFFFF', 'font-size': 13, 'font-weight': 700,
    'font-family': 'ui-monospace, Consolas, monospace'
  });
  ansTxt.textContent = formatNum(q.answer, q.step);
  svg.appendChild(ansTxt);
}

// ==================== SCREEN 4: SUMMARY ====================
function rankedStandings() {
  return Array.from({ length: setup.playerCount }, (_, i) => {
    const count = game.errCount[i] || 1;
    return {
      idx: i,
      score: game.scores[i] || 0,
      wins: game.wins[i] || 0,
      avgErr: (game.errSum[i] || 0) / count,
      best: game.bestCall[i] || null
    };
  }).sort((a, b) => b.score - a.score || a.avgErr - b.avgErr || b.wins - a.wins);
}

function renderSummary() {
  const t = ui();
  const rows = rankedStandings();
  if (!rows.length) return;
  const topScore = rows[0].score;
  const topErr = rows[0].avgErr;
  const champs = rows.filter(r => r.score === topScore && Math.abs(r.avgErr - topErr) < 0.05);

  if (champs.length === 1) {
    el('championName').textContent = formatStr(t.winnerTitle, { name: playerDisplayName(champs[0].idx) });
  } else {
    el('championName').textContent = formatStr(t.winnerTie, {
      names: champs.map(c => playerDisplayName(c.idx)).join(' · ')
    });
  }
  el('championStats').textContent = formatStr(t.winnerStats, {
    pts: champs[0].score,
    err: formatPct(champs[0].avgErr),
    wins: champs[0].wins
  });

  const list = el('summaryList');
  list.replaceChildren();
  rows.forEach((r, pos) => {
    const row = document.createElement('div');
    row.className = 'result-row' + (pos === 0 ? ' winner' : '');

    const left = document.createElement('div');
    left.className = 'res-left';
    const rank = document.createElement('span');
    rank.className = 'res-rank';
    rank.textContent = String(pos + 1);
    const bar = document.createElement('span');
    bar.className = 'res-color';
    bar.style.background = PLAYER_COLORS[r.idx % PLAYER_COLORS.length];

    const info = document.createElement('div');
    info.className = 'res-info';
    const name = document.createElement('span');
    name.className = 'res-name';
    name.textContent = playerDisplayName(r.idx);
    const detail = document.createElement('span');
    detail.className = 'res-detail mono';
    detail.textContent = `${formatStr(t.avgErr, { v: formatPct(r.avgErr) })} · ${formatStr(t.winsCount, { n: r.wins })}`;
    info.append(name, detail);
    if (r.best) {
      const best = document.createElement('span');
      best.className = 'res-detail';
      best.textContent = formatStr(t.bestCall, { q: r.best.qText.slice(0, 26), err: formatPct(r.best.errPct) });
      info.appendChild(best);
    }
    left.append(rank, bar, info);

    const right = document.createElement('div');
    right.className = 'res-right';
    const pts = document.createElement('span');
    pts.className = 'res-guess';
    pts.textContent = formatStr(t.totalPts, { pts: r.score });
    right.appendChild(pts);

    row.append(left, right);
    list.appendChild(row);
  });
}

// ==================== CUSTOM QUESTIONS PARSER ====================
function parseCustomLines(text) {
  const t = ui();
  const lines = text.split(/\r?\n/).map((line, i) => ({ raw: line.trim(), num: i + 1 })).filter(l => l.raw);
  if (!lines.length) return { error: t.customEmptyErr, items: [] };
  const items = [];
  for (const { raw, num } of lines) {
    const cols = raw.split('|').map(s => s.trim());
    if (cols.length < 5) {
      return { error: formatStr(t.customErrLine, { line: num, reason: t.customErrCols }), items: [] };
    }
    const [prompt, ansRaw, unit, minRaw, maxRaw, note] = cols;
    const answer = Number(ansRaw.replaceAll(',', ''));
    const min = Number(minRaw.replaceAll(',', ''));
    const max = Number(maxRaw.replaceAll(',', ''));
    if (!prompt || !unit || !Number.isFinite(answer) || !Number.isFinite(min) || !Number.isFinite(max)) {
      return { error: formatStr(t.customErrLine, { line: num, reason: t.customErrNum }), items: [] };
    }
    if (!(min < max && answer >= min && answer <= max)) {
      return { error: formatStr(t.customErrLine, { line: num, reason: t.customErrRange }), items: [] };
    }
    const isYear = /^(1[0-9]{3}|20[0-9]{2}|2100)$/.test(ansRaw.trim()) && /年|year/i.test(unit);
    items.push({
      id: 'custom-' + num,
      pack: 'custom',
      min, max,
      step: isYear ? 1 : computeAutoStep(min, max, answer),
      answer,
      isYear,
      unit: { 'zh-TW': unit, en: unit },
      q: { 'zh-TW': prompt, en: prompt },
      note: { 'zh-TW': note || '', en: note || '' }
    });
  }
  return { error: '', items };
}

// ==================== SHARE / COPY ====================
async function shareText(text) {
  if (navigator.share) {
    try {
      await navigator.share({ title: ui().appName, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(ui().copied);
      return;
    }
  } catch { /* fall back below */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    const ok = document.execCommand('copy');
    showToast(ok ? ui().copied : ui().copyFail);
  } catch {
    showToast(ui().copyFail);
  } finally {
    ta.remove();
  }
}

function buildShareUrl() {
  return location.protocol.startsWith('http')
    ? location.origin + location.pathname
    : 'https://peterkuo.github.io/life-dial/';
}

// ==================== EVENT WIRING ====================
function bindEvents() {
  // Language selector
  el('language').addEventListener('change', e => {
    const val = e.target.value;
    manualLang = val && Object.hasOwn(messages, val) ? val : '';
    if (manualLang) safeSet(LANG_KEY, manualLang);
    else safeRemove(LANG_KEY);
    applyLanguage();
  });

  // Sound toggle
  el('btnSound').addEventListener('click', () => {
    setup.sound = !setup.sound;
    saveSetup();
    updateSoundButton();
    if (setup.sound) {
      ensureAudio();
      playRatchetTick(1);
    } else {
      suspendAudio();
    }
  });

  // Help dialog
  const dialog = el('helpDialog');
  el('help').addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });

  // Restart top button & modal
  el('btnRestartTop').addEventListener('click', () => {
    el('restartModal').hidden = false;
  });
  el('btnRestartCancel').addEventListener('click', () => {
    el('restartModal').hidden = true;
  });
  el('btnRestartConfirm').addEventListener('click', () => {
    el('restartModal').hidden = true;
    setScreen('setup');
  });

  // Setup controls
  el('btnPMinus').addEventListener('click', () => {
    if (setup.playerCount > MIN_PLAYERS) {
      setup.playerCount -= 1;
      saveSetup();
      renderSetup();
    }
  });
  el('btnPPlus').addEventListener('click', () => {
    if (setup.playerCount < MAX_PLAYERS) {
      setup.playerCount += 1;
      saveSetup();
      renderSetup();
    }
  });
  for (const btn of el('roundsGroup').querySelectorAll('.seg-btn')) {
    btn.addEventListener('click', () => {
      setup.roundChoice = btn.dataset.rounds;
      saveSetup();
      renderSetup();
    });
  }
  el('chkBlindMode').addEventListener('change', e => {
    setup.blindMode = Boolean(e.target.checked);
    saveSetup();
  });
  el('btnStartGame').addEventListener('click', startGame);
  el('btnShareApp').addEventListener('click', () => {
    shareText(formatStr(ui().shareMsg, { url: buildShareUrl() }));
  });

  // Rename modal
  el('btnRenameCancel').addEventListener('click', () => {
    el('renameModal').hidden = true;
    renameIndex = -1;
  });
  el('btnRenameSave').addEventListener('click', saveRename);
  el('renameInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveRename();
    }
  });

  // Pass modal
  el('btnPassConfirm').addEventListener('click', () => {
    el('passModal').hidden = true;
    renderPlay();
  });

  // Blind re-estimate confirm modal
  el('btnReestCancel').addEventListener('click', () => {
    el('reestModal').hidden = true;
    reestPlayerIdx = -1;
  });
  el('btnReestConfirm').addEventListener('click', () => {
    const targetIdx = reestPlayerIdx;
    el('reestModal').hidden = true;
    reestPlayerIdx = -1;
    if (targetIdx >= 0 && targetIdx < setup.playerCount) {
      delete game.guesses[targetIdx];
      game.activePlayer = targetIdx;
      initDialValueForCurrentPlayer();
      renderPlay();
    }
  });

  // Toast Undo button
  el('toastUndo').addEventListener('click', () => {
    const fn = toastUndoFn;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    hideToast();
    if (typeof fn === 'function') fn();
  });

  // Dial controls
  initDialPointerEvents();
  bindHoldButton('btnStepDownBig', -10);
  bindHoldButton('btnStepDown', -1);
  bindHoldButton('btnStepUp', 1);
  bindHoldButton('btnStepUpBig', 10);

  el('quickScrubber').addEventListener('input', e => {
    ensureAudio();
    const q = currentQuestion();
    const val = Number(e.target.value);
    const dir = val >= game.currentVal ? 1 : -1;
    if (setDialValue(val, true, dir)) {
      const ratio = (game.currentVal - q.min) / (q.max - q.min || 1);
      game.dialAngle = ratio * Math.PI * 2;
      scheduleDialDraw();
    }
  });

  el('btnLockGuess').addEventListener('click', lockCurrentGuess);

  // Reveal & summary
  el('btnNextQuestion').addEventListener('click', () => {
    if (game.qIndex >= game.deck.length - 1) {
      playRevealChord();
      setScreen('summary');
    } else {
      startRound(game.qIndex + 1);
      setScreen('play');
    }
  });
  el('btnPlayAgain').addEventListener('click', startGame);
  el('btnBackSetup').addEventListener('click', () => setScreen('setup'));
  el('btnShareResult').addEventListener('click', () => {
    const t = ui();
    const rows = rankedStandings();
    const lines = [t.resultHeader];
    rows.forEach((r, idx) => {
      lines.push(formatStr(t.resultRow, {
        rank: idx + 1,
        name: playerDisplayName(r.idx),
        pts: r.score,
        err: formatPct(r.avgErr),
        wins: r.wins
      }));
    });
    lines.push(buildShareUrl());
    shareText(lines.join('\n'));
  });

  // Custom question importer
  el('btnCustomSample').addEventListener('click', () => {
    el('customInput').value = ui().customPlaceholder;
    el('customError').hidden = true;
  });
  el('btnCustomSave').addEventListener('click', () => {
    const res = parseCustomLines(el('customInput').value);
    const errEl = el('customError');
    if (res.error) {
      errEl.textContent = res.error;
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    customQuestions = res.items;
    try { safeSet(CUSTOM_KEY, JSON.stringify(customQuestions)); } catch { /* ignore */ }
    setup.pack = 'custom';
    saveSetup();
    el('customStatus').textContent = formatStr(ui().customLoaded, { n: customQuestions.length });
    showToast(formatStr(ui().customSaved, { n: customQuestions.length }));
    renderSetup();
  });
  el('btnCustomClear').addEventListener('click', () => {
    const prevQuestions = customQuestions.slice();
    const prevInput = el('customInput').value;
    const prevPack = setup.pack;
    customQuestions = [];
    el('customInput').value = '';
    el('customError').hidden = true;
    safeRemove(CUSTOM_KEY);
    if (setup.pack === 'custom') setup.pack = 'all';
    saveSetup();
    el('customStatus').textContent = ui().customEmpty;
    renderSetup();
    if (prevQuestions.length > 0 || prevInput.trim()) {
      showToast(ui().customCleared, {
        undoLabel: ui().undoBtn,
        onUndo: () => {
          customQuestions = prevQuestions;
          el('customInput').value = prevInput;
          if (customQuestions.length > 0) {
            try { safeSet(CUSTOM_KEY, JSON.stringify(customQuestions)); } catch { /* ignore */ }
            if (prevPack === 'custom') {
              setup.pack = 'custom';
              saveSetup();
            }
          }
          el('customStatus').textContent = customQuestions.length
            ? formatStr(ui().customLoaded, { n: customQuestions.length })
            : ui().customEmpty;
          showToast(formatStr(ui().customRestored, { n: customQuestions.length }));
          renderSetup();
        }
      });
    } else {
      showToast(ui().customCleared);
    }
  });

  // Error boundary
  el('btnErrorReload').addEventListener('click', () => location.reload());
  el('btnErrorReset').addEventListener('click', () => {
    safeRemove(STORE_KEY);
    safeRemove(CUSTOM_KEY);
    safeRemove(LANG_KEY);
    location.reload();
  });
  el('btnErrorClose').addEventListener('click', () => {
    el('errorBoundary').hidden = true;
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === 'Escape') {
      if (dialog.open) dialog.close();
      else if (!el('renameModal').hidden) { el('renameModal').hidden = true; renameIndex = -1; }
      else if (!el('reestModal').hidden) { el('reestModal').hidden = true; reestPlayerIdx = -1; }
      else if (!el('restartModal').hidden) el('restartModal').hidden = true;
      else if (!el('passModal').hidden) { el('passModal').hidden = true; renderPlay(); }
      return;
    }
    if (typing || dialog.open) return;
    if (e.key === '?') {
      e.preventDefault();
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (currentScreen === 'play' && el('passModal').hidden && el('restartModal').hidden && el('reestModal').hidden) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeDial(e.shiftKey ? -10 : -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeDial(e.shiftKey ? 10 : 1); }
      else if (e.key === 'Enter' && tag !== 'BUTTON') { e.preventDefault(); lockCurrentGuess(); }
    } else if (currentScreen === 'reveal' && e.key === 'Enter' && tag !== 'BUTTON') {
      e.preventDefault();
      el('btnNextQuestion').click();
    }
  });

  window.addEventListener('resize', () => {
    if (currentScreen === 'play') scheduleDialDraw();
  });
}

// ==================== BOOT ====================
loadState();
bindEvents();
applyLanguage();

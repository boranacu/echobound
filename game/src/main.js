// Entry point: application state, navigation, input, the ambient canvas and the
// bridge between the run, combat and UI layers.
import { RNG } from './rng.js';
import { AudioEngine } from './audio.js';
import {
  createRun, saveRun, loadRun, hasSavedRun, clearRun, finishCombat, leaveNode,
} from './engine/run.js';
import { createCombat } from './engine/combat.js';
import { resolveCard, cardCost, newCard, canEvolve } from './engine/cards.js';
import { CLASS_BY_ID } from './data/classes.js';
import { REALM_BY_ACT } from './data/realms.js';
import { RELIC_BY_ID } from './data/relics.js';
import { loadSettings, saveSettings, loadMeta, saveMeta, discover, recordRun, DEFAULT_SETTINGS } from './engine/save.js';
import { q, openModal, closeModal, toast, cardHtml, esc } from './ui/dom.js';
import { renderTitle, renderClassSelect, renderMap, renderReward, renderMerchant, renderRest, renderForge, renderEvent, renderTreasure, renderShrine, renderSummary, handleScreenAction } from './ui/screens.js';
import { renderCodex, renderSettings, renderHowTo, renderCredits, openPause, openCombatHelp, openEvolution, handleEvolutionAction, handleSettingChange, handleMenuAction } from './ui/menus.js';
import { renderCombat, handleCombatAction, combatKeyboard, flashEvents } from './ui/combat.js';
import { elementOf } from './data/elements.js';

const app = {
  settings: loadSettings(),
  meta: loadMeta(),
  audio: null,
  screen: 'title',
  run: null,
  combat: null,
  hasSave: hasSavedRun(),
  lastSummary: null,
  ui: {
    selectedClass: 'pyreborn',
    difficulty: 'woven',
    seed: '',
    codexTab: 'cards',
    selectedCardUid: null,
    targetMode: null,
    forgeMode: 'fuse',
    forgeSelection: [],
    restMode: null,
    metaReturn: null,
  },
};

app.audio = new AudioEngine(app.settings);
document.documentElement.dataset.motion = app.settings.reducedMotion ? 'reduced' : 'full';
document.documentElement.dataset.contrast = app.settings.highContrast ? 'high' : 'normal';

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------
app.render = render;
app.save = save;
app.saveSettings = () => saveSettings(app.settings);
app.applyMotionClass = applyMotionClass;
app.showClassSelect = () => { app.screen = 'class'; app.run = null; app.combat = null; app.render(); };
app.goTitle = () => { app.screen = 'title'; app.run = null; app.combat = null; app.render(); app.audio.startMusic('menu'); };
app.beginRun = beginRun;
app.continueRun = continueRun;
app.afterNodeEnter = afterNodeEnter;
app.afterRunScreen = afterRunScreen;
app.combatFinished = combatFinished;
app.pause = () => openPause(app);
app.showCombatHelp = () => openCombatHelp(app);
app.openEvolution = (uid) => openEvolution(app, uid);
app.openMeta = openMeta;
app.closeMeta = closeMeta;
app.resetSettings = () => { app.settings = { ...DEFAULT_SETTINGS }; saveSettings(app.settings); app.audio.setSettings(app.settings); applyMotionClass(); };
app.abandonRun = () => { clearRun(); app.hasSave = false; app.run = null; app.combat = null; app.goTitle(); };

function openMeta(kind) {
  if (!app.ui.metaReturn) app.ui.metaReturn = { screen: app.screen, runScreen: app.run?.screen ?? null };
  app.screen = kind;
  render();
}
function closeMeta() {
  const back = app.ui.metaReturn;
  app.ui.metaReturn = null;
  app.screen = back?.screen ?? (app.run ? null : 'title');
  if (!app.run && !back) app.screen = 'title';
  render();
}

function applyMotionClass() {
  document.documentElement.dataset.motion = app.settings.reducedMotion ? 'reduced' : 'full';
  document.documentElement.dataset.contrast = app.settings.highContrast ? 'high' : 'normal';
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function render() {
  const root = q('#screen');
  if (!root) return;
  let html = '';
  if (app.screen === 'title') html = renderTitle(app);
  else if (app.screen === 'class') html = renderClassSelect(app);
  else if (app.screen === 'codex') html = renderCodex(app);
  else if (app.screen === 'settings') html = renderSettings(app);
  else if (app.screen === 'howto') html = renderHowTo(app);
  else if (app.screen === 'credits') html = renderCredits(app);
  else if (app.run) {
    const screen = app.run.screen;
    if (screen === 'map') html = renderMap(app);
    else if (screen === 'combat' && app.combat) html = renderCombat(app);
    else if (screen === 'reward') html = renderReward(app);
    else if (screen === 'merchant') html = renderMerchant(app);
    else if (screen === 'rest') html = renderRest(app);
    else if (screen === 'forge') html = renderForge(app);
    else if (screen === 'event') html = renderEvent(app);
    else if (screen === 'shrine') html = renderShrine(app);
    else if (screen === 'treasure') html = renderTreasure(app);
    else if (screen === 'summary') html = renderSummary(app);
    else html = renderMap(app);
  } else html = renderTitle(app);
  root.innerHTML = html;
  document.body.dataset.act = String(app.combat?.act ?? app.run?.act ?? 0);
  document.body.dataset.screen = app.screen ?? app.run?.screen ?? 'title';
  updateMusic();
}

function updateMusic() {
  if (app.screen === 'title' || (!app.run && app.screen !== 'class')) { app.audio.startMusic('menu'); return; }
  if (app.combat && app.run?.screen === 'combat') { app.audio.startMusic('combat'); return; }
  if (app.run) {
    const realm = REALM_BY_ACT.get(app.run.act);
    app.audio.startMusic(realm?.id ?? 'menu');
  }
}

// ---------------------------------------------------------------------------
// Run flow
// ---------------------------------------------------------------------------
function beginRun() {
  const seedInput = document.getElementById('seed-input');
  if (seedInput) app.ui.seed = seedInput.value;
  const run = createRun({ classId: app.ui.selectedClass, difficulty: app.ui.difficulty, seedText: app.ui.seed, tutorial: !app.meta.seenTutorial });
  app.run = run;
  app.combat = null;
  app.screen = null;
  app.ui.summaryRecorded = false;
  app.ui.restMode = null;
  app.ui.forgeSelection = [];
  app.meta.seenTutorial = true;
  saveMeta(app.meta);
  syncMeta();
  save();
  render();
}

function continueRun() {
  const run = loadRun();
  if (!run || run.screen === 'summary') {
    clearRun();
    toast('No saved run could be restored.', 'warn');
    app.hasSave = false;
    render();
    return;
  }
  app.run = run;
  app.screen = null;
  app.combat = run.screen === 'combat' ? (run.combat ?? null) : null;
  if (run.screen === 'combat' && !app.combat) { run.screen = 'map'; }
  if (app.combat) app.ui.lastEventCount = app.combat.events.length;
  render();
}

function afterNodeEnter() {
  if (app.run?.pendingEncounter) startCombat();
  else { app.ui.restMode = null; app.ui.forgeSelection = []; app.afterRunScreen(); }
}

function startCombat() {
  const run = app.run;
  const enc = run.pendingEncounter;
  if (!enc) return;
  app.combat = createCombat(run, enc);
  run.pendingEncounter = null;
  run.screen = 'combat';
  run.combat = app.combat;
  app.ui.selectedCardUid = null;
  app.ui.targetMode = null;
  app.ui.lastEventCount = 0;
  render();
  save();
  const events = app.combat.events.slice(0);
  flashEvents(app, events);
}

function combatFinished(combat) {
  if (app.ui.combatDone) return;
  app.ui.combatDone = true;
  const delay = app.settings.fastCombat ? 250 : 900;
  setTimeout(() => {
    app.ui.combatDone = false;
    finishCombat(app.run, combat);
    app.combat = null;
    if (app.run) app.run.combat = null;
    syncMeta();
    afterRunScreen();
  }, delay);
}

function afterRunScreen() {
  const run = app.run;
  app.ui.restMode = null;
  app.ui.forgeSelection = [];
  if (!run) { render(); return; }
  if (run.screen === 'summary') {
    app.lastSummary = run.summary;
    app.hasSave = false;
    clearRun();
    if (!app.ui.summaryRecorded) {
      app.ui.summaryRecorded = true;
      recordRun(app.meta, { victory: !!run.summary?.victory, act: run.summary?.actReached ?? run.act });
    }
    saveMeta(app.meta);
    app.audio.stopMusic();
    render();
    return;
  }
  if (run.screen === 'combat' && app.combat) { render(); save(); return; }
  render();
  save();
}

function save() {
  if (!app.run || app.run.screen === 'summary') return;
  if (app.combat && app.run.screen === 'combat') {
    // The event log is a feedback record, not gameplay state: keep saves small.
    if (app.combat.events.length > 500) app.combat.events = app.combat.events.slice(-250);
    app.run.combat = app.combat;
  }
  if (saveRun(app.run)) app.hasSave = true;
  syncMeta();
}

function syncMeta() {
  if (!app.run) return;
  let changed = false;
  for (const card of app.run.deck) {
    const id = card.custom?.id ?? card.defId;
    if (!app.meta.discoveredCards.includes(card.defId)) { app.meta.discoveredCards.push(card.defId); changed = true; }
  }
  for (const id of app.run.relics) if (!app.meta.discoveredRelics.includes(id)) { app.meta.discoveredRelics.push(id); changed = true; }
  for (const id of app.run.discoveredResonances ?? []) if (!app.meta.discoveredResonances.includes(id)) { app.meta.discoveredResonances.push(id); changed = true; }
  if (changed) saveMeta(app.meta);
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  app.audio.unlock();
  updateMusic();
  const action = el.dataset.action;
  if (action !== 'close-modal') app.audio.sfx('click');
  if (action === 'close-modal') { closeModal(); return; }
  if (handleEvolutionAction(app, action, el)) return;
  if (handleMenuAction(app, action, el)) return;
  if (app.run?.screen === 'combat' && app.combat) {
    if (handleCombatAction(app, action, el)) return;
  }
  if (handleScreenAction(app, action, el)) { if (app.run) save(); return; }
  if (action === 'card' || action === 'deck-card') {
    const uid = el.dataset.uid;
    const card = app.run?.deck.find((c) => c.uid === uid) ?? (uid?.startsWith('codex-') ? newCard(uid.slice(6), { uid }) : null);
    if (card) openModal(`<div class="card-detail">${cardHtml(card, { showXp: true })}<div class="card-detail-text"><h3>${esc(resolveCard(card).name)}</h3><p>Cost ${cardCost(card)} · ${esc(resolveCard(card).element)}</p><p class="dim">${esc(resolveCard(card).flavor ?? '')}</p>${card.mutations?.length ? `<p class="mut-list">${card.mutations.map((m) => `<span>${esc(m)}</span>`).join('')}</p>` : ''}</div></div>`);
  }
});

document.addEventListener('input', (event) => {
  const t = event.target;
  if (t.id === 'seed-input') { app.ui.seed = t.value; return; }
  if (t.dataset?.setting) handleSettingChange(app, t);
});
document.addEventListener('change', (event) => {
  const t = event.target;
  if (t.dataset?.setting) handleSettingChange(app, t);
});

document.addEventListener('keydown', (event) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (event.key === 'Escape') {
    if (document.getElementById('modal')?.classList.contains('open')) { closeModal(); event.preventDefault(); return; }
    if (app.run?.screen === 'combat' && app.combat) { combatKeyboard(app, 'Escape'); event.preventDefault(); return; }
    if (app.run) { app.pause(); event.preventDefault(); }
    return;
  }
  if (app.run?.screen === 'combat' && app.combat) {
    if (combatKeyboard(app, event.key)) { event.preventDefault(); }
  }
});

window.addEventListener('resize', resizeAmbient);

// ---------------------------------------------------------------------------
// Ambient background canvas
// ---------------------------------------------------------------------------
const canvas = document.getElementById('ambient');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, motes = [], raf = 0;
function resizeAmbient() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rand = new RNG(1337);
  motes = Array.from({ length: 70 }, () => ({ x: rand.next() * W, y: rand.next() * H, r: 0.4 + rand.next() * 1.8, s: 0.05 + rand.next() * 0.25, drift: rand.next() * 0.4 - 0.2, phase: rand.next() * 6.28 }));
}
function palette() {
  const act = app.combat?.act ?? app.run?.act;
  const realm = act ? REALM_BY_ACT.get(act) : null;
  if (realm) return [realm.palette.accent, realm.palette.accent2, realm.palette.fog];
  return ['#ff6a3d', '#b18cff', '#5eead4'];
}
function ambientLoop(t) {
  raf = requestAnimationFrame(ambientLoop);
  if (!W || !H) return;
  ctx.clearRect(0, 0, W, H);
  const [a, b, fog] = palette();
  const reduced = app.settings.reducedMotion;
  for (const m of motes) {
    if (!reduced) {
      m.y -= m.s;
      m.x += m.drift;
      if (m.y < -10) m.y = H + 10;
      if (m.x < -10) m.x = W + 10;
      if (m.x > W + 10) m.x = -10;
    }
    const pulse = 0.5 + 0.5 * Math.sin(t / 1400 + m.phase);
    ctx.globalAlpha = 0.08 + pulse * 0.22;
    ctx.fillStyle = m.phase % 2 > 1 ? a : b;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.035;
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, W, H * 0.5);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
// A fracture in the code should be visible and survivable, never a silent freeze.
window.addEventListener('error', (event) => {
  try { toast(`A fracture in the code: ${esc(event.message ?? 'unknown error')}. You can keep playing.`, 'danger', 4200); } catch { /* nothing left to do */ }
});
window.addEventListener('unhandledrejection', (event) => {
  try { toast(`A promise came unwritten: ${esc(event.reason?.message ?? event.reason ?? 'unknown')}.`, 'danger', 4200); } catch { /* nothing left to do */ }
});

resizeAmbient();
requestAnimationFrame(ambientLoop);
render();
app.audio.startMusic('menu');

// A read-only window into the running game for local play-testing and for the
// screenshot harness. It exposes no network or file access.
window.__ECHO__ = app;

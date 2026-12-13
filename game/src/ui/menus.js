// Menus that can open over any screen: codex, settings, how-to, credits, pause,
// combat reference, and the branching evolution interface.
import { evolveAt, clearRun, removeCardAt } from '../engine/run.js';
import { resolveCard, evolutionOptions, newCard, xpToNext, canEvolve } from '../engine/cards.js';
import { CARDS, CARD_BY_ID } from '../data/cards.js';
import { RELICS, RELIC_BY_ID } from '../data/relics.js';
import { RESONANCES } from '../data/resonance.js';
import { ELEMENTS } from '../data/elements.js';
import { CLASSES } from '../data/classes.js';
import { cardHtml, esc, openModal, closeModal, toast } from './dom.js';
import { relicIconSvg, elementOrb, logoMarkSvg } from './art.js';

// ---------------------------------------------------------------------------
// Codex
// ---------------------------------------------------------------------------
export function renderCodex(app) {
  const tab = app.ui.codexTab ?? 'cards';
  const meta = app.meta;
  return `<div class="codex-screen">
    <header class="screen-head"><div><span class="kicker">The memory archive</span><h2>Codex</h2><p>What you have met is written here. What you have not met is still waiting to be.</p></div><div class="meta-pills"><span>Runs ${meta.runs}</span><span>Victories ${meta.victories}</span><span>Best act ${meta.bestAct}</span></div></header>
    <div class="codex-tabs">${[['cards', `Cards (${meta.discoveredCards.length}/${CARDS.length})`], ['relics', `Relics (${meta.discoveredRelics.length}/${RELICS.length})`], ['resonances', `Resonances (${meta.discoveredResonances.length}/${RESONANCES.length})`]].map(([k, label]) => `<button class="btn ${tab === k ? 'primary' : ''}" data-action="codex-tab" data-tab="${k}">${label}</button>`).join('')}</div>
    ${tab === 'cards' ? codexCards(app) : tab === 'relics' ? codexRelics(app) : codexResonances(app)}
    <div class="screen-foot"><button class="btn primary" data-action="close-meta">Back</button></div>
  </div>`;
}

function codexCards(app) {
  const known = new Set(app.meta.discoveredCards);
  return `<div class="codex-grid cards">${CARDS.map((def) => known.has(def.id) ? `<div class="codex-card">${cardHtml(newCard(def.id, { uid: `codex-${def.id}` }))}</div>` : `<div class="codex-locked" style="--el:${ELEMENTS[def.element]?.color ?? '#555'}"><span>?</span><b>Undiscovered</b><i>${def.element}</i></div>`).join('')}</div>`;
}
function codexRelics(app) {
  const known = new Set(app.meta.discoveredRelics);
  return `<div class="codex-grid relics">${RELICS.map((r) => known.has(r.id) ? `<div class="codex-relic"><span class="big-relic">${relicIconSvg(r)}</span><div><b>${esc(r.name)}</b><p>${esc(r.desc)}</p><i>${esc(r.lore)}</i></div></div>` : `<div class="codex-locked relic"><span>?</span><b>Undiscovered relic</b></div>`).join('')}</div>`;
}
function codexResonances(app) {
  const known = new Set(app.meta.discoveredResonances);
  return `<div class="codex-resonances">${RESONANCES.map((r) => `<div class="res-row ${known.has(r.id) ? 'known' : 'unknown'}">
    <div class="res-seq">${r.seq.map((e) => elementOrb(e)).join('<span class="res-arrow">→</span>')}</div>
    <div class="res-info"><b>${known.has(r.id) ? esc(r.name) : 'Unknown resonance'}</b><p>${known.has(r.id) ? esc(r.desc) : 'Discover it by completing this pattern in combat.'}</p></div>
    <span class="res-tier">${r.seq.length} echoes</span>
  </div>`).join('')}</div>`;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export function renderSettings(app) {
  const s = app.settings;
  return `<div class="settings-screen">
    <header class="screen-head"><div><span class="kicker">Tune the apparatus</span><h2>Settings</h2><p>Preferences persist on this device.</p></div></header>
    <div class="settings-grid">
      <section class="setting-group"><h3>Sound</h3>
        ${slider('master', 'Master volume', s.master)}${slider('music', 'Music', s.music)}${slider('sfx', 'Sound effects', s.sfx)}
        <label class="check-row"><input type="checkbox" data-setting="muted" ${s.muted ? 'checked' : ''}/><span>Mute all audio</span></label>
      </section>
      <section class="setting-group"><h3>Motion and speed</h3>
        ${slider('animationSpeed', 'Animation speed', s.animationSpeed, 0.5, 2, 0.25)}
        <label class="check-row"><input type="checkbox" data-setting="fastCombat" ${s.fastCombat ? 'checked' : ''}/><span>Fast combat feedback</span></label>
        <label class="check-row"><input type="checkbox" data-setting="reducedMotion" ${s.reducedMotion ? 'checked' : ''}/><span>Reduced motion</span></label>
        <label class="check-row"><input type="checkbox" data-setting="screenShake" ${s.screenShake ? 'checked' : ''}/><span>Screen shake</span></label>
        <label class="check-row"><input type="checkbox" data-setting="highContrast" ${s.highContrast ? 'checked' : ''}/><span>High contrast frames</span></label>
      </section>
      <section class="setting-group"><h3>Data</h3>
        <p class="dim">A saved run, the codex and these settings live in this browser's local storage. Nothing is sent anywhere.</p>
        <button class="btn danger" data-action="clear-save">Delete saved run</button>
        <button class="btn ghost" data-action="reset-settings">Reset settings</button>
      </section>
    </div>
    <div class="screen-foot"><button class="btn primary" data-action="close-meta">Back</button></div>
  </div>`;
}
function slider(key, label, value, min = 0, max = 1, step = 0.05) {
  return `<label class="slider-row"><span>${esc(label)}</span><input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${value}"/><b>${value}</b></label>`;
}

// ---------------------------------------------------------------------------
// How to play
// ---------------------------------------------------------------------------
export function renderHowTo(app) {
  return `<div class="howto-screen">
    <header class="screen-head"><div><span class="kicker">A short lesson in remembering</span><h2>How to Play</h2><p>Echobound is a turn-based roguelike deckbuilder. You are a Reality Weaver, and your cards are alive.</p></div></header>
    <div class="howto-grid">
      <section><h3>The run</h3><p>Choose a Weaver, then cross four Shattered Realms. Each realm is a branching map of fights, elites, merchants, rest sites, forges, treasure and strange events. A run ends when you defeat the final boss or fall in battle. Death is not the end: the codex keeps what you learned.</p></section>
      <section><h3>Combat</h3><p>Each turn you draw 5 cards and get 3 Energy. Spend Energy to play cards. Attacks, Block, statuses and summons resolve exactly as the numbers say. When you end your turn, enemies act on their telegraphed intents.</p><p><b>Block</b> absorbs damage and expires at the start of your next turn. <b>Ward</b> and <b>Barrier</b> persist until spent.</p></section>
      <section><h3>Three lanes</h3><p>The battlefield has Left, Center and Right lanes. Melee cards need a target in your lane. You may reposition one lane for free each turn; movement cards can do more. Enemy intents show which lanes they will hit, so position is a real decision.</p></section>
      <section class="chain-section"><h3>The Echo Chain</h3><p>Every card you play leaves an elemental Echo. The <b>order</b> matters. When the most recent Echoes match a recipe, a Resonance triggers. Longer patterns are rarer and stronger.</p><div class="chain-demo">${['fire', 'void', 'storm'].map((e) => elementOrb(e)).join('<span>→</span>')} <b>Chaos Resonance</b></div><p>Some two-Echo patterns can be <b>held</b> for one card so you can complete a greater three-Echo pattern. The timeline always shows what your next card would do.</p></section>
      <section><h3>Living cards</h3><p>Cards gain experience when played, when they take part in Resonances, and when you win. Ready cards can evolve at rewards, rest sites and Reality Forges. Evolutions branch: a card can become an offensive, defensive or strange version of itself.</p></section>
      <section><h3>Fusion and mutation</h3><p>At a Reality Forge you may fuse two cards into one hybrid. The originals are consumed. Known patterns produce named fusions; other pairs are assembled from their effects. Mutations add a rule to a card: Volatile, Echoing, Vampiric, Crystalline and more.</p></section>
      <section><h3>Enemies and bosses</h3><p>Every enemy has a readable pattern. Elites and bosses adapt to how you have played: a poison build may meet cleansing, a summon build may meet area attacks. Adaptations are announced before the fight and always have counterplay.</p></section>
      <section><h3>Controls</h3><table class="controls"><tr><td>Mouse</td><td>Select cards, targets and buttons</td></tr><tr><td>1–9</td><td>Select a card in hand</td></tr><tr><td>Enter / Space</td><td>Confirm a selection</td></tr><tr><td>Esc</td><td>Cancel selection or open the pause menu</td></tr><tr><td>E</td><td>End turn</td></tr></table></section>
      <section><h3>Accessibility</h3><p>Elements always carry a glyph and a short name, never colour alone. Settings include reduced motion, screen shake, animation speed, fast combat and volume controls. All text is real HTML text.</p></section>
    </div>
    <div class="screen-foot"><button class="btn primary" data-action="close-meta">Back</button></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Credits
// ---------------------------------------------------------------------------
export function renderCredits(app) {
  return `<div class="credits-screen">
    <header class="screen-head"><div><span class="kicker">A ledger of the unwritten</span><h2>Credits</h2></div></header>
    <div class="credits-card">
      ${logoMarkSvg()}
      <h3>ECHOBOUND: THE SHATTERED REALMS</h3>
      <p>An original roguelike deckbuilder created for the make.fun roguelike deckbuilder bounty.</p>
      <p><b>Design, code, art, sound and words:</b> made by the submitting agent studio. Every illustration is procedural SVG generated by the game's own code; every sound is Web Audio synthesis. No third-party art, fonts, samples or game assets are used.</p>
      <p><b>Inspiration, never imitation:</b> the deckbuilding lineage of Slay the Spire, the emergent scoring joy of Balatro, the tactical readability of Into the Breach and the atmosphere of dark fantasy tabletop games. No characters, names, art, code or content are copied.</p>
      <p class="dim">Built offline. Runs offline. Remembers only what you tell it to remember.</p>
    </div>
    <div class="screen-foot"><button class="btn primary" data-action="close-meta">Back</button></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Pause and combat reference
// ---------------------------------------------------------------------------
export function openPause(app) {
  openModal(`<div class="pause-panel"><span class="kicker">The realms wait</span><h2>Paused</h2>
    <div class="pause-actions">
      <button class="btn primary" data-action="close-modal">Resume</button>
      <button class="btn" data-action="pause-settings">Settings</button>
      <button class="btn" data-action="pause-codex">Codex</button>
      <button class="btn" data-action="pause-howto">How to Play</button>
      <button class="btn danger" data-action="pause-abandon">Abandon Run</button>
    </div></div>`, { dismissible: true });
}

export function openCombatHelp(app) {
  openModal(`<h2>Combat Reference</h2>
    <div class="help-columns">
      <section><h3>Your turn</h3><p><b>Energy</b> pays for cards. <b>Block</b> absorbs damage but expires at the start of your next turn. <b>Ward</b> and <b>Barrier</b> persist. <b>Strength</b> adds damage. <b>Weak</b> reduces outgoing attack damage; <b>Vulnerable</b> increases incoming; <b>Fracture</b> increases incoming further.</p>
      <h3>Lanes</h3><p>Melee cards need a target in your lane. Enemy lane dots show which lanes an attack reaches. You may move one lane for free each turn.</p></section>
      <section><h3>Echo Chain</h3><p>Played cards leave Echoes. Matching the most recent Echoes against a recipe triggers a Resonance. Longer patterns are checked first. Two-Echo patterns that could grow are held for one card; release them from the timeline.</p>
      <h3>Statuses</h3><p><b>Burn</b>: end-of-turn damage, then decays. <b>Poison</b>: start-of-turn damage, then decays. <b>Freeze</b>: skips an action. <b>Shock</b>: amplifies the next Storm damage. <b>Thorns</b>: retaliates against attacks. <b>Bleed</b>: hurts attackers. Hover any status for its full rule.</p></section>
    </div>
    <div class="screen-foot"><button class="btn primary" data-action="close-modal">Understood</button></div>`);
}

// ---------------------------------------------------------------------------
// Evolution interface
// ---------------------------------------------------------------------------
export function openEvolution(app, uid) {
  const run = app.run;
  const card = run.deck.find((c) => c.uid === uid);
  if (!card) return;
  if (!canEvolve(card)) { toast('That card is not ready to evolve yet.', 'warn'); return; }
  app.ui.evolutionOrigin = run.screen;
  const options = evolutionOptions(card);
  const def = resolveCard(card);
  openModal(`<div class="evolution-screen">
    <div class="evo-head"><span class="kicker">Living Card · Stage ${card.stage}</span><h2>${esc(def.name)}</h2><p>XP ${card.xp} / ${xpToNext(card)} · Choose a branch. The others close forever.</p></div>
    <div class="evo-tree">
      <div class="evo-current">${cardHtml(card, { showXp: true })}<span class="evo-threshold">ready</span></div>
      <div class="evo-connector"><i></i><i></i></div>
      <div class="evo-options">${options.map((o) => {
        const { instance, ...base } = resolveCard(card);
        const previewDef = { ...base, ...o, id: `evo-preview-${o.id}`, name: o.name, cost: o.cost, effects: o.effects, evolve: undefined };
        const preview = newCard(card.defId, { custom: previewDef, uid: `evopreview-${o.id}` });
        return `<div class="evo-node" data-action="evo-choose" data-uid="${uid}" data-option="${esc(o.id)}">
        <div class="evo-node-top"><b>${esc(o.name)}</b><span class="evo-cost">Cost ${o.cost}</span></div>
        <div class="evo-preview-card">${cardHtml(preview)}</div>
        <p>${esc(o.text)}</p>
        <span class="evo-note">${esc(o.note)}</span>
        ${o.element ? `<span class="evo-el">${elementOrb(o.element)}</span>` : ''}
      </div>`;
      }).join('')}${card.stage === 0 ? `<div class="evo-node locked"><div class="evo-node-top"><b>Stage 2 · Ascension</b><span class="evo-cost">Locked</span></div><p>Grow this branch further to choose between raw Ascendance and a cheaper, Perfected form.</p></div>` : ''}</div>
    </div>
  </div>`, { wide: true });
  app.audio.sfx('evolve');
}

export function handleEvolutionAction(app, action, el) {
  if (action !== 'evo-choose') return false;
  const run = app.run;
  const res = evolveAt(run, el.dataset.uid, el.dataset.option);
  if (!res.ok) { toast(esc(res.reason), 'warn'); return true; }
  closeModal();
  toast(`<b>${esc(resolveCard(res.card).name)}</b> awakens.`, 'good');
  app.audio.sfx('evolve');
  const origin = app.ui.evolutionOrigin;
  app.ui.evolutionOrigin = null;
  if (origin === 'forge' && run.forge) { run.forge.used = true; }
  if (origin === 'rest' && run.rest) { run.rest.done = true; run.screen = 'map'; }
  app.render();
  app.save();
  return true;
}

// ---------------------------------------------------------------------------
// Settings changes
// ---------------------------------------------------------------------------
export function handleSettingChange(app, input) {
  const key = input.dataset.setting;
  if (!key) return false;
  let value;
  if (input.type === 'range') value = Number(input.value);
  else value = input.checked;
  app.settings[key] = value;
  app.saveSettings();
  app.audio.setSettings(app.settings);
  if (key === 'reducedMotion' || key === 'highContrast') app.applyMotionClass();
  if (input.type === 'range') {
    const label = input.parentElement?.querySelector('b');
    if (label) label.textContent = value;
  }
  return true;
}

export function handleMenuAction(app, action, el) {
  switch (action) {
    case 'open-codex': app.openMeta('codex'); return true;
    case 'open-settings': app.openMeta('settings'); return true;
    case 'open-howto': app.openMeta('howto'); return true;
    case 'open-credits': app.openMeta('credits'); return true;
    case 'close-meta': app.closeMeta(); return true;
    case 'codex-tab': app.ui.codexTab = el.dataset.tab; app.render(); return true;
    case 'reset-settings': app.resetSettings(); app.render(); return true;
    case 'clear-save': clearRun(); app.hasSave = false; toast('Saved run deleted.', 'info'); return true;
    case 'pause-settings': closeModal(); app.openMeta('settings'); return true;
    case 'pause-codex': closeModal(); app.openMeta('codex'); return true;
    case 'pause-howto': closeModal(); app.openMeta('howto'); return true;
    case 'pause-abandon':
      openModal(`<div class="pause-panel"><span class="kicker">An irreversible choice</span><h2>Abandon this run?</h2><p class="dim">The run's save is deleted. The codex keeps whatever you discovered.</p><div class="pause-actions"><button class="btn danger" data-action="pause-abandon-confirm">Abandon Run</button><button class="btn" data-action="close-modal">Keep Playing</button></div></div>`);
      return true;
    case 'pause-abandon-confirm': closeModal(); app.abandonRun(); return true;
    default: return false;
  }
}

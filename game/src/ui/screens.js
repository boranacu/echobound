// Non-combat screens: title, class selection, map, rewards, merchant, rest,
// forge, events, treasure and the run summary.
import {
  enterNode, availableNodes, mapNodes, chooseReward, merchantBuy, merchantChooseCard,
  restAction, forgePreview, forgeFuse, evolveAt, takeTreasureCard, chooseEvent,
  leaveNode, healRun, upgradeCardAt, greedMark, greedSeal, shrineChoice,
} from '../engine/run.js';
import { resolveCard, canEvolve, evolutionOptions, newCard } from '../engine/cards.js';
import { CLASSES, CLASS_BY_ID, DIFFICULTIES } from '../data/classes.js';
import { REALM_BY_ACT } from '../data/realms.js';
import { RELIC_BY_ID } from '../data/relics.js';
import { CARD_BY_ID, CARDS } from '../data/cards.js';
import { EVENT_BY_ID } from '../data/events.js';
import { elementOf } from '../data/elements.js';
import { cardHtml, cardMiniHtml, esc, hpBar, relicBar, toast } from './dom.js';
import { classPortraitSvg, nodeIcon, relicIconSvg, elementOrb, logoMarkSvg } from './art.js';

// ---------------------------------------------------------------------------
// Title and class select
// ---------------------------------------------------------------------------
export function renderTitle(app) {
  const hasSave = app.hasSave;
  return `<div class="title-screen">
    <div class="title-atmos">${titleAtmosphere()}</div>
    <div class="title-content">
      <div class="logo-lockup">${logoMarkSvg()}
        <div><span class="logo-kicker">A roguelike deckbuilder</span><h1>ECHOBOUND</h1><p class="logo-sub">THE SHATTERED REALMS</p></div>
      </div>
      <p class="tagline">Every card remembers. Every choice fractures reality.</p>
      <nav class="title-menu">
        <button class="menu-btn primary" data-action="new-run">New Run <span>Begin a journey</span></button>
        ${hasSave ? '<button class="menu-btn" data-action="continue-run">Continue Run <span>Return to the last Realm</span></button>' : ''}
        <button class="menu-btn" data-action="open-codex">Card Codex <span>Everything you have remembered</span></button>
        <button class="menu-btn" data-action="open-howto">How to Play <span>Learn the Echo Chain</span></button>
        <button class="menu-btn" data-action="open-settings">Settings <span>Sound, motion, speed</span></button>
        <button class="menu-btn" data-action="open-credits">Credits <span>Who wrote the unwritten</span></button>
      </nav>
      <p class="title-foot">Original game · offline · keyboard and mouse · v1.0</p>
    </div>
  </div>`;
}

function titleAtmosphere() {
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="ta" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#3a1a2a" stop-opacity="0.8"/><stop offset="0.55" stop-color="#120a1a" stop-opacity="0.8"/><stop offset="1" stop-color="#05030a"/></radialGradient>
    <linearGradient id="tb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="0.5" stop-color="#ff6a3d"/><stop offset="1" stop-color="#b18cff"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#ta)"/>
    <g opacity="0.35" stroke="url(#tb)" fill="none">
      <circle cx="800" cy="390" r="330" stroke-width="0.6"/>
      <circle cx="800" cy="390" r="250" stroke-width="0.4" stroke-dasharray="4 12"/>
      <circle cx="800" cy="390" r="180" stroke-width="0.5"/>
      <path d="M800 60 L830 360 L1130 390 L830 420 L800 720 L770 420 L470 390 L770 360 Z" stroke-width="0.7"/>
    </g>
    <g fill="#ffd98a" opacity="0.5">
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 197 + 80) % 1600}" cy="${(i * 113 + 40) % 900}" r="${0.6 + (i % 3) * 0.5}"/>`).join('')}
    </g>
    <path d="M0 760 Q300 700 520 760 T1040 740 T1600 770 V900 H0 Z" fill="#08050c" opacity="0.8"/>
    <path d="M0 820 Q400 780 800 820 T1600 800 V900 H0 Z" fill="#05030a"/>
  </svg>`;
}

export function renderClassSelect(app) {
  return `<div class="class-select">
    <header class="screen-head"><button class="btn ghost" data-action="to-title">← Back</button><div><span class="kicker">Begin a run</span><h2>Choose your Reality Weaver</h2><p>Four ways of remembering the world. Each changes how the Echo Chain answers you.</p></div><div class="seed-box"><label>Seed <input id="seed-input" data-field="seed" value="${esc(app.ui.seed)}" placeholder="random" maxlength="24"/></label></div></header>
    <div class="class-grid">
      ${CLASSES.map((cls) => `<article class="class-card ${app.ui.selectedClass === cls.id ? 'selected' : ''}" data-action="select-class" data-class="${cls.id}" tabindex="0">
        <div class="class-art">${classPortraitSvg(cls)}<span class="class-el">${cls.elements.map((e) => elementOrb(e)).join('')}</span></div>
        <div class="class-info">
          <span class="kicker">${esc(cls.title)}</span>
          <h3>${esc(cls.name)}</h3>
          <p>${esc(cls.description)}</p>
          <div class="class-stats"><span>♥ ${cls.maxHp} HP</span><span>⚡ 3 Energy</span><span>🂠 12 cards</span></div>
          <div class="class-ability"><b>${esc(cls.ability.name)}</b><span>${esc(cls.ability.desc)}</span></div>
          <div class="class-deck">${cls.startingDeck.slice(0, 6).map((id) => `<span class="deck-dot" title="${esc(CARD_BY_ID.get(id)?.name ?? id)}">${elementOrb(CARD_BY_ID.get(id)?.element ?? 'arcane')}</span>`).join('')}<span class="dim">+ ${cls.startingDeck.length - 6} more</span></div>
        </div>
      </article>`).join('')}
    </div>
    <div class="run-options">
      <div class="difficulty-row">${DIFFICULTIES.map((d) => `<button class="diff-chip ${app.ui.difficulty === d.id ? 'on' : ''}" data-action="select-difficulty" data-difficulty="${d.id}" title="${esc(d.desc)}"><b>${esc(d.name)}</b><span>${esc(d.desc)}</span></button>`).join('')}</div>
      <button class="btn primary big" data-action="begin-run">Enter the Shattered Realms</button>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------
export function renderMap(app) {
  const run = app.run;
  const realm = REALM_BY_ACT.get(run.act);
  const nodes = mapNodes(run);
  const avail = new Set(availableNodes(run).map((n) => n.id));
  const W = 1000, H = 720;
  const pos = (n) => ({ x: 190 + n.col * 310, y: 78 + (n.row - 1) * 72 });
  const edges = [];
  for (const n of nodes) for (const to of n.edges) {
    const m = run.map.nodes[to];
    if (!m) continue;
    const a = pos(n), b = pos(m);
    const state = n.visited && m.visited ? 'travelled' : n.id === run.position ? 'open' : avail.has(to) ? 'open' : 'locked';
    edges.push(`<path class="map-edge ${state}" d="M${a.x} ${a.y} C${a.x} ${a.y + 30} ${b.x} ${b.y - 30} ${b.x} ${b.y}"/>`);
  }
  const nodeHtml = nodes.map((n) => {
    const p = pos(n);
    const type = n.type;
    const state = n.id === run.position ? 'current' : avail.has(n.id) ? 'available' : n.visited ? 'visited' : 'locked';
    return `<g class="map-node ${type} ${state}" data-action="${state === 'available' ? 'enter-node' : 'node-info'}" data-node="${n.id}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="${esc(type)} node">
      <title>${esc(type === 'boss' ? 'Realm Guardian' : type[0].toUpperCase() + type.slice(1))} - ${state === 'available' ? 'available' : state}</title>
      <circle class="node-halo" r="${type === 'boss' ? 44 : 30}"/>
      <circle class="node-disc" r="${type === 'boss' ? 32 : 21}"/>
      <g transform="translate(-12 -12)" class="node-glyph" style="color:${typeColor(type, realm)}">${nodeIconRaw(type)}</g>
      ${type === 'boss' ? `<text y="58" class="node-label">${esc(REALM_BY_ACT.get(run.act).name)} GUARDIAN</text>` : ''}
    </g>`;
  }).join('');
  return `<div class="map-screen">
    <header class="map-head">
      <div><span class="kicker">Act ${run.act} · ${esc(run.difficulty)}</span><h2>${esc(realm.name)}</h2><p>${esc(realm.subtitle)}</p></div>
      <div class="map-head-right">
        <div class="map-vitals"><span>♥ ${run.hp}/${run.maxHp}</span><span class="gold">◈ ${run.gold}</span>${relicBar(run.relics)}</div>
        <div class="map-buttons"><button class="btn tiny ghost" data-action="open-codex">Codex</button><button class="btn tiny ghost" data-action="open-settings">Settings</button><button class="btn tiny ghost" data-action="pause">Menu</button></div>
      </div>
    </header>
    ${run.tutorial && !run.tutorialHints?.map ? `<div class="coachmark"><span class="tut-mark">✦</span><p><b>Choose a path.</b> Each branch offers a different mix of fights, rest, forges, merchants, events and shrines. You never need to clear every node: the boss waits at the bottom.</p><button class="btn tiny" data-action="dismiss-hint" data-hint="map">Got it</button></div>` : ''}
    <div class="map-body">
      <aside class="map-side">
        <div class="mutation-card"><span class="kicker">Realm Mutation</span><b>${esc(realm.mutation.name)}</b><p>${esc(realm.mutation.desc)}</p></div>
        <div class="side-block"><h4>Your deck <span>${run.deck.length}</span></h4><div class="deck-strip">${run.deck.map((c) => cardMiniHtml(c)).join('')}</div></div>
        <div class="side-block"><h4>Relics <span>${run.relics.length}</span></h4><div class="relic-list">${run.relics.map((id) => { const r = RELIC_BY_ID.get(id); return r ? `<span class="relic-row" title="${esc(r.desc)}">${relicIconSvg(r)}<b>${esc(r.name)}</b></span>` : ''; }).join('') || '<p class="dim">None yet.</p>'}</div></div>
        <div class="side-block seed-block"><h4>Seed</h4><code>${esc(run.seedText)}</code><button class="btn tiny ghost" data-action="pause">Abandon / Save</button></div>
      </aside>
      <div class="map-canvas realm-${app.run.act}">
        ${realmBackdrop(run.act)}
        <svg class="map-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${edges.join('')}${nodeHtml}</svg>
        <div class="map-legend"><span class="lg available"></span>Available <span class="lg visited"></span>Visited <span class="lg locked"></span>Locked</div>
      </div>
    </div>
  </div>`;
}

function typeColor(type, realm) {
  return type === 'boss' ? '#ff6a3d' : type === 'elite' ? '#ff4d6d' : type === 'merchant' ? '#ffd98a' : type === 'rest' ? '#6ee7a0' : type === 'forge' ? '#5eead4' : type === 'treasure' ? '#ffe066' : type === 'shrine' ? '#ff4d6d' : realm.palette.accent;
}
function nodeIconRaw(type) {
  const icons = {
    combat: '<path d="M5 19 L19 5 M8 5 L19 16 M5 8 L16 19" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    elite: '<path d="M12 3 L20 8 V15 L12 21 L4 15 V8 Z" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="9" cy="11" r="1.3" fill="currentColor"/><circle cx="15" cy="11" r="1.3" fill="currentColor"/><path d="M9 15 Q12 13.5 15 15" stroke="currentColor" stroke-width="1" fill="none"/>',
    boss: '<path d="M4 18 L6 7 L10 12 L12 4 L14 12 L18 7 L20 18 Z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/><path d="M5 18 H19" stroke="currentColor" stroke-width="1.3"/>',
    merchant: '<path d="M4 8 H20 M12 8 V19 M6 8 Q6 4 9 4 Q12 4 12 8 Q12 4 15 4 Q18 4 18 8" stroke="currentColor" stroke-width="1.2" fill="none"/>',
    rest: '<path d="M4 19 H20 M6 19 Q8 11 12 13 Q16 11 18 19" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M12 10 Q9 6 12 2 Q15 6 12 10 Z" fill="currentColor" opacity="0.8"/>',
    forge: '<path d="M4 17 H20 M6 17 V13 H18 V17 M9 13 V9 H15 V13 M12 9 V5 M8 5 H16" stroke="currentColor" stroke-width="1.2" fill="none"/>',
    treasure: '<rect x="4" y="9" width="16" height="11" rx="1.5" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M4 12 H20 M12 12 V20 M9 9 Q9 5 12 5 Q15 5 15 9" stroke="currentColor" stroke-width="1.1" fill="none"/>',
    event: '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M9.5 9 Q9.5 6.5 12 6.5 Q14.5 6.5 14.5 9 Q14.5 11 12 12 V14" stroke="currentColor" stroke-width="1.3" fill="none"/><circle cx="12" cy="17" r="1" fill="currentColor"/>',
    shrine: '<path d="M12 2 L18 9 L16 22 H8 L6 9 Z" stroke="currentColor" stroke-width="1.2" fill="none"/><ellipse cx="12" cy="12" rx="3" ry="4" stroke="currentColor" stroke-width="1"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  };
  return icons[type] ?? icons.event;
}

function realmBackdrop(act) {
  if (act === 1) return `<svg class="map-backdrop" viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0d08"/><stop offset="1" stop-color="#0a0504"/></linearGradient></defs><rect width="1000" height="720" fill="url(#a1)"/><path d="M0 600 L120 430 L210 520 L330 360 L430 520 L560 400 L680 540 L800 420 L900 520 L1000 450 V720 H0 Z" fill="#150806" opacity="0.9"/><path d="M120 600 V430 M330 600 V360 M560 600 V400 M800 600 V420" stroke="#ff6a3d" stroke-width="1" opacity="0.25"/><g fill="#ff6a3d" opacity="0.5">${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 173) % 1000}" cy="${560 + (i * 53) % 120}" r="${1 + (i % 3)}"/>`).join('')}</g></svg>`;
  if (act === 2) return `<svg class="map-backdrop" viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2230"/><stop offset="1" stop-color="#040a10"/></linearGradient></defs><rect width="1000" height="720" fill="url(#a2)"/><path d="M0 620 L140 330 L260 520 L390 280 L520 500 L660 320 L790 510 L900 380 L1000 520 V720 H0 Z" fill="#081824" opacity="0.95"/><path d="M140 330 L170 520 M390 280 L430 500 M660 320 L700 510" stroke="#7fd8ff" stroke-width="1" opacity="0.2"/><path d="M300 600 L350 540 L400 600 Z M600 620 L650 560 L700 620 Z" fill="#0d2a3a"/><g fill="#c9f2ff" opacity="0.6">${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 131) % 1000}" cy="${(i * 97) % 700}" r="${0.8 + (i % 3) * 0.7}"/>`).join('')}</g></svg>`;
  if (act === 3) return `<svg class="map-backdrop" viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="a3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2010"/><stop offset="1" stop-color="#030805"/></linearGradient></defs><rect width="1000" height="720" fill="url(#a3)"/><g stroke="#16351d" stroke-width="14" fill="none" opacity="0.9"><path d="M80 720 Q100 480 60 300 M240 720 Q220 500 280 260 M760 720 Q780 500 740 280 M920 720 Q900 520 960 320"/></g><path d="M0 640 Q250 560 500 640 T1000 620 V720 H0 Z" fill="#061008"/><g fill="#6ee7a0" opacity="0.5">${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 157 + 40) % 1000}" cy="${(i * 83 + 220) % 500}" r="${1 + (i % 2)}"/>`).join('')}</g></svg>`;
  return `<svg class="map-backdrop" viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="a4" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#1d1236"/><stop offset="1" stop-color="#05030a"/></radialGradient></defs><rect width="1000" height="720" fill="url(#a4)"/><circle cx="500" cy="360" r="120" fill="#05030a" stroke="#b18cff" stroke-width="1" opacity="0.7"/><ellipse cx="500" cy="360" rx="200" ry="30" fill="none" stroke="#5eead4" stroke-width="0.7" opacity="0.5" transform="rotate(-18 500 360)"/><g fill="#b18cff" opacity="0.55">${Array.from({ length: 38 }, (_, i) => `<circle cx="${(i * 167) % 1000}" cy="${(i * 109) % 720}" r="${0.7 + (i % 4) * 0.6}"/>`).join('')}</g><path d="M120 200 L160 160 L200 210 Z M820 520 L860 480 L900 540 Z M700 160 L730 120 L770 170 Z" fill="none" stroke="#5eead4" stroke-width="0.8" opacity="0.5"/></svg>`;
}

// ---------------------------------------------------------------------------
// Reward
// ---------------------------------------------------------------------------
export function renderReward(app) {
  const run = app.run;
  const r = run.pendingReward;
  if (!r) return '<p>No reward.</p>';
  const evolvable = run.deck.filter((c) => canEvolve(c));
  return `<div class="reward-screen">
    <header class="screen-head"><div><span class="kicker">The realm yields</span><h2>Victory echoes</h2><p>The cards you used remember more of themselves now.</p></div><div class="gold-pill">◈ +${r.gold} Gold</div></header>
    ${run.tutorial && !run.tutorialHints?.reward ? `<div class="coachmark"><span class="tut-mark">✦</span><p><b>Rewards.</b> Take one card (or skip), and any relic shown is added automatically. Cards marked ✦ are ready to evolve before you leave.</p><button class="btn tiny" data-action="dismiss-hint" data-hint="reward">Got it</button></div>` : ''}
    ${r.relic ? `<div class="reward-relic"><span class="kicker">Relic claimed</span><div class="reward-relic-row">${relicIconSvg(RELIC_BY_ID.get(r.relic))}<div><b>${esc(RELIC_BY_ID.get(r.relic)?.name ?? r.relic)}</b><p>${esc(RELIC_BY_ID.get(r.relic)?.desc ?? '')}</p></div></div></div>` : ''}
    ${r.greed ? `<div class="greed-panel"><span class="kicker">The Greed Rift</span><h3>A seam in the reward, still open</h3><p>Something on the other side is offering more than it should. It is polite about it.</p><div class="greed-actions"><button class="btn" data-action="greed-mark">Take the Mark <span>· rare relic + a curse</span></button><button class="btn ghost" data-action="greed-seal">Seal it · keep what you have</button></div></div>` : ''}
    <h3 class="reward-title">Take one card into your deck</h3>
    <div class="reward-cards">${r.cardChoices.map((id) => `<div class="reward-card-wrap">${cardHtml(newCard(id, { uid: `reward-${id}` }), { action: `data-action="claim-card" data-card-id="${id}"` })}</div>`).join('')}</div>
    <div class="reward-actions"><button class="btn ghost" data-action="claim-skip">Skip the card</button></div>
    ${evolvable.length ? `<section class="reward-evolution"><h3>Living cards ready to evolve (${evolvable.length})</h3><p>You may evolve any of these before you leave. Evolution is permanent.</p><div class="evolvable-row">${evolvable.map((c) => `<button class="btn evo-btn" data-action="open-evolution" data-uid="${c.uid}">${esc(resolveCard(c).name)} <span>✦ ${c.stage === 0 ? 'First' : 'Second'} evolution</span></button>`).join('')}</div></section>` : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// Merchant
// ---------------------------------------------------------------------------
export function renderMerchant(app) {
  const run = app.run;
  const m = run.merchant;
  if (!m) return '<p>The merchant has folded their stall.</p>';
  const pickMode = m.removeReady ? 'remove' : m.upgradeReady ? 'upgrade' : null;
  return `<div class="merchant-screen">
    <header class="screen-head"><div><span class="kicker">A stall between worlds</span><h2>The Merchant of Small Eternities</h2><p>"Everything is priced. Some things more than once."</p></div><div class="gold-pill">◈ ${run.gold} Gold</div></header>
    ${pickMode ? `<section class="pick-section"><h3>Choose a card to ${pickMode}</h3><div class="deck-grid">${run.deck.map((c) => cardMiniHtml(c, { action: 'merchant-choose-card' })).join('')}</div></section>` : ''}
    <section class="shop-section"><h3>Cards</h3><div class="shop-grid">${m.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">${cardHtml(newCard(item.id, { uid: `shop-${i}` }))}<button class="btn buy" data-action="merchant-buy" data-kind="card" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy ◈ ${item.price}`}</button></div>`).join('')}</div></section>
    <section class="shop-section"><h3>Relics</h3><div class="shop-grid relics">${m.relics.map((item, i) => { const rel = RELIC_BY_ID.get(item.id); return `<div class="shop-item relic-shop ${item.sold ? 'sold' : ''}"><div class="shop-relic-icon">${relicIconSvg(rel)}</div><div><b>${esc(rel?.name ?? item.id)}</b><p>${esc(rel?.desc ?? '')}</p></div><button class="btn buy" data-action="merchant-buy" data-kind="relic" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy ◈ ${item.price}`}</button></div>`; }).join('') || '<p class="dim">The merchant has no relics today.</p>'}</div></section>
    <section class="shop-section"><h3>Services</h3><div class="services">${['remove', 'heal', 'upgrade'].map((k) => `<button class="service" data-action="merchant-buy" data-kind="${k}" ${m.services[k].used || run.gold < m.services[k].price ? 'disabled' : ''}><b>${k === 'remove' ? 'Remove a card' : k === 'heal' ? 'Restore 30% HP' : 'Upgrade a card'}</b><span>◈ ${m.services[k].price}</span></button>`).join('')}</div></section>
    <div class="screen-foot"><button class="btn primary" data-action="leave-node">Leave the stall</button></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Rest
// ---------------------------------------------------------------------------
export function renderRest(app) {
  const run = app.run;
  const mode = app.ui.restMode;
  const ready = run.deck.filter((c) => canEvolve(c));
  return `<div class="rest-screen">
    <header class="screen-head"><div><span class="kicker">A quiet place between disasters</span><h2>An Ember-Circle</h2><p>The fire here remembers everyone who ever sat beside it. It is willing to remember you too.</p></div><div class="hp-pill">${hpBar(run.hp, run.maxHp)}</div></header>
    ${!mode ? `<div class="rest-options">
      <button class="rest-card" data-action="rest-heal"><span class="rest-icon">♥</span><b>Rest</b><p>Heal 30% of your maximum HP${run.relics.includes('holy_grail') ? ' (+10 from the Quiet Grail)' : ''}.</p></button>
      <button class="rest-card" data-action="rest-smith"><span class="rest-icon">✦</span><b>Smith</b><p>Upgrade a card: +2 to its numbers.</p></button>
      <button class="rest-card" data-action="rest-evolve" ${ready.length ? '' : 'disabled'}><span class="rest-icon">✶</span><b>Meditate</b><p>Evolve a Living Card that is ready (${ready.length}).</p></button>
    </div>` : mode === 'smith' ? `<section class="pick-section"><h3>Choose a card to upgrade</h3><div class="deck-grid">${run.deck.map((c) => cardMiniHtml(c, { action: 'rest-smith-card' })).join('')}</div></section>`
    : `<section class="pick-section"><h3>Choose a card to evolve</h3>${ready.length ? `<div class="evolvable-row">${ready.map((c) => `<button class="btn evo-btn" data-action="open-evolution" data-uid="${c.uid}">${esc(resolveCard(c).name)} <span>✦ Ready</span></button>`).join('')}</div>` : '<p class="dim">No card is ready yet.</p>'}</section>`}
  </div>`;
}

// ---------------------------------------------------------------------------
// Forge
// ---------------------------------------------------------------------------
export function renderForge(app) {
  const run = app.run;
  const mode = app.ui.forgeMode ?? 'fuse';
  const sel = app.ui.forgeSelection ?? [];
  const preview = sel.length === 2 ? forgePreview(run, sel[0], sel[1]) : null;
  const ready = run.deck.filter((c) => canEvolve(c));
  return `<div class="forge-screen">
    <header class="screen-head"><div><span class="kicker">Where two memories become one</span><h2>The Reality Forge</h2><p>Nothing is created here. Things are only persuaded to share a name.</p></div>${run.forge?.used ? '<div class="pill">The Forge has answered.</div>' : ''}</header>
    <div class="forge-tabs"><button class="btn ${mode === 'fuse' ? 'primary' : ''}" data-action="forge-mode" data-mode="fuse">Fusion</button><button class="btn ${mode === 'evolve' ? 'primary' : ''}" data-action="forge-mode" data-mode="evolve">Evolution (${ready.length})</button></div>
    ${mode === 'fuse' ? `<div class="forge-body">
      <div class="forge-deck"><h3>Choose two cards ${sel.length}/2</h3><div class="deck-grid">${run.deck.map((c) => cardMiniHtml(c, { action: 'forge-pick', disabled: run.forge?.used })).join('')}</div></div>
      <div class="forge-preview"><h3>The possible result</h3>${preview ? cardHtml(newCard(preview.def.id, { custom: preview.def, uid: 'preview' }), { action: 'data-action="forge-confirm"' }) : '<p class="dim">Select two cards to see what they could become.</p>'}${preview ? `<p class="dim">${preview.recipe ? 'A known fusion pattern.' : 'An improvised hybrid: effects combine, cost balances, one mutation may surface.'}</p><button class="btn primary" data-action="forge-confirm" ${run.forge?.used ? 'disabled' : ''}>Commit to the fusion</button>` : ''}</div>
    </div>` : `<div class="forge-body"><div class="forge-deck"><h3>Cards ready to evolve</h3>${ready.length ? `<div class="evolvable-row">${ready.map((c) => `<button class="btn evo-btn" data-action="open-evolution" data-uid="${c.uid}" ${run.forge?.used ? 'disabled' : ''}>${esc(resolveCard(c).name)} <span>✦ ${c.stage === 0 ? 'First evolution' : 'Ascension'}</span></button>`).join('')}</div>` : '<p class="dim">No card is ready. They grow by being played in real fights.</p>'}</div></div>`}
    <div class="screen-foot"><button class="btn ghost" data-action="leave-node">Leave the Forge</button></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Event and treasure
// ---------------------------------------------------------------------------
export function renderEvent(app) {
  const run = app.run;
  const e = run.event;
  if (!e) return '<p>Nothing happens.</p>';
  const def = EVENT_BY_ID.get(e.id);
  if (!def) return '<p>The event is already forgotten.</p>';
  return `<div class="event-screen">
    <div class="event-art">${eventArt(def.art)}</div>
    <div class="event-panel">
      <span class="kicker">A crossing</span><h2>${esc(def.name)}</h2><p class="event-text">${esc(def.text)}</p>
      ${!e.done ? `<div class="event-choices">${def.choices.map((ch, i) => `<button class="event-choice" data-action="event-choice" data-index="${i}" ${ch.require?.gold && run.gold < ch.require.gold ? 'disabled' : ''}><b>${esc(ch.label)}</b><span>${esc(ch.hint)}</span></button>`).join('')}</div>`
      : `<div class="event-results"><h3>What remains</h3>${e.result?.length ? e.result.map((r) => `<p>· ${esc(r)}</p>`).join('') : '<p class="dim">Nothing. Some choices are only a door closing.</p>'}<button class="btn primary" data-action="leave-node">Continue</button></div>`}
    </div>
  </div>`;
}

function eventArt(kind) {
  const motifs = {
    mirror: '<ellipse cx="120" cy="110" rx="54" ry="82" fill="none" stroke="currentColor" stroke-width="1.4"/><ellipse cx="120" cy="110" rx="42" ry="68" fill="currentColor" opacity="0.12"/><path d="M120 42 V178" stroke="currentColor" stroke-width="0.7"/>',
    idol: '<path d="M120 30 L150 70 L142 130 L120 170 L98 130 L90 70 Z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="120" cy="82" r="10" fill="none" stroke="currentColor"/><path d="M108 110 H132 M112 130 H128" stroke="currentColor" stroke-width="1"/>',
    traveler: '<circle cx="120" cy="52" r="20" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M90 170 Q92 100 120 88 Q148 100 150 170" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M120 88 V140 M100 120 H140" stroke="currentColor" stroke-width="0.9"/>',
    hourglass: '<path d="M80 34 H160 M80 186 H160 M88 34 Q88 100 120 110 Q152 100 152 34 M88 186 Q88 120 120 110 Q152 120 152 186" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M98 160 Q120 130 142 160 Z" fill="currentColor" opacity="0.3"/>',
    card: '<rect x="70" y="45" width="100" height="140" rx="6" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="82" y="58" width="76" height="114" fill="currentColor" opacity="0.1"/><path d="M120 76 V154 M92 130 Q120 96 148 130" stroke="currentColor" stroke-width="1"/>',
    temple: '<path d="M50 180 H190 M64 180 V96 H176 V180 M88 96 V180 M120 96 V180 M152 96 V180 M56 96 L120 34 L184 96" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="120" cy="70" r="12" fill="none" stroke="currentColor"/>',
    rift: '<path d="M120 24 Q100 88 126 112 Q94 146 118 196" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M120 24 Q140 88 114 112 Q146 146 122 196" fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.6"/><g fill="currentColor" opacity="0.5"><circle cx="70" cy="70" r="2"/><circle cx="170" cy="110" r="1.5"/><circle cx="86" cy="160" r="1.8"/></g>',
    artifact: '<path d="M76 86 H164 V156 H76 Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M76 86 L64 66 H176 L164 86" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="120" cy="120" r="16" fill="none" stroke="currentColor"/><circle cx="120" cy="120" r="6" fill="currentColor" opacity="0.6"/>',
    shrine: '<path d="M70 180 V100 H170 V180 M56 100 L120 44 L184 100" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M92 180 V132 H148 V180" fill="none" stroke="currentColor"/><circle cx="120" cy="116" r="8" fill="none" stroke="currentColor"/>',
    well: '<ellipse cx="120" cy="150" rx="54" ry="18" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M66 150 V190 Q120 210 174 190 V150" fill="none" stroke="currentColor"/><path d="M74 150 Q120 130 166 150" fill="currentColor" opacity="0.15"/><path d="M80 70 H160 M120 70 V130" stroke="currentColor" stroke-width="1"/><circle cx="120" cy="52" r="8" fill="none" stroke="currentColor"/>',
  };
  return `<svg viewBox="0 0 240 240" style="color:#ffd98a">${motifs[kind] ?? motifs.rift}</svg>`;
}

export function renderShrine(app) {
  const run = app.run;
  const s = run.shrine;
  if (!s) return '<p>The shrine is gone.</p>';
  return `<div class="shrine-screen">
    <header class="screen-head"><div><span class="kicker">A wound in the realm, dressed as an altar</span><h2>The Corruption Shrine</h2><p>A black shard hangs above a bowl of something that is not water. It hums in your own voice, slightly behind you.</p></div><div class="gold-pill">◈ ${run.gold}</div></header>
    <div class="shrine-body">
      <div class="shrine-art">${eventArt('idol')}</div>
      ${!s.done ? `<div class="shrine-choices">
        <button class="event-choice" data-action="shrine-choice" data-kind="blood"><b>Give it eight years</b><span>Lose 8 maximum HP. Gain a rare relic.</span></button>
        <button class="event-choice" data-action="shrine-choice" data-kind="touch"><b>Touch the black shard</b><span>Gain a random relic and a random curse.</span></button>
        <button class="event-choice" data-action="shrine-choice" data-kind="cleanse" ${run.gold < 40 ? 'disabled' : ''}><b>Feed it 40 gold</b><span>Remove a curse, or upgrade a card if you carry none.</span></button>
        <button class="event-choice" data-action="shrine-choice" data-kind="leave"><b>Leave it humming</b><span>Nothing happens. It sounds disappointed.</span></button>
      </div>` : `<div class="event-results"><h3>What the shrine kept</h3><p>${esc(s.result)}</p><button class="btn primary" data-action="leave-node">Continue</button></div>`}
    </div>
  </div>`;
}

export function renderTreasure(app) {
  const t = app.run.treasure;
  if (!t) return '<p>Empty.</p>';
  return `<div class="treasure-screen">
    <header class="screen-head"><div><span class="kicker">Sealed against the weather of worlds</span><h2>A Reliquary</h2><p>The lock opens at the sound of your name. You do not remember telling it your name.</p></div></header>
    <div class="treasure-row">${t.relic ? `<div class="treasure-item"><span class="kicker">Relic</span>${relicIconSvg(RELIC_BY_ID.get(t.relic))}<b>${esc(RELIC_BY_ID.get(t.relic)?.name)}</b><p>${esc(RELIC_BY_ID.get(t.relic)?.desc)}</p></div>` : ''}
      <div class="treasure-item"><span class="kicker">Gold</span><div class="big-gold">◈ ${t.gold}</div><p>Already in your purse.</p></div>
      <div class="treasure-item card-choice"><span class="kicker">A card inside the lid</span>${t.cardId ? cardHtml(newCard(t.cardId, { uid: 'treasure' })) : '<p>Nothing but dust.</p>'}<button class="btn primary" data-action="take-treasure" ${t.taken ? 'disabled' : ''}>Take it</button></div>
    </div>
    <div class="screen-foot"><button class="btn ghost" data-action="leave-node">Leave the reliquary</button></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
export function renderSummary(app) {
  const s = app.run?.summary ?? app.lastSummary;
  if (!s) return '<p>No run to summarise.</p>';
  return `<div class="summary-screen ${s.victory ? 'victory' : 'defeat'}">
    <div class="summary-glow"></div>
    <span class="kicker">Run complete · ${esc(s.seed)}</span>
    <h1>${s.victory ? 'THE WORLDHEART REMEMBERS' : 'THE REALM KEEPS YOUR NAME'}</h1>
    <p class="summary-sub">${s.victory ? 'The Unwritten God is unwritten. The Shattered Realms hold their shape for one more breath.' : 'You were a draft. The realms are still editing. Another run may end differently.'}</p>
    <div class="summary-stats">
      <div><b>${s.actReached}</b><span>Act reached</span></div>
      <div><b>${s.enemiesDefeated}</b><span>Enemies defeated</span></div>
      <div><b>${s.bossesDefeated}</b><span>Bosses broken</span></div>
      <div><b>${s.damageDealt}</b><span>Damage dealt</span></div>
      <div><b>${s.damageBlocked}</b><span>Damage blocked</span></div>
      <div><b>${s.largestResonance ? esc(s.largestResonance.name) : '-'}</b><span>Largest resonance</span></div>
      <div><b>${s.longestChain}</b><span>Longest chain</span></div>
      <div><b>${s.cardsEvolved}</b><span>Cards evolved</span></div>
      <div><b>${s.cardsFused}</b><span>Cards fused</span></div>
      <div><b>${esc(s.difficulty)}</b><span>Difficulty</span></div>
    </div>
    <div class="summary-columns">
      <section><h3>Final deck (${s.deck.length})</h3><div class="summary-deck">${s.deck.map((c) => `<span class="summary-card" title="${esc(c.defId)}">${esc(c.custom?.name ?? CARD_BY_ID.get(c.defId)?.name ?? c.defId)}${c.mutations?.length ? ' <i>✧</i>' : ''}</span>`).join('')}</div></section>
      <section><h3>Relics (${s.relics.length})</h3><div class="summary-relics">${s.relics.map((id) => { const r = RELIC_BY_ID.get(id); return r ? `<span title="${esc(r.desc)}">${relicIconSvg(r)}${esc(r.name)}</span>` : ''; }).join('') || '<p class="dim">None.</p>'}</div></section>
    </div>
    <div class="summary-actions"><button class="btn primary big" data-action="new-run">Begin Another Run</button><button class="btn ghost" data-action="to-title">Return to Title</button></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Action router for the screens above
// ---------------------------------------------------------------------------
export function handleScreenAction(app, action, el) {
  const run = app.run;
  switch (action) {
    case 'dismiss-hint': if (run) { run.tutorialHints = run.tutorialHints ?? {}; run.tutorialHints[el.dataset.hint] = true; } app.render(); return true;
    case 'new-run': app.showClassSelect(); return true;
    case 'continue-run': app.continueRun(); return true;
    case 'pause': app.pause(); return true;
    case 'to-title': app.goTitle(); return true;
    case 'select-class': app.ui.selectedClass = el.dataset.class; app.audio.sfx('select'); app.render(); return true;
    case 'select-difficulty': app.ui.difficulty = el.dataset.difficulty; app.render(); return true;
    case 'begin-run': app.beginRun(); return true;
    case 'enter-node':
      if (run && enterNode(run, el.dataset.node)) { app.afterNodeEnter(); }
      return true;
    case 'node-info': toast('That path is sealed from here.', 'warn'); return true;
    case 'shrine-choice': {
      const res = shrineChoice(run, el.dataset.kind);
      if (!res.ok) toast(esc(res.reason), 'warn');
      else if (res.left) app.afterRunScreen();
      else { app.audio.sfx('evolve'); app.render(); }
      return true;
    }
    case 'greed-mark': { const res = greedMark(run); if (res.ok) { toast(`The Rift marks you: <b>${esc(CARD_BY_ID.get(res.curse)?.name ?? 'a curse')}</b> and a rare relic.`, 'danger'); app.audio.sfx('evolve'); } app.render(); return true; }
    case 'greed-seal': greedSeal(run); app.render(); return true;
    case 'claim-card': chooseReward(run, el.dataset.cardId); app.afterRunScreen(); return true;
    case 'claim-skip': chooseReward(run, null); app.afterRunScreen(); return true;
    case 'merchant-buy': { const res = merchantBuy(run, el.dataset.kind, Number(el.dataset.index)); if (!res.ok) toast(esc(res.reason), 'warn'); app.audio.sfx('gold'); app.render(); return true; }
    case 'merchant-choose-card': { const res = merchantChooseCard(run, el.dataset.uid); if (!res.ok) toast(esc(res.reason), 'warn'); app.render(); return true; }
    case 'rest-heal': restAction(run, 'heal'); app.afterRunScreen(); return true;
    case 'rest-smith': app.ui.restMode = 'smith'; app.render(); return true;
    case 'rest-evolve': app.ui.restMode = 'evolve'; app.render(); return true;
    case 'rest-smith-card': restAction(run, 'smith', el.dataset.uid); app.ui.restMode = null; app.afterRunScreen(); return true;
    case 'forge-mode': app.ui.forgeMode = el.dataset.mode; app.ui.forgeSelection = []; app.render(); return true;
    case 'forge-pick': {
      const sel = app.ui.forgeSelection ?? [];
      const uid = el.dataset.uid;
      app.ui.forgeSelection = sel.includes(uid) ? sel.filter((x) => x !== uid) : sel.length < 2 ? [...sel, uid] : [sel[1], uid];
      app.render(); return true;
    }
    case 'forge-confirm': {
      const sel = app.ui.forgeSelection ?? [];
      if (sel.length !== 2) return true;
      const res = forgeFuse(run, sel[0], sel[1]);
      if (!res.ok) toast(esc(res.reason), 'warn');
      else { toast(`Forged <b>${esc(resolveCard(res.card).name)}</b>`, 'good'); app.audio.sfx('evolve'); }
      app.ui.forgeSelection = [];
      app.render(); return true;
    }
    case 'event-choice': {
      const res = chooseEvent(run, Number(el.dataset.index));
      if (res.combat) app.afterNodeEnter();
      else { app.audio.sfx('select'); app.render(); }
      return true;
    }
    case 'leave-node': leaveNode(run); app.afterRunScreen(); return true;
    case 'take-treasure': takeTreasureCard(run); app.afterRunScreen(); return true;
    case 'open-evolution': app.openEvolution(el.dataset.uid); return true;
    default: return false;
  }
}

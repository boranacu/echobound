// The combat screen: battlefield, lane targeting, Echo Timeline, hand and HUD.
import {
  playCard, canPlay, endTurn, useClassAbility, movePlayer, releaseHeld,
  intentPreview, chainPreview, previewCard,
} from '../engine/combat.js';
import { resolveCard, cardCost, cardElements } from '../engine/cards.js';
import { CLASS_BY_ID } from '../data/classes.js';
import { REALM_BY_ACT, COSMIC_RULES } from '../data/realms.js';
import { elementOf } from '../data/elements.js';
import { cardHtml, esc, hpBar, statusRow, relicBar, toast, openModal, closeModal } from './dom.js';
import { enemyArtSvg, classPortraitSvg, elementOrb, statusIconSvg } from './art.js';

const LANE_NAMES = ['Left', 'Center', 'Right'];

const INTENT_ICONS = {
  attack: '<path d="M5 19 L19 5 M8 5 L19 16 M5 8 L16 19" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
  block: '<path d="M12 3 L20 7 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V7 Z" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  buff: '<path d="M12 20 V5 M6 11 L12 5 L18 11" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  debuff: '<path d="M12 4 V19 M6 13 L12 19 L18 13" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  summon: '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M12 4 V20 M4 12 H20" stroke="currentColor" stroke-width="1"/>',
  heal: '<path d="M12 21 C5 16 3 11 6 7 C9 3 12 6 12 8 C12 6 15 3 18 7 C21 11 19 16 12 21 Z" stroke="currentColor" stroke-width="1.3" fill="none"/>',
  special: '<path d="M12 2 L15 9 L22 12 L15 15 L12 22 L9 15 L2 12 L9 9 Z" stroke="currentColor" stroke-width="1.2" fill="none"/>',
};
function intentIcon(kind) {
  return `<svg viewBox="0 0 24 24" class="intent-icon" aria-hidden="true">${INTENT_ICONS[kind] ?? INTENT_ICONS.special}</svg>`;
}

function laneDots(e, intent) {
  if (intent.kind !== 'attack') return '';
  const lanes = intent.lanes === 'all' ? [0, 1, 2] : intent.lanes === 'adjacent' ? [e.lane - 1, e.lane, e.lane + 1].filter((x) => x >= 0 && x <= 2) : intent.lanes === 'random' ? [0, 1, 2] : [e.lane];
  return `<span class="lane-dots" title="Affected lanes">${[0, 1, 2].map((i) => `<i class="${lanes.includes(i) ? 'on' : ''}">${i === 0 ? 'L' : i === 1 ? 'C' : 'R'}</i>`).join('')}</span>`;
}

function enemyHtml(app, e) {
  const c = app.combat;
  const intent = intentPreview(c, e);
  const targetable = app.ui.targetMode === 'enemy' && app.ui.selectedCardUid;
  const selected = targetable ? c.hand.find((x) => x.uid === app.ui.selectedCardUid) : null;
  const selectedDef = selected ? resolveCard(selected) : null;
  const valid = selected ? (!selectedDef.melee || e.lane === c.player.lane) : false;
  const prev = valid ? previewCard(c, selected, e) : null;
  return `<article tabindex="0" class="enemy-card ${e.boss ? 'boss' : ''} ${e.elite ? 'elite' : ''} ${valid ? 'targetable' : ''} ${targetable && !valid ? 'invalid-target' : ''}" data-enemy-uid="${e.uid}" ${valid ? 'data-action="target-enemy"' : ''}>
    <div class="intent ${intent.kind} ${intent.display === 'FROZEN' ? 'frozen' : ''}" title="${esc(intent.label ?? '')}">
      ${intentIcon(intent.kind)}
      <span class="intent-label">${esc(intent.display ?? intent.label ?? '')}</span>
      ${intent.kind === 'attack' ? `<span class="intent-dmg">${intent.damage}${(intent.hits ?? 1) > 1 ? `×${intent.hits}` : ''}</span>` : ''}
      ${intent.kind === 'block' ? `<span class="intent-dmg">◆${intent.amount ?? 5}</span>` : ''}
      ${intent.kind === 'buff' ? `<span class="intent-dmg">+${intent.stacks ?? 1} ${esc(intent.status ?? '')}</span>` : ''}
      ${intent.kind === 'debuff' ? `<span class="intent-dmg">${intent.stacks ?? 1} ${esc(intent.status ?? '')}</span>` : ''}
      ${intent.kind === 'heal' ? `<span class="intent-dmg">+${intent.amount ?? 5}</span>` : ''}
      ${laneDots(e, intent)}
    </div>
    ${prev ? `<div class="target-preview">${prev.damage ? `<span class="tp-dmg">⚔ ${prev.damage}</span>` : ''}${prev.block ? `<span class="tp-block">◆ ${prev.block}</span>` : ''}${prev.statuses.length ? `<span class="tp-status">${esc(prev.statuses.join(' · '))}</span>` : ''}</div>` : ''}
    <div class="enemy-art-wrap">${enemyArtSvg(e)}</div>
    <div class="enemy-meta">
      <h4>${esc(e.name)}</h4>
      ${hpBar(e.hp, e.maxHp, 'enemy-hp')}
      ${e.block ? `<div class="block-badge"><span>◆</span>${e.block}</div>` : ''}
      ${statusRow(e)}
    </div>
  </article>`;
}

function summonHtml(s) {
  return `<div class="summon-token" title="${esc(s.name)}: ${s.atk} Attack, ${s.hp} HP, ${s.turnsLeft} turns">
    <span class="summon-rune">✦</span><b>${esc(s.name)}</b><span>${s.atk}/${s.hp}</span>
  </div>`;
}

function playerToken(app) {
  const c = app.combat;
  const cls = CLASS_BY_ID.get(c.player.classId);
  return `<div class="player-token" style="--pc:${cls.palette[0]};--pc2:${cls.palette[1]}">
    <div class="player-token-ring"><svg viewBox="0 0 24 24"><path d="${cls.symbol}"/></svg></div>
    <div class="player-token-info"><b>YOU</b><span>${c.player.block ? `<i class="blk">◆ ${c.player.block}</i>` : ''}${c.player.statuses.ward ? `<i class="ward">✦ ${c.player.statuses.ward}</i>` : ''}</span></div>
  </div>`;
}

function laneHtml(app, lane) {
  const c = app.combat;
  const enemies = c.enemies.filter((e) => e.hp > 0 && e.lane === lane);
  const summons = c.summons.filter((s) => !s.dead && s.hp > 0 && s.lane === lane);
  const here = c.player.lane === lane;
  const laneTarget = app.ui.targetMode === 'lane' && app.ui.selectedCardUid;
  const adjacent = Math.abs(lane - c.player.lane) === 1;
  const hazard = (c.hazards ?? []).find((h) => h.lane === lane);
  return `<div class="lane ${here ? 'player-here' : ''} ${laneTarget ? (adjacent ? 'lane-targetable' : 'lane-invalid') : ''} ${hazard ? 'hazard' : ''}" data-lane="${lane}" tabindex="${laneTarget && adjacent ? '0' : '-1'}" ${laneTarget && adjacent ? 'data-action="target-lane"' : ''}>
    <div class="lane-floor"></div>
    <span class="lane-name">${LANE_NAMES[lane]}</span>
    ${hazard ? `<span class="lane-hazard" title="${esc(hazard.desc)}">☍ ${esc(hazard.name)}</span>` : ''}
    <div class="lane-contents">
      ${enemies.map((e) => enemyHtml(app, e)).join('')}
      ${summons.map(summonHtml).join('')}
      ${here ? playerToken(app) : ''}
    </div>
  </div>`;
}

function chainTag(app, card) {
  const c = app.combat;
  const els = cardElements(card);
  const preview = chainPreview(c, els[0]);
  if (preview.recipe) return `<span class="chain-tag complete">⟶ ${esc(preview.recipe.name)}</span>`;
  if (c.held) {
    const poss = preview.seq.slice(-(c.held.seq.length + 1));
    return `<span class="chain-tag hold">⟶ ${esc(c.held.name)} held</span>`;
  }
  return '';
}

function handHtml(app) {
  const c = app.combat;
  const n = c.hand.length;
  return c.hand.map((card, i) => {
    const def = resolveCard(card);
    const cost = cardCost(card);
    const unaffordable = cost > c.player.energy;
    const blocked = def.curse || (def.keywords ?? []).includes('Unplayable');
    const selected = app.ui.selectedCardUid === card.uid;
    return `<div class="hand-slot" style="--i:${i};--n:${n};--mid:${(n - 1) / 2};--rot:${((i - (n - 1) / 2) * 2.2).toFixed(2)}deg">
      ${cardHtml(card, { action: 'data-action="select-card"', selected, disabled: unaffordable || blocked, showXp: false })}
      ${chainTag(app, card)}
      ${card.frozenThisTurn ? '<span class="frozen-tag">FROZEN +1</span>' : ''}
    </div>`;
  }).join('');
}

function timelineHtml(app) {
  const c = app.combat;
  const pips = Array.from({ length: c.chainCapacity }, (_, i) => {
    const echo = c.chain[i];
    return echo ? `<span class="chain-pip filled" style="--el:${elementOf(echo.element).color}" title="${esc(echo.name)}: ${elementOf(echo.element).name}">${elementOrb(echo.element)}</span>` : '<span class="chain-pip"></span>';
  }).join('');
  const selected = c.hand.find((x) => x.uid === app.ui.selectedCardUid);
  let preview = '';
  if (selected) {
    const els = cardElements(selected);
    const p = chainPreview(c, els[0]);
    preview = p.recipe ? `<span class="chain-next">Next: <b>${esc(p.recipe.name)}</b> - ${esc(p.recipe.desc)}</span>` : `<span class="chain-next dim">Next: ${elementOf(els[0]).name} - no known resonance yet</span>`;
  } else {
    preview = '<span class="chain-next dim">Select a card to preview its resonance.</span>';
  }
  return `<div class="echo-timeline">
    <div class="timeline-head"><span class="timeline-title">Echo Chain</span><span class="chain-count">${c.chain.length}/${c.chainCapacity}</span><button class="mini-toggle ${c.autoHold ? 'on' : ''}" data-action="toggle-hold" title="Hold two-echo patterns that can grow into a longer resonance">${c.autoHold ? 'Hold ON' : 'Hold OFF'}</button></div>
    <div class="chain-pips">${pips}</div>
    ${c.held ? `<div class="held-resonance"><span><b>${esc(c.held.name)}</b> is held. Play another card to complete a greater pattern, or release it.</span><button class="btn tiny" data-action="release-held">Release</button></div>` : ''}
    <div class="timeline-foot">${preview}<span class="chain-known">${c.lastResonance ? `Last: ${esc(c.lastResonance.name)} · ` : ''}Recipes known: ${app.run.discoveredResonances?.length ?? 0}</span></div>
  </div>`;
}

function abilityHtml(app) {
  const c = app.combat;
  const cls = CLASS_BY_ID.get(c.player.classId);
  const ready = c.player.classResource >= cls.ability.cost && c.player.abilityUsedTurn !== c.turn;
  return `<div class="ability-box">
    <div class="ability-head"><span>${esc(cls.ability.name)}</span><span class="ability-cost">${cls.ability.cost} ${esc(cls.ability.short)}</span></div>
    <div class="resource-pips">${Array.from({ length: cls.ability.max }, (_, i) => `<i class="${i < c.player.classResource ? 'on' : ''}" style="--pc:${cls.palette[0]}"></i>`).join('')}</div>
    <button class="btn ability-btn" data-action="use-ability" ${ready ? '' : 'disabled'} title="${esc(cls.ability.desc)}">Unleash</button>
    <p class="ability-desc">${esc(cls.ability.desc)}</p>
  </div>`;
}

function tutorialHtml(app) {
  const t = app.combat.tutorial;
  if (!t || t.dismissed) return '';
  const steps = [
    'Play a card from your hand. Energy in the lower right pays for it.',
    'Every card leaves an Echo. The Echo Chain above your hand rewards careful order.',
    'Enemy intents are exact: they show the action, the damage and the lanes it will hit.',
    'You may reposition one lane for free each turn. Block expires at the start of your next turn.',
    'End your turn when you are ready. Hover a card to enlarge it, and press 1-9 to select cards.',
  ];
  const step = Math.min(steps.length - 1, t.step ?? 0);
  return `<div class="tutorial-hint"><span class="tut-mark">✦</span><p>${esc(steps[step])}</p><div class="tut-actions"><button class="btn tiny" data-action="tutorial-next">Next</button><button class="btn tiny ghost" data-action="tutorial-skip">Skip</button></div></div>`;
}

export function renderCombat(app) {
  const c = app.combat;
  if (!c) return '';
  const realm = REALM_BY_ACT.get(c.act);
  const cls = CLASS_BY_ID.get(c.player.classId);
  const boss = c.enemies.find((e) => e.boss && e.hp > 0);
  const rule = c.act === 4 ? COSMIC_RULES[c.ruleIndex] : null;
  const ruleNext = c.act === 4 ? COSMIC_RULES[(c.ruleIndex + 1) % COSMIC_RULES.length] : null;
  return `<div class="combat-shell act-${c.act} ${c.phase}">
    <header class="combat-top">
      <div class="realm-chip"><span class="realm-kicker">Act ${c.act} · Turn ${c.turn}</span><b>${esc(realm.name)}</b><span class="mutation-chip" title="${esc(realm.mutation.desc)}">${esc(realm.mutation.name)}</span>${rule ? `<span class="mutation-chip rule" title="${esc(rule.desc)}">${esc(rule.name)} · next: ${esc(ruleNext.name)}</span>` : ''}</div>
      <div class="combat-top-right">
        ${relicBar(app.run.relics)}
        <button class="btn tiny ghost" data-action="open-piles">Piles</button>
        <button class="btn tiny ghost" data-action="combat-help">?</button>
        <button class="btn tiny ghost" data-action="pause">Pause</button>
      </div>
    </header>
    ${boss ? `<div class="boss-banner"><span class="boss-kicker">${boss.phase === 2 ? 'FINAL PHASE' : 'REALM GUARDIAN'}</span><b>${esc(boss.name)}</b><span class="boss-lore">${esc(boss.lore ?? '')}</span>${c.bossModifiers?.length ? `<span class="boss-traits">${c.bossModifiers.map((m) => `<i title="${esc(m.desc)}">${esc(m.name)}</i>`).join('')}</span>` : ''}</div>` : ''}
    <div class="combat-main">
      <aside class="weaver-panel">
        <div class="weaver-head">${classPortraitSvg(cls)}<div><span class="weaver-title">${esc(cls.title)}</span><b>${esc(cls.name)}</b></div></div>
        <div class="weaver-stats">
          <div class="hp-line">${hpBar(c.player.hp, c.player.maxHp, 'player-hp')}</div>
          <div class="stat-row"><span class="stat block">◆ ${c.player.block} Block</span><span class="stat">${c.player.statuses.ward ? `✦ ${c.player.statuses.ward} Ward` : ''}</span></div>
          ${statusRow(c.player)}
        </div>
        <div class="lane-move">
          <span>Lane</span>
          ${[0, 1, 2].map((i) => `<button class="btn lane-btn ${c.player.lane === i ? 'on' : ''}" data-action="move-lane" data-lane="${i}" ${Math.abs(i - c.player.lane) !== 1 || c.player.freeMoveUsed ? 'disabled' : ''}>${LANE_NAMES[i][0]}</button>`).join('')}
        </div>
        ${abilityHtml(app)}
      </aside>
      <section class="battlefield" aria-label="Battlefield">
        ${[0, 1, 2].map((lane) => laneHtml(app, lane)).join('')}
      </section>
    </div>
    ${timelineHtml(app)}
    <section class="hand-area ${app.ui.targetMode ? 'targeting' : ''}">
      ${handHtml(app)}
    </section>
    <footer class="combat-bottom">
      <div class="pile-buttons">
        <button class="pile" data-action="open-pile" data-pile="draw"><b>${c.draw.length}</b><span>Draw</span></button>
        <button class="pile" data-action="open-pile" data-pile="discard"><b>${c.discard.length}</b><span>Discard</span></button>
        <button class="pile" data-action="open-pile" data-pile="exhaust"><b>${c.exhaust.length}</b><span>Exhaust</span></button>
      </div>
      <div class="energy-display" title="Energy: cards cost this much."><span class="energy-orb">${c.player.energy}</span><b>/ ${c.player.maxEnergy}</b><span>Energy</span></div>
      <div class="combat-actions">
        <button class="btn primary end-turn" data-action="end-turn" title="End turn (E)">End Turn <span>E</span></button>
      </div>
    </footer>
    ${tutorialHtml(app)}
    <div id="combat-fx" class="combat-fx"></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
export function handleCombatAction(app, action, el) {
  const c = app.combat;
  if (!c) return false;
  const before = c.events.length;
  let result = { ok: true };
  switch (action) {
    case 'select-card': {
      const card = c.hand.find((x) => x.uid === el.dataset.uid);
      if (!card) return true;
      const def = resolveCard(card);
      if (def.curse || (def.keywords ?? []).includes('Unplayable')) { toast('That card cannot be played.', 'warn'); return true; }
      if (cardCost(card) > c.player.energy) { toast('Not enough Energy.', 'warn'); return true; }
      if (def.target === 'enemy' || def.target === 'lane') {
        app.ui.selectedCardUid = app.ui.selectedCardUid === card.uid ? null : card.uid;
        app.ui.targetMode = app.ui.selectedCardUid ? def.target : null;
        app.audio.sfx('select');
        app.render();
        return true;
      }
      result = playCard(c, card.uid, {});
      break;
    }
    case 'target-enemy': {
      const uid = el.dataset.enemyUid;
      if (!app.ui.selectedCardUid) return true;
      result = playCard(c, app.ui.selectedCardUid, { enemyUid: uid });
      break;
    }
    case 'target-lane': {
      const lane = Number(el.dataset.lane);
      if (!app.ui.selectedCardUid) return true;
      result = playCard(c, app.ui.selectedCardUid, { lane });
      break;
    }
    case 'move-lane':
      result = movePlayer(c, Number(el.dataset.lane));
      break;
    case 'use-ability':
      result = useClassAbility(c);
      break;
    case 'end-turn':
      result = endTurn(c);
      break;
    case 'release-held':
      releaseHeld(c);
      break;
    case 'toggle-hold':
      c.autoHold = !c.autoHold;
      break;
    case 'tutorial-next':
      if (c.tutorial) c.tutorial.step = (c.tutorial.step ?? 0) + 1;
      if (c.tutorial && c.tutorial.step >= 5) c.tutorial.dismissed = true;
      break;
    case 'tutorial-skip':
      if (c.tutorial) c.tutorial.dismissed = true;
      break;
    case 'open-pile': openPile(app, el.dataset.pile); return true;
    case 'open-piles': openPiles(app); return true;
    case 'combat-help': app.showCombatHelp(); return true;
    case 'pause': app.pause(); return true;
    default: return false;
  }
  if (!result.ok) { toast(esc(result.reason ?? 'That cannot be done.'), 'warn'); app.render(); return true; }
  app.ui.selectedCardUid = null;
  app.ui.targetMode = null;
  app.audio.sfx(action === 'end-turn' ? 'select' : action === 'use-ability' ? 'ability' : 'play');
  const events = c.events.slice(before);
  app.render();
  flashEvents(app, events);
  app.save();
  if (c.phase === 'victory' || c.phase === 'defeat') app.combatFinished(c);
  return true;
}

function openPile(app, pile) {
  const cards = app.combat[pile] ?? [];
  openModal(`<h3>${esc(pile[0].toUpperCase() + pile.slice(1))} pile (${cards.length})</h3>
    <div class="pile-grid">${cards.length ? cards.map((card) => cardHtml(card)).join('') : '<p class="dim">Empty.</p>'}</div>`, { wide: true });
}

function openPiles(app) {
  const c = app.combat;
  openModal(`<h3>Combat piles</h3>
    <div class="pile-sections">
      <div><h4>Draw (${c.draw.length})</h4><div class="pile-grid">${c.draw.map((x) => cardHtml(x)).join('') || '<p class="dim">Empty.</p>'}</div></div>
      <div><h4>Discard (${c.discard.length})</h4><div class="pile-grid">${c.discard.map((x) => cardHtml(x)).join('') || '<p class="dim">Empty.</p>'}</div></div>
      <div><h4>Exhaust (${c.exhaust.length})</h4><div class="pile-grid">${c.exhaust.map((x) => cardHtml(x)).join('') || '<p class="dim">Empty.</p>'}</div></div>
    </div>`, { wide: true });
}

// ---------------------------------------------------------------------------
// Event animation: numbers, shakes and resonance banners
// ---------------------------------------------------------------------------
const FX_KIND = { damage: 'damage', heal: 'heal', block: 'block', status: 'status' };

export function flashEvents(app, events) {
  const fx = document.getElementById('combat-fx');
  if (!fx) return;
  const fast = app.settings.fastCombat;
  const speed = app.settings.animationSpeed ?? 1;
  const step = fast ? 35 : Math.max(35, 90 / speed);
  events.forEach((e, i) => {
    setTimeout(() => {
      const fx2 = document.getElementById('combat-fx');
      if (!fx2) return;
      if (e.type === 'resonance') {
        const banner = document.createElement('div');
        banner.className = 'resonance-banner';
        const els = (e.seq ?? []).map((x) => elementOrb(x)).join('');
        banner.innerHTML = `<div class="res-glow"></div><span class="res-kicker">RESONANCE</span><h3>${esc(e.name)}</h3><div class="res-seq">${els}</div><p>${esc(e.desc ?? '')}</p>`;
        fx2.appendChild(banner);
        app.audio.sfx('resonance');
        setTimeout(() => banner.remove(), 1600);
        return;
      }
      if (e.type === 'bossPhase') {
        const banner = document.createElement('div');
        banner.className = 'boss-phase-banner';
        banner.innerHTML = `<span>THE GUARDIAN SHIFTS</span><h3>${esc(e.line ?? e.name)}</h3>`;
        fx2.appendChild(banner);
        setTimeout(() => banner.remove(), 2200);
        return;
      }
      if (['relic', 'rule', 'special', 'bossTrait', 'ability', 'hold', 'rewrite', 'hazard'].includes(e.type)) {
        const text = e.text ?? e.desc ?? e.name;
        if (text) toast(`<b>${esc(e.name ?? e.type)}</b> ${esc(text)}`, e.type === 'bossTrait' ? 'danger' : 'info', 2200);
        return;
      }
      if (e.type === 'damage' || e.type === 'heal' || e.type === 'block') {
        const target = e.target === 'player' ? document.querySelector('.player-token') : document.querySelector(`[data-enemy-uid="${String(e.target).split(':')[1]}"]`);
        const amount = e.type === 'block' ? e.amount : e.type === 'heal' ? e.amount : e.amount;
        if (target && amount) {
          const node = document.createElement('span');
          node.className = `float-num ${e.type} ${e.thorns ? 'thorns' : ''}`;
          node.textContent = `${e.type === 'heal' ? '+' : e.type === 'block' ? '◆' : '-'}${amount}`;
          const rect = target.getBoundingClientRect();
          const host = document.getElementById('combat-fx').getBoundingClientRect();
          node.style.left = `${rect.left - host.left + rect.width / 2}px`;
          node.style.top = `${rect.top - host.top + 20}px`;
          fx2.appendChild(node);
          setTimeout(() => node.remove(), 1100);
          if (e.type === 'damage' && app.settings.screenShake) {
            target.classList.remove('hit-shake');
            void target.offsetWidth;
            target.classList.add('hit-shake');
          }
          if (e.type === 'damage') app.audio.sfx('hit');
          if (e.type === 'block') app.audio.sfx('block');
          if (e.type === 'heal') app.audio.sfx('heal');
        }
      }
      if (e.type === 'status') app.audio.sfx('status');
      if (e.type === 'death') {
        const target = document.querySelector(`[data-enemy-uid="${String(e.target).split(':')[1]}"]`);
        if (target) target.classList.add('dying');
      }
    }, i * step);
  });
}

export function combatKeyboard(app, key) {
  const c = app.combat;
  if (!c) return false;
  if (key === 'Escape') {
    if (app.ui.selectedCardUid) { app.ui.selectedCardUid = null; app.ui.targetMode = null; app.render(); return true; }
    app.pause();
    return true;
  }
  if (key === 'e' || key === 'E') { handleCombatAction(app, 'end-turn', document.body); return true; }
  if (/^[1-9]$/.test(key)) {
    const card = c.hand[Number(key) - 1];
    if (card) {
      const el = document.querySelector(`.hand-slot:nth-child(${Number(key)}) .card`);
      handleCombatAction(app, 'select-card', el ?? Object.assign(document.createElement('div'), { dataset: { uid: card.uid } }));
    }
    return true;
  }
  if (app.ui.selectedCardUid && app.ui.targetMode && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
    const targets = [...document.querySelectorAll('[data-action="target-enemy"], [data-action="target-lane"]')];
    if (!targets.length) return true;
    const active = document.activeElement;
    let idx = targets.indexOf(active);
    if (idx < 0) idx = key === 'ArrowLeft' || key === 'ArrowUp' ? targets.length - 1 : 0;
    else idx = (idx + (key === 'ArrowLeft' || key === 'ArrowUp' ? targets.length - 1 : 1)) % targets.length;
    targets[idx].focus();
    return true;
  }
  if ((key === 'Enter' || key === ' ') && app.ui.selectedCardUid) {
    const active = document.activeElement;
    const target = active?.dataset?.action === 'target-enemy' || active?.dataset?.action === 'target-lane' ? active : document.querySelector('[data-action="target-enemy"], [data-action="target-lane"]');
    if (target) target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return true;
  }
  return false;
}

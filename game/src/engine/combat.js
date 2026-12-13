// The combat engine. Everything resolves synchronously and deterministically;
// the UI animates the event log afterwards. State is plain JSON so a run can be
// saved mid-combat and continued.
import { RNG } from '../rng.js';
import { ELEMENTS, STATUSES, elementOf } from '../data/elements.js';
import { RESONANCES, HOLDABLE } from '../data/resonance.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { REALM_BY_ACT, COSMIC_RULES } from '../data/realms.js';
import { RELIC_BY_ID } from '../data/relics.js';
import { CLASS_BY_ID, DIFFICULTY_BY_ID } from '../data/classes.js';
import {
  cloneCard, resolveCard, cardCost, cardElements, mutationMods, newCard,
} from './cards.js';

const LANES = [0, 1, 2];
const HAND_LIMIT = 10;
const MAX_CHAIN_DEFAULT = 8;

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const clone = (v) => JSON.parse(JSON.stringify(v));

// Serialisable RNG helpers: the combat object stores only a number.
function roll(c) {
  const r = RNG.from(c.rngState);
  const v = r.next();
  c.rngState = r.save();
  return v;
}
function ri(c, n) { return Math.floor(roll(c) * n); }
function rpick(c, list) { return list.length ? list[ri(c, list.length)] : undefined; }
function rshuffle(c, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = ri(c, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function ev(c, type, data = {}) {
  c.events.push({ type, turn: c.turn, ...data });
}

function st(ent, key) { return ent?.statuses?.[key] ?? 0; }
function hasStatus(ent, key) { return st(ent, key) > 0; }

function entityRef(ent) {
  if (!ent) return 'none';
  if (ent.kind === 'player') return 'player';
  return `${ent.kind}:${ent.uid}`;
}

export function entityLabel(ent) {
  return ent.kind === 'player' ? 'You' : ent.name;
}

// ---------------------------------------------------------------------------
// Creation
// ---------------------------------------------------------------------------

export function createCombat(run, encounter) {
  const cls = CLASS_BY_ID.get(run.classId);
  const diff = DIFFICULTY_BY_ID.get(run.difficulty) ?? DIFFICULTY_BY_ID.get('woven');
  const realm = REALM_BY_ACT.get(run.act) ?? REALM_BY_ACT.get(1);
  const runRng = RNG.from(run.rngState);
  const rngState = Math.floor(runRng.next() * 4294967296) >>> 0;
  run.rngState = runRng.save();

  const combat = {
    version: 1,
    kind: encounter.kind,
    act: run.act,
    realmId: realm.id,
    nodeId: encounter.nodeId,
    turn: 0,
    phase: 'player',
    rngState,
    events: [],
    log: [],
    xpByUid: {},
    cardRegistry: {},
    resonanceLog: [],
    turnLog: [],
    player: {
      kind: 'player',
      uid: 'player',
      name: cls.name,
      classId: run.classId,
      hp: run.hp,
      maxHp: run.maxHp,
      block: 0,
      energy: 3,
      maxEnergy: 3,
      lane: 1,
      statuses: {},
      classResource: 0,
      classMax: cls.ability.max,
      abilityUsedTurn: 0,
      freeMoveUsed: false,
      powers: [],
      doomTimer: 0,
    },
    enemies: [],
    summons: [],
    hand: [],
    draw: [],
    discard: [],
    exhaust: [],
    chain: [],
    chainCapacity: MAX_CHAIN_DEFAULT + (run.relics.includes('chain_link') ? 2 : 0),
    held: null,
    autoHold: true,
    flags: {},
    relics: run.relics.slice(),
    relicsUsed: {},
    bossModifiers: encounter.bossModifiers ?? [],
    ruleIndex: 0,
    ruleTurns: 0,
    lastCard: null,
    cardsPlayedThisTurn: 0,
    resonanceThisTurn: 0,
    totalDamageDealt: 0,
    totalBlockGained: 0,
    totalHealing: 0,
    kills: 0,
    difficulty: run.difficulty,
    reward: null,
    summary: null,
    tutorial: run.tutorial && encounter.kind === 'normal' ? { step: 0, seen: [] } : null,
    metrics: {},
  };

  // Deck copies: permanent instances are untouched until combat ends.
  const cards = run.deck.map((cd) => {
    const copy = cloneCard(cd);
    copy.xpGained = 0;
    copy.frozenThisTurn = false;
    return copy;
  });
  // The Infinite Prism changes one card's identity for this combat only.
  if (run.relics.includes('infinite_prism')) {
    const idx = ri(combat, cards.length);
    if (cards[idx]) {
      const def = resolveCard(cards[idx]);
      const { instance, ...clean } = def;
      const els = Object.keys(ELEMENTS).filter((e) => e !== clean.element);
      cards[idx].custom = { ...clean, element: rpick(combat, els), prismatic: true };
      combat.relicsUsed.infinitePrism = true;
      ev(combat, 'relic', { relic: 'infinite_prism', text: `${def.name} becomes ${elementOf(cards[idx].custom.element).name}.` });
    }
  }
  combat.draw = rshuffle(combat, cards);
  combat.discard = [];

  // Enemies, with the encounter's composition.
  const ids = encounter.enemyIds?.length ? encounter.enemyIds : [rpick(combat, realm.enemies)];
  ids.forEach((id, i) => {
    combat.enemies.push(makeEnemy(combat, id, laneFor(i, ids.length), diff, false));
  });
  combat.hazards = [{ lane: ri(combat, 3), ...realm.hazard }];
  // Higher difficulties change behaviour, not only numbers.
  if (run.difficulty === 'frayed') for (const e of combat.enemies) e.statuses.strength = (e.statuses.strength ?? 0) + 1;
  if (run.difficulty === 'shattered') for (const e of combat.enemies) {
    e.statuses.strength = (e.statuses.strength ?? 0) + 2;
    e.statuses.ward = (e.statuses.ward ?? 0) + 6;
  }

  // Relic opening effects.
  if (run.relics.includes('void_anchor')) addStatus(combat, combat.player, 'ward', 5, { silent: true });
  if (run.relics.includes('crown_of_thorns')) addStatus(combat, combat.player, 'thorns', 3, { silent: true });
  if (run.relics.includes('glass_heart')) {
    combat.player.maxEnergy += 1;
    combat.player.maxHp = Math.max(1, combat.player.maxHp);
  }
  if (run.relics.includes('echo_charm')) combat.flags.echoCharm = true;
  combat.phoenixAvailable = run.relics.includes('phoenix_feather') && !run.phoenixUsed;
  applyBossModifiers(combat);

  startPlayerTurn(combat, true);
  if (run.relics.includes('chrono_shard')) {
    combat.player.energy += 1;
    drawCards(combat, 1);
    ev(combat, 'relic', { relic: 'chrono_shard', text: 'Chrono Shard: +1 Energy and draw 1.' });
  }
  if (run.relics.includes('sacrificial_dagger')) {
    combat.player.energy += 1;
    loseHp(combat, combat.player, 3);
    ev(combat, 'relic', { relic: 'sacrificial_dagger', text: 'Sacrificial Dagger: +1 Energy, -3 HP.' });
  }
  return combat;
}

function laneFor(i, count) {
  if (count <= 1) return 1;
  if (count === 2) return [0, 2][i] ?? 1;
  return [0, 1, 2][i] ?? 1;
}

function makeEnemy(c, id, lane, diff, summoned = false) {
  const def = ENEMY_BY_ID.get(id) ?? ENEMY_BY_ID.get('cinder_hound');
  // Later realms are not only stranger, they are stronger. Bosses carry an
  // extra share so a final act cannot be walked through.
  const actHp = 1 + (c.act - 1) * 0.1;
  const actDamage = 1 + (c.act - 1) * 0.08;
  const tierHp = def.boss ? 1.15 : def.elite ? 1.08 : 1;
  const hpScale = (diff.enemyHp ?? 1) * actHp * tierHp * (summoned ? 0.6 : 1);
  const hp = Math.max(1, Math.round(def.hp * hpScale));
  return {
    kind: 'enemy',
    uid: `e${c.enemies.length + 1}-${id}-${Math.floor(roll(c) * 9999)}`,
    defId: id,
    name: def.name,
    hp,
    maxHp: hp,
    block: 0,
    lane,
    statuses: {},
    intentIndex: 0,
    phase: 1,
    phaseAt: def.phaseAt ?? 0.5,
    phaseLine: def.phaseLine ?? null,
    art: def.art,
    palette: def.palette,
    lore: def.lore,
    elite: !!def.elite,
    boss: !!def.boss,
    role: def.role,
    damageScale: (diff.enemyDamage ?? 1) * actDamage,
    doomed: false,
    summoned,
    doomTimer: 0,
  };
}

function enemyDef(e) { return ENEMY_BY_ID.get(e.defId); }

function patternOf(e) {
  const def = enemyDef(e);
  if (!def) return [];
  if (e.phase === 2 && def.phase2Pattern?.length) return def.phase2Pattern;
  return def.pattern ?? [];
}

export function currentIntent(e) {
  const p = patternOf(e);
  if (!p.length) return { kind: 'block', amount: 4, label: 'Wait' };
  return p[e.intentIndex % p.length];
}

// ---------------------------------------------------------------------------
// Statuses, damage and healing
// ---------------------------------------------------------------------------

function maxStacks(key) { return STATUSES[key]?.max ?? 99; }

export function addStatus(c, ent, key, n, opts = {}) {
  if (!ent || n === 0) return 0;
  let amount = n;
  // Guardians resist hard control: one stack per application at most.
  if (ent.boss && (key === 'freeze' || key === 'stagger' || key === 'doom')) amount = Math.min(amount, 1);
  const isPlayerSource = opts.source === 'player' || opts.sourceCard;
  if (isPlayerSource && ent.kind === 'enemy') {
    if (c.player.powers.includes('overgrowth') && key === 'poison') amount += 1;
    if (c.relics.includes('nature_idol') && key === 'poison' && !c.relicsUsed.natureIdol) { amount += 2; c.relicsUsed.natureIdol = true; }
    if (c.act === 4 && COSMIC_RULES[c.ruleIndex]?.id === 'unwritten') amount += 1;
  }
  ent.statuses[key] = clamp((ent.statuses[key] ?? 0) + amount, 0, maxStacks(key));
  if (key === 'doom') ent.doomTimer = 3;
  if (key === 'burn' && ent.kind === 'enemy' && c.player.powers.includes('moltenHeart')) gainBlock(c, c.player, 2, { silent: true });
  if (key === 'freeze' && ent.kind === 'enemy' && c.player.powers.includes('frozenAegis')) gainBlock(c, c.player, 4, { silent: true });
  if (!opts.silent) ev(c, 'status', { target: entityRef(ent), status: key, stacks: amount });
  return amount;
}

function gainBlock(c, ent, n, opts = {}) {
  if (!ent || n <= 0) return;
  let amount = n;
  if (opts.resonance && c.relics.includes('resonant_lens')) amount = Math.round(amount * 1.15);
  if (ent.kind === 'player' && c.act === 4 && COSMIC_RULES[c.ruleIndex]?.id === 'gravity') amount += 3;
  ent.block += amount;
  if (ent.kind === 'player') {
    c.totalBlockGained += amount;
    if (c.player.classId === 'frostwarden' && !opts.silent) gainResource(c, 1, 'block');
    if (c.relics.includes('frost_sigil') && opts.element === 'frost' && !c.relicsUsed.frostSigilTurn) {
      c.relicsUsed.frostSigilTurn = true;
      ent.block += 3;
    }
  }
  if (!opts.silent) ev(c, 'block', { target: entityRef(ent), amount });
}

export function dealDamage(c, target, amount, opts = {}) {
  if (!target || amount <= 0) return 0;
  let dmg = amount;
  const attacker = opts.attacker ?? null;
  if (opts.isAttack && attacker) {
    dmg += st(attacker, 'strength');
    if (hasStatus(attacker, 'weak')) dmg = Math.round(dmg * 0.75);
    if (hasStatus(attacker, 'frostbite')) dmg = Math.round(dmg * Math.max(0.2, 1 - 0.2 * st(attacker, 'frostbite')));
    if (hasStatus(attacker, 'corruption')) dmg = Math.round(dmg * (1 + 0.1 * st(attacker, 'corruption')));
  }
  if (target.statuses) {
    if (hasStatus(target, 'vulnerable')) dmg = Math.round(dmg * 1.5);
    if (hasStatus(target, 'fracture')) dmg = Math.round(dmg * (1 + 0.15 * st(target, 'fracture')));
  }
  if (target.boss && opts.isAttack && dmg >= 15 && c.flags.bossTraits?.includes('reactiveArmor') && c.flags.reactiveTurn !== c.turn) {
    dmg = Math.max(1, dmg - 6);
    c.flags.reactiveTurn = c.turn;
    ev(c, 'bossTrait', { name: 'Reactive Armor', desc: 'A heavy blow is reduced by 6.' });
  }
  let shocked = false;
  if (opts.element === 'storm' && target.statuses && hasStatus(target, 'shock')) {
    dmg = Math.round(dmg * 1.5);
    target.statuses.shock -= 1;
    shocked = true;
  }
  if (c.act === 4 && COSMIC_RULES[c.ruleIndex]?.id === 'gravity' && opts.attacker?.kind === 'player') dmg = Math.max(0, dmg - 2);

  let remaining = dmg;
  const blockAbsorb = Math.min(target.block ?? 0, remaining);
  if (blockAbsorb > 0) { target.block -= blockAbsorb; remaining -= blockAbsorb; }
  if (target.statuses) {
    for (const shield of ['barrier', 'ward']) {
      const have = target.statuses[shield] ?? 0;
      const absorb = Math.min(have, remaining);
      if (absorb > 0) { target.statuses[shield] = have - absorb; remaining -= absorb; }
      if (remaining <= 0) break;
    }
  }
  const actual = Math.min(target.hp, remaining);
  target.hp -= actual;
  if (target.kind === 'player') {
    c.player.hp = target.hp;
    if (actual > 0) c.metrics?.damageTaken !== undefined && (c.metrics.damageTaken += actual);
  } else {
    c.totalDamageDealt += actual;
  }
  ev(c, 'damage', { target: entityRef(target), amount: actual, raw: dmg, element: opts.element ?? null, attacker: attacker ? entityRef(attacker) : null, blocked: dmg - actual });
  if (actual > 0) {
    if (opts.attacker?.kind === 'player' && c.lastPlayedCard) {
      const mods = mutationMods(c.lastPlayedCard.mutations ?? []);
      if (mods.lifesteal) heal(c, c.player, mods.lifesteal, { silent: true });
    }
    if (target.kind === 'player' && c.relics.includes('frozen_heart') && !c.relicsUsed.frozenHeart) {
      c.relicsUsed.frozenHeart = true;
      c.player.hp = Math.min(c.player.maxHp, c.player.hp + Math.min(5, actual));
      ev(c, 'relic', { relic: 'frozen_heart', text: 'Frozen Heart absorbs 5 damage.' });
    }
  }
  if (opts.isAttack && target.statuses && hasStatus(target, 'thorns') && attacker) {
    const thorn = st(target, 'thorns');
    if (thorn > 0) {
      attacker.hp -= thorn;
      if (attacker.kind === 'player') c.player.hp = attacker.hp;
      ev(c, 'damage', { target: entityRef(attacker), amount: thorn, raw: thorn, thorns: true });
    }
  }
  if (opts.isAttack && attacker && hasStatus(attacker, 'bleed')) {
    const bleed = st(attacker, 'bleed');
    attacker.hp -= bleed;
    if (attacker.kind === 'player') c.player.hp = attacker.hp;
    attacker.statuses.bleed = Math.max(0, bleed - 1);
    ev(c, 'damage', { target: entityRef(attacker), amount: bleed, raw: bleed, bleed: true });
  }
  if (shocked) {
    const other = c.enemies.find((e) => e !== target && e.hp > 0);
    if (other) dealDamage(c, other, Math.round(dmg * 0.5), { ...opts, isAttack: false, element: 'storm' });
  }
  checkDeaths(c);
  return actual;
}

export function heal(c, ent, amount, opts = {}) {
  if (!ent || amount <= 0) return 0;
  if (ent.kind === 'player' && c.flags.healingReduced) amount = Math.max(1, Math.round(amount * 0.6));
  const before = ent.hp;
  ent.hp = Math.min(ent.maxHp, ent.hp + amount);
  const gained = ent.hp - before;
  if (ent.kind === 'player') {
    c.player.hp = ent.hp;
    c.totalHealing += gained;
    if (gained > 0) {
      if (c.relics.includes('thorned_chalice')) addStatus(c, ent, 'thorns', 2, { silent: true });
      if (c.act === 3 && !c.relicsUsed.livingRootsTurn) {
        c.relicsUsed.livingRootsTurn = true;
        c.player.energy += 1;
        ev(c, 'rule', { text: 'Living Roots: +1 Energy from the first heal this turn.' });
      }
    }
  }
  if (!opts.silent) ev(c, 'heal', { target: entityRef(ent), amount: gained });
  return gained;
}

function loseHp(c, ent, amount, opts = {}) {
  if (!ent || amount <= 0) return;
  let n = amount;
  if (ent.kind === 'player' && c.relics.includes('frozen_heart') && !c.relicsUsed.frozenHeart) {
    n = Math.max(0, n - 5);
    c.relicsUsed.frozenHeart = true;
    ev(c, 'relic', { relic: 'frozen_heart', text: 'Frozen Heart absorbs 5 damage.' });
  }
  ent.hp -= n;
  if (ent.kind === 'player') c.player.hp = ent.hp;
  ev(c, 'damage', { target: entityRef(ent), amount: n, raw: n, selfLoss: true });
  checkDeaths(c);
}

function checkDeaths(c) {
  if (c.player.hp <= 0) {
    if (c.phoenixAvailable && !c.flags.revived) {
      c.phoenixAvailable = false;
      c.flags.revived = true;
      c.flags.phoenixUsedNow = true;
      c.player.hp = Math.max(1, Math.round(c.player.maxHp * 0.25));
      ev(c, 'relic', { relic: 'phoenix_feather', text: 'Phoenix Feather: you return at 25% HP.' });
    } else {
      c.phase = 'defeat';
      c.summary = { victory: false };
    }
  }
  for (const e of c.enemies) {
    if (e.hp <= 0 && !e.doomed) {
      e.doomed = true;
      c.kills += 1;
      ev(c, 'death', { target: entityRef(e), name: e.name });
      if (c.act === 1 && hasStatus(e, 'burn')) {
        const other = c.enemies.find((x) => x !== e && x.hp > 0);
        if (other) addStatus(c, other, 'burn', st(e, 'burn'), { silent: false });
      }
    }
  }
  for (const s of c.summons) if (s.hp <= 0) s.dead = true;
  const alive = c.enemies.some((e) => e.hp > 0);
  if (!alive && c.phase !== 'defeat') {
    c.phase = 'victory';
    c.summary = { victory: true };
  }
}

// ---------------------------------------------------------------------------
// Player turn
// ---------------------------------------------------------------------------

export function startPlayerTurn(c, first = false) {
  if (c.phase === 'victory' || c.phase === 'defeat') return;
  c.turn += 1;
  c.phase = 'player';
  c.cardsPlayedThisTurn = 0;
  c.resonanceThisTurn = 0;
  c.player.freeMoveUsed = false;
  c.player.block = 0;
  c.relicsUsed.frostSigilTurn = false;
  c.relicsUsed.stormBottleTurn = false;
  c.relicsUsed.natureIdol = false;
  c.relicsUsed.livingRootsTurn = false;
  c.relicsUsed.emberCrown = c.relicsUsed.emberCrown ?? false;
  c.relicsUsed.deadStar = c.relicsUsed.deadStar ?? false;
  for (const zone of [c.hand, c.draw, c.discard]) for (const card of zone) card.frozenThisTurn = false;

  // Freeze and Stagger on the player are bounded tempo losses, never lost turns.
  let frozenPenalty = 0;
  if (hasStatus(c.player, 'freeze')) {
    c.player.statuses.freeze -= 1;
    frozenPenalty = 1;
    ev(c, 'rule', { text: 'You are Frozen: -1 Energy this turn.' });
  }
  let staggerPenalty = 0;
  if (hasStatus(c.player, 'stagger')) {
    c.player.statuses.stagger -= 1;
    staggerPenalty = 1;
    ev(c, 'rule', { text: 'You are Staggered: draw 1 fewer card this turn.' });
  }

  // A soft timer: the realm does not let a fight become a staring contest.
  if (c.turn >= 9 && c.turn % 3 === 0) {
    for (const e of c.enemies) if (e.hp > 0) addStatus(c, e, 'strength', 1, { silent: true });
    ev(c, 'rule', { text: 'Reality Pressure: every enemy gains 1 Strength.' });
  }

  // Act IV: a new law every three turns.
  if (c.act === 4) {
    c.ruleTurns += 1;
    if (c.ruleTurns > 3 || first) {
      c.ruleTurns = 1;
      c.ruleIndex = first ? 0 : (c.ruleIndex + 1) % COSMIC_RULES.length;
      ev(c, 'rule', { text: `Reality shifts: ${COSMIC_RULES[c.ruleIndex].name}.` });
    }
  }

  // Turn-start statuses.
  if (hasStatus(c.player, 'poison')) {
    const p = st(c.player, 'poison');
    dealDamage(c, c.player, p, { pierce: true });
    c.player.statuses.poison = Math.max(0, p - 1);
  }
  if (hasStatus(c.player, 'corruption')) {
    loseHp(c, c.player, st(c.player, 'corruption'), { silent: true });
  }
  if (c.phase === 'defeat' || c.player.hp <= 0) { c.phase = 'defeat'; c.summary = { victory: false }; return; }

  // Powers and relic turn-start hooks.
  if (c.player.powers.includes('ashenCrown')) {
    for (const e of c.enemies) if (e.hp > 0) addStatus(c, e, 'burn', 1, { source: 'player' });
  }
  if (c.player.powers.includes('auroraVeil')) addStatus(c, c.player, 'ward', 2, { silent: true });
  if (c.player.powers.includes('spiritBond') && !c.summons.some((s) => !s.dead)) summon(c, 'spirit', 5, 5, c.player.lane);
  if (c.relics.includes('eye_unwritten') && c.turn % 4 === 0) {
    c.player.energy += 1;
    addStatus(c, c.player, 'corruption', 1, { silent: true });
    ev(c, 'relic', { relic: 'eye_unwritten', text: 'The Eye grants 1 Energy and 1 Corruption.' });
  }
  if (c.relics.includes('bloodstone') && c.player.hp < c.player.maxHp / 2) addStatus(c, c.player, 'strength', 2, { silent: true });

  // Energy and cards.
  let energy = c.player.maxEnergy - frozenPenalty;
  if (c.act === 4 && COSMIC_RULES[c.ruleIndex]?.id === 'entropy-tax') energy += 1;
  c.player.energy = Math.max(0, energy);
  let drawCount = 5 - staggerPenalty;
  if (c.player.powers.includes('arcaneFont')) drawCount -= 1;
  if (c.act === 4 && COSMIC_RULES[c.ruleIndex]?.id === 'starlight') drawCount += 1;
  if (first && c.relics.includes('arcane_codex')) drawCount += 1;
  if (!first && c.player.powers.includes('arcaneFont')) c.player.energy += 1;
  drawCards(c, Math.max(1, drawCount));
  applyBossTraitTurnStart(c);

  // Act II mutation: one card in hand freezes (cost +1 this turn).
  if (c.act === 2 && c.hand.length) {
    const target = rpick(c, c.hand);
    if (target && !target.frozenThisTurn) {
      target.frozenThisTurn = true;
      ev(c, 'rule', { text: `Frozen Pages: ${resolveCard(target).name} costs 1 more this turn.` });
    }
  }

  c.hand.forEach((card) => { card.justDrawn = true; });
  ev(c, 'turnStart', { turn: c.turn });
}

export function drawCards(c, n) {
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= HAND_LIMIT) break;
    if (!c.draw.length) {
      if (!c.discard.length) break;
      c.draw = rshuffle(c, c.discard);
      c.discard = [];
      ev(c, 'shuffle', {});
    }
    const card = c.draw.pop();
    if (card) c.hand.push(card);
  }
}

export function discardCard(c, uid) {
  const idx = c.hand.findIndex((x) => x.uid === uid);
  if (idx < 0) return;
  c.discard.push(c.hand.splice(idx, 1)[0]);
}

// ---------------------------------------------------------------------------
// Playing cards
// ---------------------------------------------------------------------------

export function canPlay(c, card, target = {}) {
  if (!card || c.phase !== 'player') return { ok: false, reason: 'Not your turn.' };
  const def = resolveCard(card);
  if (def.curse || (def.keywords ?? []).includes('Unplayable')) return { ok: false, reason: 'Unplayable.' };
  const cost = cardCost(card);
  if (cost > c.player.energy) return { ok: false, reason: 'Not enough Energy.' };
  if (def.target === 'enemy') {
    const e = c.enemies.find((x) => x.uid === target.enemyUid && x.hp > 0);
    if (!e) return { ok: false, reason: 'Choose a living enemy.' };
    if (def.melee && e.lane !== c.player.lane) return { ok: false, reason: 'Melee cards need an enemy in your lane.' };
  }
  if (def.target === 'lane') {
    if (target.lane === undefined) return { ok: false, reason: 'Choose a lane.' };
    if (Math.abs(target.lane - c.player.lane) !== 1) return { ok: false, reason: 'Choose an adjacent lane.' };
  }
  return { ok: true, cost };
}

export function playCard(c, uid, target = {}) {
  const idx = c.hand.findIndex((x) => x.uid === uid);
  if (idx < 0) return { ok: false, reason: 'Card is not in hand.' };
  const card = c.hand[idx];
  const check = canPlay(c, card, target);
  if (!check.ok) return check;
  const def = resolveCard(card);
  const cost = check.cost;
  c.hand.splice(idx, 1);
  c.player.energy -= cost;
  c.cardsPlayedThisTurn += 1;
  c.cardsPlayedTotal = (c.cardsPlayedTotal ?? 0) + 1;
  c.metrics.laneCounts = c.metrics.laneCounts ?? { 0: 0, 1: 0, 2: 0 };
  c.metrics.laneCounts[c.player.lane] = (c.metrics.laneCounts[c.player.lane] ?? 0) + 1;
  c.lastPlayedCard = cloneCard(card);
  c.lastCard = cloneCard(card);
  c.cardRegistry[card.uid] = card;
  const mods = mutationMods(card.mutations);
  c.xpByUid[card.uid] = Math.min(8, (c.xpByUid[card.uid] ?? 0) + 1);
  ev(c, 'cardPlay', { uid: card.uid, name: def.name, element: def.element, cost });

  const targetEnemy = c.enemies.find((e) => e.uid === target.enemyUid && e.hp > 0) ?? null;
  if (mods.selfDamage) loseHp(c, c.player, mods.selfDamage);
  if (mods.corrupted && !c.flags.corruptedPaid) { c.flags.corruptedPaid = true; loseHp(c, c.player, 2); }

  const ctx = {
    c,
    card,
    def,
    targetEnemy,
    targetLane: target.lane ?? c.player.lane,
    source: 'player',
    multiplier: 1,
    isResonance: false,
    mods,
  };
  resolveEffects(c, def.effects ?? [], ctx);

  if (def.category === 'power') {
    for (const e of def.effects ?? []) {
      if (e.op === 'power' && !c.player.powers.includes(e.power)) c.player.powers.push(e.power);
    }
    ev(c, 'power', { name: def.name });
  } else if ((def.keywords ?? []).includes('Exhaust') || card.temporary || card.mutations.includes('ethereal')) {
    c.exhaust.push(card);
  } else {
    c.discard.push(card);
  }

  // Echoes: dual-element cards leave two marks, in the card's own order.
  if (!def.curse && def.category !== 'power') {
    const elements = cardElements(card);
    let count = 1;
    if (elements[1]) count += 1;
    if (c.flags.extraEcho) { count += c.flags.extraEcho; c.flags.extraEcho = 0; }
    if (c.flags.echoCharm) { count += 1; c.flags.echoCharm = false; }
    if (mods.echoExtra) count += mods.echoExtra;
    for (let i = 0; i < count; i++) {
      const el = elements[Math.min(i, elements.length - 1)];
      addEcho(c, el, card, def);
    }
  }

  // Class resource: only cards of the Weaver's own schools feed it.
  const affinity = {
    pyreborn: ['fire', 'blood'], frostwarden: ['frost', 'holy'],
    voidarchitect: ['void', 'arcane'], wildroot: ['nature', 'storm'],
  }[c.player.classId] ?? [];
  if (cardElements(card).some((e) => affinity.includes(e))) gainResource(c, 1, 'card');
  if (c.relics.includes('storm_bottle') && def.element === 'storm' && !c.relicsUsed.stormBottleTurn) {
    c.relicsUsed.stormBottleTurn = true;
    c.player.energy += 1;
    ev(c, 'relic', { relic: 'storm_bottle', text: 'Bottled Storm: +1 Energy.' });
  }
  if (c.relics.includes('frost_sigil') && def.element === 'frost' && !c.relicsUsed.frostSigilTurn) {
    c.relicsUsed.frostSigilTurn = true;
    gainBlock(c, c.player, 3, { element: 'frost' });
  }

  checkDeaths(c);
  return { ok: true };
}

function gainResource(c, n, reason) {
  const cls = CLASS_BY_ID.get(c.player.classId);
  if (!cls) return;
  const before = c.player.classResource;
  c.player.classResource = clamp(before + n, 0, cls.ability.max);
  if (c.player.classResource !== before) ev(c, 'resource', { value: c.player.classResource, max: cls.ability.max, reason });
}

export function useClassAbility(c) {
  if (c.phase !== 'player') return { ok: false, reason: 'Not your turn.' };
  if (c.player.abilityUsedTurn === c.turn) return { ok: false, reason: 'Already used this turn.' };
  if (hasStatus(c.player, 'silence')) { c.player.statuses.silence -= 1; return { ok: false, reason: 'You are Silenced.' }; }
  const cls = CLASS_BY_ID.get(c.player.classId);
  const cost = cls.ability.cost;
  if (c.player.classResource < cost) return { ok: false, reason: `Needs ${cost} ${cls.ability.short}.` };
  if (c.player.classId === 'voidarchitect' && !c.lastCard) return { ok: false, reason: 'No card to rewrite yet.' };
  c.player.abilityUsedTurn = c.turn;
  c.player.classResource -= cost;
  ev(c, 'ability', { name: cls.ability.name, classId: c.player.classId });

  if (c.player.classId === 'pyreborn') {
    for (const e of c.enemies) if (e.hp > 0) {
      dealDamage(c, e, 8 + c.act * 2, { attacker: c.player, isAttack: true, element: 'fire' });
      addStatus(c, e, 'burn', 2, { source: 'player' });
    }
  } else if (c.player.classId === 'frostwarden') {
    for (const e of c.enemies) if (e.hp > 0) addStatus(c, e, 'freeze', 1, { source: 'player' });
    gainBlock(c, c.player, 8);
  } else if (c.player.classId === 'voidarchitect') {
    const replay = cloneCard(c.lastCard);
    replay.temporary = true;
    replay.uid = `rw-${c.turn}-${replay.uid}`;
    const def = resolveCard(replay);
    ev(c, 'rewrite', { name: def.name });
    resolveEffects(c, def.effects ?? [], { c, card: replay, def, targetEnemy: c.enemies.find((e) => e.hp > 0), source: 'player', multiplier: 1, isResonance: false, mods: mutationMods(replay.mutations), rewrite: true });
  } else if (c.player.classId === 'wildroot') {
    const existing = c.summons.find((s) => !s.dead && s.summon === 'spirit');
    if (existing) {
      existing.atk += 3;
      existing.maxHp += 3;
      existing.hp += 3;
      ev(c, 'summon', { name: 'Spirit empowered', atk: existing.atk, hp: existing.hp });
    } else {
      summon(c, 'spirit', 3 + c.player.classResource, 3 + c.player.classResource, c.player.lane);
    }
  }
  checkDeaths(c);
  return { ok: true };
}

export function movePlayer(c, lane) {
  if (c.phase !== 'player') return { ok: false, reason: 'Not your turn.' };
  if (c.player.freeMoveUsed) return { ok: false, reason: 'You already repositioned this turn.' };
  if (Math.abs(lane - c.player.lane) !== 1) return { ok: false, reason: 'You can only move to an adjacent lane.' };
  c.player.lane = lane;
  c.player.freeMoveUsed = true;
  ev(c, 'move', { lane });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Echo Chain and resonances
// ---------------------------------------------------------------------------

function addEcho(c, element, card, def) {
  if (!element) return;
  if (c.chain.length >= c.chainCapacity) c.chain.shift();
  c.chain.push({ element, cardUid: card?.uid ?? null, name: def?.name ?? 'Echo' });
  c.metrics.maxChain = Math.max(c.metrics.maxChain ?? 0, c.chain.length);
  ev(c, 'echo', { element, name: def?.name ?? 'Echo' });
  resolveChain(c);
}

function findRecipe(seq) {
  const key = seq.join('>');
  return RESONANCES.find((r) => r.seq.join('>') === key) ?? null;
}

function longestSuffixRecipe(c) {
  let best = null;
  for (let len = Math.min(4, c.chain.length); len >= 2; len--) {
    const seq = c.chain.slice(-len).map((e) => e.element);
    const r = findRecipe(seq);
    if (r) { best = r; break; }
  }
  return best;
}

export function resolveChain(c) {
  if (c.held) {
    const seqNow = c.chain.slice(-4).map((e) => e.element);
    const possible = RESONANCES
      .filter((r) => r.seq.length > c.held.seq.length && seqNow.slice(-r.seq.length).join('>') === r.seq.join('>'))
      .sort((a, b) => b.seq.length - a.seq.length)[0];
    if (possible) {
      const held = c.held;
      c.held = null;
      triggerResonance(c, possible);
    } else {
      const held = c.held;
      c.held = null;
      triggerResonance(c, held);
    }
  }
  for (let guard = 0; guard < 12; guard++) {
    if (c.held) break;
    const r = longestSuffixRecipe(c);
    if (!r) break;
    const key = r.seq.join('>');
    if (r.seq.length === 2 && HOLDABLE.has(key) && c.autoHold && c.chain.length < c.chainCapacity && !c.flags.noHold) {
      c.held = r;
      ev(c, 'hold', { name: r.name, seq: r.seq });
      break;
    }
    triggerResonance(c, r);
  }
}

export function releaseHeld(c) {
  if (!c.held) return;
  const held = c.held;
  c.held = null;
  triggerResonance(c, held);
  resolveChain(c);
}

function triggerResonance(c, recipe) {
  // Consume the matching suffix; remember which cards took part first.
  const n = recipe.seq.length;
  const involved = c.chain.slice(-n);
  for (let i = 0; i < n; i++) c.chain.pop();
  c.resonanceThisTurn += 1;
  c.resonanceLog.push(recipe.id);
  let mult = 1;
  if (c.relics.includes('resonant_lens')) mult += 0.15;
  if (c.flags.resonanceBonus) { mult += c.flags.resonanceBonus; c.flags.resonanceBonus = 0; }
  for (const entry of involved) {
    const card = c.cardRegistry[entry.cardUid];
    if (!card) continue;
    if (card.mutations?.includes('resonant')) mult += 0.2;
    if (card.mutations?.includes('recursive')) drawCards(c, 1);
  }
  if (c.act === 4) {
    const rule = COSMIC_RULES[c.ruleIndex]?.id;
    if (rule === 'prismatic' || rule === 'amplified') mult += 0.5;
  }
  // Class affinity nudges the resonance toward that class's identity.
  const lastEl = recipe.seq[recipe.seq.length - 1];
  if (c.player.classId === 'pyreborn' && recipe.seq.includes('fire')) addStatus(c, c.enemies.find((e) => e.hp > 0), 'burn', 1, { source: 'player', silent: true });
  if (c.player.classId === 'frostwarden' && recipe.seq.includes('frost')) gainBlock(c, c.player, 2, { silent: true });
  if (c.player.classId === 'voidarchitect' && (recipe.seq.includes('void') || recipe.seq.includes('arcane'))) drawCards(c, 1);
  if (c.player.classId === 'wildroot' && recipe.seq.includes('nature')) addStatus(c, c.enemies.find((e) => e.hp > 0), 'poison', 1, { source: 'player', silent: true });

  if (c.relics.includes('ember_crown') && !c.relicsUsed.emberCrown && recipe.seq.includes('fire')) {
    c.relicsUsed.emberCrown = true;
    for (const e of c.enemies) if (e.hp > 0) addStatus(c, e, 'burn', 3, { source: 'player' });
    ev(c, 'relic', { relic: 'ember_crown', text: 'Crown of the Cinder King: 3 Burn to ALL enemies.' });
  }
  if (c.relics.includes('dead_star') && !c.relicsUsed.deadStar && recipe.seq.length >= 3) {
    c.relicsUsed.deadStar = true;
    for (const e of c.enemies) if (e.hp > 0) dealDamage(c, e, 8, { element: null, isAttack: false });
    ev(c, 'relic', { relic: 'dead_star', text: 'Memory of a Dead Star: +8 damage to ALL enemies.' });
  }
  if (c.player.powers.includes('echoChamber') && c.resonanceThisTurn === 1) drawCards(c, 1);

  c.lastResonance = { id: recipe.id, name: recipe.name, seq: recipe.seq, desc: recipe.desc };
  ev(c, 'resonance', { id: recipe.id, name: recipe.name, seq: recipe.seq, desc: recipe.desc, multiplier: mult });
  resolveEffects(c, recipe.effects, {
    c,
    source: 'resonance',
    multiplier: mult,
    isResonance: true,
    recipe,
    element: lastEl,
  });

  // Experience for cards that took part.
  for (const e of involved) if (e.cardUid) c.xpByUid[e.cardUid] = Math.min(8, (c.xpByUid[e.cardUid] ?? 0) + 2);

  if (c.flags.bossTraits?.includes('dissonance')) {
    c.flags.dissonanceCount = (c.flags.dissonanceCount ?? 0) + 1;
    if (c.flags.dissonanceCount >= 3) {
      c.flags.dissonanceCount = 0;
      c.chain = [];
      ev(c, 'bossTrait', { name: 'Dissonance', desc: 'The Echo Chain is cleared.' });
    }
  }
  checkDeaths(c);
}

// ---------------------------------------------------------------------------
// Effect resolution
// ---------------------------------------------------------------------------

function livingEnemies(c) { return c.enemies.filter((e) => e.hp > 0); }

function chooseTarget(c, spec, ctx) {
  if (!spec || spec === 'enemy') return ctx.targetEnemy ?? livingEnemies(c)[0] ?? null;
  if (spec === 'allEnemies') return livingEnemies(c);
  if (spec === 'randomEnemy') return rpick(c, livingEnemies(c)) ?? null;
  if (spec === 'self') return c.player;
  if (spec === 'allAllies') return [c.player, ...c.summons.filter((s) => !s.dead)];
  if (spec === 'ally') return c.summons.find((s) => !s.dead) ?? c.player;
  return ctx.targetEnemy ?? livingEnemies(c)[0] ?? null;
}

function scaled(c, base, ctx, op) {
  let n = base;
  if (op === 'damage' || op === 'block' || op === 'heal') {
    if (ctx.isResonance) n = Math.round(n * (ctx.multiplier ?? 1));
  }
  return n;
}

export function resolveEffects(c, effects, ctx = {}) {
  const mods = ctx.mods ?? mutationMods(ctx.card?.mutations ?? []);
  for (const e of effects ?? []) {
    if (c.phase === 'victory' || c.phase === 'defeat') break;
    switch (e.op) {
      case 'damage': {
        const targets = e.target === 'allEnemies' ? livingEnemies(c) : e.target === 'randomEnemy' ? [rpick(c, livingEnemies(c))].filter(Boolean) : [chooseTarget(c, e.target, ctx)].filter(Boolean);
        const hits = e.hits ?? 1;
        for (let h = 0; h < hits; h++) {
          for (const t of targets) {
            if (!t || t.hp <= 0) continue;
            let amount = scaled(c, e.amount ?? 0, ctx, 'damage') + (ctx.source === 'player' ? mods.damage : 0);
            if (mods.unstable) amount += ri(c, 5);
            if (mods.corrupted) amount = Math.round(amount * 1.25);
            if (ctx.rewrite) amount = Math.round(amount * 0.8);
            dealDamage(c, t, amount, { attacker: ctx.source === 'player' ? c.player : ctx.attacker, isAttack: true, element: e.element ?? ctx.element ?? ctx.def?.element });
          }
        }
        break;
      }
      case 'block': {
        gainBlock(c, c.player, scaled(c, e.amount ?? 0, ctx, 'block') + (ctx.source === 'player' ? mods.block : 0), { resonance: ctx.isResonance, element: ctx.def?.element });
        break;
      }
      case 'status': {
        const targets = e.target === 'allEnemies' ? livingEnemies(c) : e.target === 'self' ? [c.player] : e.target === 'randomEnemy' ? [rpick(c, livingEnemies(c))].filter(Boolean) : [chooseTarget(c, e.target, ctx)].filter(Boolean);
        for (const t of targets) addStatus(c, t, e.status, e.stacks ?? 1, { source: ctx.source, sourceCard: ctx.card });
        break;
      }
      case 'draw': drawCards(c, e.amount ?? 1); break;
      case 'energy': c.player.energy += e.amount ?? 1; ev(c, 'energy', { amount: e.amount ?? 1 }); break;
      case 'heal': heal(c, c.player, scaled(c, e.amount ?? 0, ctx, 'heal')); break;
      case 'loseHp': loseHp(c, c.player, e.amount ?? 0); break;
      case 'summon': summon(c, e.summon ?? 'spirit', e.hp ?? 3, e.atk ?? 3, c.player.lane, { leech: !!e.leech }); break;
      case 'move': {
        const lane = ctx.targetLane;
        if (lane !== undefined && Math.abs(lane - c.player.lane) === 1) c.player.lane = lane;
        break;
      }
      case 'cleanse': {
        for (const key of Object.keys(c.player.statuses)) {
          if (STATUSES[key]?.kind === 'debuff' || STATUSES[key]?.kind === 'control') c.player.statuses[key] = 0;
        }
        ev(c, 'cleanse', {});
        break;
      }
      case 'discard': {
        for (let i = 0; i < (e.amount ?? 1); i++) {
          if (!c.hand.length) break;
          c.discard.push(c.hand.splice(ri(c, c.hand.length), 1)[0]);
        }
        break;
      }
      case 'addCard': {
        const card = newCard(e.cardId, { temporary: true });
        if (e.to === 'hand') c.hand.push(card); else c.discard.push(card);
        break;
      }
      case 'stripBlock': {
        const t = chooseTarget(c, e.target, ctx);
        if (t) { const n = Math.min(t.block ?? 0, e.amount ?? 0); t.block -= n; ev(c, 'blockLoss', { target: entityRef(t), amount: n }); }
        break;
      }
      case 'consumeStatus': {
        const t = chooseTarget(c, e.target, ctx);
        if (t?.statuses) t.statuses[e.status] = 0;
        break;
      }
      case 'consumeStatusDamage': {
        const t = chooseTarget(c, e.target, ctx);
        if (t?.statuses) {
          const n = (t.statuses[e.status] ?? 0) * (e.multiplier ?? 1);
          t.statuses[e.status] = 0;
          if (n > 0) dealDamage(c, t, n, { element: ctx.def?.element, isAttack: false });
        }
        break;
      }
      case 'bonusIfStatus': {
        const t = chooseTarget(c, e.target, ctx);
        if (t && hasStatus(t, e.status)) dealDamage(c, t, e.amount ?? 0, { attacker: c.player, isAttack: true, element: ctx.def?.element });
        break;
      }
      case 'bonusIfBothStatus': {
        const t = chooseTarget(c, e.target, ctx);
        if (t && hasStatus(t, e.a) && hasStatus(t, e.b)) dealDamage(c, t, e.amount ?? 0, { attacker: c.player, isAttack: true, element: ctx.def?.element });
        break;
      }
      case 'healIfKill': {
        if (ctx.targetEnemy && ctx.targetEnemy.hp <= 0) heal(c, c.player, e.amount ?? 0);
        break;
      }
      case 'setFlag': c.flags[e.flag] = (c.flags[e.flag] ?? 0) + (e.value ?? 1); break;
      case 'power': if (!c.player.powers.includes(e.power)) c.player.powers.push(e.power); break;
      case 'copyLastCard': {
        if (c.lastPlayedCard) {
          const copy = cloneCard(c.lastPlayedCard);
          copy.uid = `cp-${c.turn}-${ri(c, 99999)}`;
          copy.costMod = -Math.max(0, resolveCard(copy).cost ?? 0) - (copy.costMod ?? 0);
          copy.temporary = true;
          c.hand.push(copy);
        }
        break;
      }
      case 'duplicateHandCard': {
        const target = c.hand.length ? rpick(c, c.hand) : null;
        if (target) {
          const copy = cloneCard(target);
          copy.uid = `dup-${c.turn}-${ri(c, 99999)}`;
          copy.costMod = -99;
          copy.temporary = true;
          c.hand.push(copy);
        }
        break;
      }
      case 'foldHand': {
        const n = c.hand.length;
        c.discard.push(...c.hand.splice(0));
        drawCards(c, n + (e.bonus ?? 1));
        break;
      }
      case 'curseTurnEnd': break;
      case 'curseDrawPenalty': break;
      default: break;
    }
  }
}

function summon(c, name, hp, atk, lane, opts = {}) {
  let h = hp;
  let a = atk;
  if (c.player.powers.includes('verdantSurge')) { h += 2; a += 2; }
  if (c.relics.includes('hollow_crown') && !c.enemies.some((e) => e.lane === lane) && !c.summons.some((s) => s.lane === lane && !s.dead)) h += 5;
  c.summons.push({
    kind: 'summon', uid: `s${c.turn}-${c.summons.length}-${ri(c, 999)}`, name: name[0].toUpperCase() + name.slice(1),
    hp: h, maxHp: h, atk: a, lane, leech: !!opts.leech, turnsLeft: 3, dead: false,
  });
  ev(c, 'summon', { name, hp: h, atk: a, lane });
}

// ---------------------------------------------------------------------------
// Ending the turn and enemies acting
// ---------------------------------------------------------------------------

export function endTurn(c) {
  if (c.phase !== 'player') return { ok: false, reason: 'Not your turn.' };
  if (c.held) releaseHeld(c);
  c.chain = [];
  c.flags.extraEcho = 0;

  // Retain and ethereal handling, then discard.
  const retained = [];
  const toDiscard = [];
  for (const card of c.hand) {
    const def = resolveCard(card);
    if ((def.keywords ?? []).includes('Ethereal')) c.exhaust.push(card);
    else if ((def.keywords ?? []).includes('Retain')) retained.push(card);
    else toDiscard.push(card);
  }
  c.hand = [];
  if (c.relics.includes('broken_hourglass') && toDiscard.length) {
    retained.push(toDiscard.shift());
    ev(c, 'relic', { relic: 'broken_hourglass', text: 'The Broken Hourglass retains a card.' });
  }
  c.discard.push(...toDiscard);
  c.hand.push(...retained);
  c.hand = c.hand.slice(0, HAND_LIMIT);

  // End-of-turn player statuses and powers.
  if (hasStatus(c.player, 'burn')) {
    const b = st(c.player, 'burn');
    dealDamage(c, c.player, b, { isAttack: false });
    c.player.statuses.burn = Math.max(0, b - 1);
  }
  if (hasStatus(c.player, 'regen')) {
    heal(c, c.player, st(c.player, 'regen'));
    c.player.statuses.regen -= 1;
  }
  if (c.player.powers.includes('sanctuary')) gainBlock(c, c.player, 4, { silent: true });
  for (const key of ['weak', 'vulnerable', 'fracture', 'frostbite']) if (st(c.player, key) > 0) c.player.statuses[key] -= 1;
  if (c.player.doomTimer > 0) {
    c.player.doomTimer -= 1;
    if (c.player.doomTimer === 0 && hasStatus(c.player, 'doom')) {
      dealDamage(c, c.player, 8 * st(c.player, 'doom'), { isAttack: false });
      c.player.statuses.doom = 0;
    }
  }
  if (c.phase === 'defeat' || c.player.hp <= 0) { c.phase = 'defeat'; c.summary = { victory: false }; return { ok: true }; }

  // Summons strike before the enemies answer.
  for (const s of c.summons) {
    if (s.dead || s.hp <= 0) continue;
    const target = c.enemies.find((e) => e.hp > 0 && e.lane === s.lane) ?? c.enemies.find((e) => e.hp > 0);
    if (target) {
      dealDamage(c, target, s.atk, { attacker: { statuses: {}, kind: 'summon' }, isAttack: true, element: 'nature' });
      if (s.leech) heal(c, c.player, 2, { silent: true });
    }
    s.turnsLeft -= 1;
    if (s.turnsLeft <= 0) s.dead = true;
  }
  c.summons = c.summons.filter((s) => !s.dead && s.hp > 0);

  for (const hazard of c.hazards ?? []) {
    if (hazard.lane !== c.player.lane) continue;
    ev(c, 'hazard', { name: hazard.name, text: hazard.desc });
    if (hazard.id === 'emberVent') loseHp(c, c.player, 4);
    else if (hazard.id === 'rimeField') addStatus(c, c.player, 'frostbite', 1, {});
    else if (hazard.id === 'sporeTide') addStatus(c, c.player, 'poison', 2, {});
    else if (hazard.id === 'gravityScar') { addStatus(c, c.player, 'fracture', 1, {}); addStatus(c, c.player, 'weak', 1, {}); }
  }

  if (c.phase === 'victory' || c.phase === 'defeat') return { ok: true };

  // Enemies act in lane order.
  const order = c.enemies.filter((e) => e.hp > 0).sort((a, b) => a.lane - b.lane);
  for (const e of order) {
    if (e.hp <= 0 || c.phase === 'defeat' || c.phase === 'victory') continue;
    enemyAct(c, e);
  }

  if (c.phase === 'victory' || c.phase === 'defeat') return { ok: true };
  startPlayerTurn(c);
  return { ok: true };
}

function enemyAct(c, e) {
  // Start-of-turn statuses.
  if (hasStatus(e, 'poison')) {
    const p = st(e, 'poison');
    dealDamage(c, e, p, { isAttack: false });
    e.statuses.poison = Math.max(0, p - 1);
  }
  e.block = 0; // last turn's block expires now
  if (e.hp <= 0) return;

  if (hasStatus(e, 'freeze')) {
    e.statuses.freeze -= 1;
    ev(c, 'skip', { name: e.name, reason: 'Frozen' });
    endEnemyStatuses(c, e);
    return;
  }
  if (hasStatus(e, 'stagger')) {
    e.statuses.stagger -= 1;
    ev(c, 'skip', { name: e.name, reason: 'Staggered' });
    endEnemyStatuses(c, e);
    return;
  }
  if (c.act === 4 && COSMIC_RULES[c.ruleIndex]?.id === 'fractured-lanes' && ri(c, 2) === 0) {
    e.lane = ri(c, 3);
  }

  const intent = currentIntent(e);
  ev(c, 'intent', { enemy: entityRef(e), name: e.name, label: intent.label, kind: intent.kind });
  resolveIntent(c, e, intent);
  if (e.hp > 0) e.intentIndex = (e.intentIndex + 1) % Math.max(1, patternOf(e).length);
  if (e.hp > 0 && e.boss && e.phase === 1 && e.hp / e.maxHp <= e.phaseAt) {
    e.phase = 2;
    e.intentIndex = 0;
    addStatus(c, e, 'strength', 2, { silent: true });
    ev(c, 'bossPhase', { name: e.name, line: e.phaseLine });
  }
  endEnemyStatuses(c, e);
}

function endEnemyStatuses(c, e) {
  if (e.hp <= 0) return;
  if (hasStatus(e, 'burn')) {
    const b = st(e, 'burn');
    dealDamage(c, e, b, { isAttack: false });
    e.statuses.burn = Math.max(0, b - 1);
  }
  if (hasStatus(e, 'regen')) {
    heal(c, e, st(e, 'regen'), { silent: true });
    e.statuses.regen -= 1;
  }
  for (const key of ['weak', 'vulnerable', 'fracture', 'frostbite']) if (st(e, key) > 0) e.statuses[key] -= 1;
  if (e.doomTimer > 0) {
    e.doomTimer -= 1;
    if (e.doomTimer === 0 && hasStatus(e, 'doom')) {
      dealDamage(c, e, 8 * st(e, 'doom'), { isAttack: false });
      e.statuses.doom = 0;
    }
  }
}

function lanesHit(lanes, enemyLane, playerLane) {
  if (lanes === 'all') return true;
  if (lanes === 'adjacent') return Math.abs(enemyLane - playerLane) <= 1;
  if (lanes === 'random') return true;
  return enemyLane === playerLane;
}

function resolveIntent(c, e, intent) {
  if (!intent) return;
  const dmgScale = e.damageScale ?? 1;
  if (intent.kind === 'attack') {
    const hits = intent.hits ?? 1;
    for (let h = 0; h < hits; h++) {
      if (e.hp <= 0) break;
      const hit = lanesHit(intent.lanes, e.lane, c.player.lane);
      if (hit) {
        dealDamage(c, c.player, Math.round((intent.damage ?? 0) * dmgScale), { attacker: e, isAttack: true, element: intent.element ?? null });
        ev(c, 'enemyHit', { enemy: e.name, lane: e.lane });
      } else {
        ev(c, 'miss', { enemy: e.name, lane: e.lane });
      }
      // Area attacks also wash over summons.
      if (intent.lanes === 'all') {
        for (const s of c.summons) if (!s.dead && s.hp > 0) {
          s.hp -= Math.round((intent.damage ?? 0) * dmgScale * 0.6);
          if (s.hp <= 0) s.dead = true;
        }
        c.summons = c.summons.filter((s) => !s.dead && s.hp > 0);
      }
    }
  } else if (intent.kind === 'block') {
    e.block += intent.amount ?? 5;
    ev(c, 'block', { target: entityRef(e), amount: intent.amount ?? 5 });
  } else if (intent.kind === 'buff') {
    addStatus(c, e, intent.status, intent.stacks ?? 1, {});
  } else if (intent.kind === 'debuff') {
    addStatus(c, c.player, intent.status, intent.stacks ?? 1, {});
  } else if (intent.kind === 'heal') {
    heal(c, e, intent.amount ?? 5, {});
  } else if (intent.kind === 'summon') {
    const lane = ri(c, 3);
    const summoned = makeEnemy(c, intent.enemy, lane, DIFFICULTY_BY_ID.get(c.difficulty) ?? { enemyHp: 1, enemyDamage: 1 }, true);
    c.enemies.push(summoned);
    ev(c, 'summonEnemy', { name: summoned.name, lane });
  } else if (intent.kind === 'special') {
    if (hasStatus(e, 'silence')) {
      e.statuses.silence -= 1;
      ev(c, 'skip', { name: e.name, reason: 'Silenced' });
    } else {
      resolveSpecial(c, e, intent.special);
    }
  }
  if (intent.extra && e.hp > 0) resolveIntent(c, e, intent.extra);
  checkDeaths(c);
}

function resolveSpecial(c, e, special) {
  switch (special) {
    case 'crownOfAsh':
      for (const x of c.enemies) if (x.hp > 0) addStatus(c, x, 'burn', 2, {});
      addStatus(c, c.player, 'burn', 3, {});
      addStatus(c, e, 'strength', 2, {});
      ev(c, 'special', { name: 'Ash Ascendant', text: 'The crown scatters embers across everything.' });
      break;
    case 'glacierPrison':
      addStatus(c, c.player, 'freeze', 1, {});
      c.player.energy = Math.max(0, c.player.energy - 1);
      ev(c, 'special', { name: 'Prison of Ages', text: 'You lose 1 Energy and are Frozen.' });
      break;
    case 'rootSpread':
      for (const s of c.summons) s.dead = true;
      c.summons = [];
      dealDamage(c, c.player, 8, { attacker: e, isAttack: true, element: 'nature' });
      addStatus(c, c.player, 'poison', 3, {});
      ev(c, 'special', { name: 'The Forest Moves', text: 'Roots crush your summons and poison you.' });
      break;
    case 'unwrite': {
      if (c.hand.length) {
        const idx = ri(c, c.hand.length);
        const [card] = c.hand.splice(idx, 1);
        c.exhaust.push(card);
        ev(c, 'special', { name: 'Erase a Card', text: `${resolveCard(card).name} is unwritten from this combat.` });
      }
      dealDamage(c, c.player, 6, { attacker: e, isAttack: true, element: 'void' });
      break;
    }
    case 'drainEnergy':
      c.player.energy = Math.max(0, c.player.energy - 1);
      e.hp = Math.min(e.maxHp, e.hp + 4);
      ev(c, 'special', { name: 'Siphon', text: 'The leech drinks 1 Energy and heals 4.' });
      break;
    case 'gravityPull':
      c.player.lane = (c.player.lane + 1 + ri(c, 2)) % 3;
      dealDamage(c, c.player, 5, { attacker: e, isAttack: true, element: 'void' });
      addStatus(c, c.player, 'stagger', 1, {});
      ev(c, 'special', { name: 'Gravity Well', text: 'You are pulled to another lane and Staggered.' });
      break;
    default:
      break;
  }
  checkDeaths(c);
}

// ---------------------------------------------------------------------------
// Read helpers for the UI
// ---------------------------------------------------------------------------

export function intentPreview(c, e) {
  const intent = currentIntent(e);
  if (hasStatus(e, 'freeze')) return { ...intent, display: 'FROZEN', damage: 0 };
  if (hasStatus(e, 'stagger')) return { ...intent, display: 'STAGGERED', damage: 0 };
  let damage = 0;
  if (intent.kind === 'attack') {
    let d = intent.damage ?? 0;
    d += st(e, 'strength');
    if (hasStatus(e, 'weak')) d = Math.round(d * 0.75);
    if (hasStatus(e, 'frostbite')) d = Math.round(d * Math.max(0.2, 1 - 0.2 * st(e, 'frostbite')));
    if (hasStatus(c.player, 'vulnerable')) d = Math.round(d * 1.5);
    if (hasStatus(c.player, 'fracture')) d = Math.round(d * (1 + 0.15 * st(c.player, 'fracture')));
    damage = Math.max(0, Math.round(d * (e.damageScale ?? 1)));
  }
  return { ...intent, damage, display: intent.label };
}

// A readable, honest estimate for the selected card against one enemy. It uses
// the same status maths as dealDamage; unstable mutations show their average.
export function previewCard(c, card, enemy = null) {
  const def = resolveCard(card);
  const mods = mutationMods(card.mutations ?? []);
  let raw = 0, hits = 0, block = 0;
  const statuses = [];
  for (const e of def.effects ?? []) {
    if (e.op === 'damage') {
      const n = e.hits ?? 1;
      raw += ((e.amount ?? 0) + (mods.damage ?? 0)) * n;
      hits += n;
    } else if (e.op === 'block') block += (e.amount ?? 0) + (mods.block ?? 0);
    else if (e.op === 'status' && e.target !== 'self') statuses.push(`${e.stacks} ${e.status}`);
  }
  let damage = raw + st(c.player, 'strength') * hits;
  if (hasStatus(c.player, 'weak')) damage *= 0.75;
  if (hasStatus(c.player, 'frostbite')) damage *= Math.max(0.2, 1 - 0.2 * st(c.player, 'frostbite'));
  if (hasStatus(c.player, 'corruption')) damage *= 1 + 0.1 * st(c.player, 'corruption');
  if (mods.corrupted) damage *= 1.25;
  if (mods.unstable) damage += 2 * hits;
  if (enemy) {
    if (hasStatus(enemy, 'vulnerable')) damage *= 1.5;
    if (hasStatus(enemy, 'fracture')) damage *= 1 + 0.15 * st(enemy, 'fracture');
  }
  return { damage: Math.max(0, Math.round(damage)), block, statuses };
}

export function chainPreview(c, element) {
  if (!element) return { recipe: null, seq: c.chain.map((x) => x.element) };
  const seq = [...c.chain.map((x) => x.element), element];
  let found = null;
  for (let len = Math.min(4, seq.length); len >= 2; len--) {
    const r = findRecipe(seq.slice(-len));
    if (r) { found = r; break; }
  }
  return { recipe: found, seq };
}

export function bossAdaptiveModifiers(run) {
  const m = run.metrics ?? {};
  const top = Object.entries({
    poison: m.poisonApplied ?? 0,
    summon: m.summons ?? 0,
    block: m.blockGained ?? 0,
    burst: m.maxHit ?? 0,
    resonance: m.resonances ?? 0,
    heal: m.healing ?? 0,
  }).sort((a, b) => b[1] - a[1]);
  const pool = {
    poison: { id: 'cleansingPulse', name: 'Cleansing Pulse', desc: 'Every 3 turns, removes Poison from itself.' },
    summon: { id: 'rootAndRuin', name: 'Root and Ruin', desc: 'Every 4 turns, deals 6 damage to all your summons.' },
    block: { id: 'entropyMarch', name: 'Entropy March', desc: 'Gains 1 Strength every 3 turns.' },
    burst: { id: 'reactiveArmor', name: 'Reactive Armor', desc: 'The first 15+ damage hit each turn is reduced by 6.' },
    resonance: { id: 'dissonance', name: 'Dissonance', desc: 'After every 3 resonances, clears your Echo Chain.' },
    heal: { id: 'witheringGaze', name: 'Withering Gaze', desc: 'Your healing is reduced by 40%.' },
  };
  const picked = [];
  for (const [key, val] of top) {
    if (val > 0 && pool[key] && picked.length < 2) picked.push(pool[key]);
  }
  if (!picked.length) picked.push(pool.resonance);
  return picked;
}

export function applyBossModifiers(c) {
  if (!c.bossModifiers?.length) return;
  for (const m of c.bossModifiers) {
    ev(c, 'bossTrait', { name: m.name, desc: m.desc });
  }
  c.flags.bossTraits = c.bossModifiers.map((m) => m.id);
}

export function applyBossTraitTurnStart(c) {
  if (!c.flags.bossTraits) return;
  const traits = c.flags.bossTraits;
  const boss = c.enemies.find((e) => e.boss && e.hp > 0);
  if (!boss) return;
  if (traits.includes('cleansingPulse') && c.turn % 3 === 0) {
    boss.statuses.poison = 0;
    ev(c, 'bossTrait', { name: 'Cleansing Pulse', desc: 'Poison is cleansed.' });
  }
  if (traits.includes('entropyMarch') && c.turn % 3 === 0) addStatus(c, boss, 'strength', 1, { silent: true });
  if (traits.includes('rootAndRuin') && c.turn % 4 === 0) {
    for (const s of c.summons) s.hp -= 6;
    c.summons = c.summons.filter((s) => s.hp > 0);
    ev(c, 'bossTrait', { name: 'Root and Ruin', desc: 'Your summons take 6 damage.' });
  }
  if (traits.includes('witheringGaze')) c.flags.healingReduced = true;
}

export { LANES, HAND_LIMIT, MAX_CHAIN_DEFAULT, gainBlock, loseHp };

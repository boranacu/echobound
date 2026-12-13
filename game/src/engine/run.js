// The run layer: seeded maps, rewards, shops, forges, events, saves and the
// transition between acts. Combat hands its result back here.
import { RNG, seedNumber, makeSeed, hashString } from '../rng.js';
import { CLASS_BY_ID, DIFFICULTY_BY_ID } from '../data/classes.js';
import { REALM_BY_ACT, REALM_NODE_WEIGHTS, COSMIC_RULES } from '../data/realms.js';
import { RELICS, RELIC_BY_ID, RELIC_POOL } from '../data/relics.js';
import { ENEMY_BY_ID, enemiesOfAct } from '../data/enemies.js';
import { CARDS, CARD_BY_ID, NEUTRAL_POOL, CURSE_IDS, classPool, cardDef } from '../data/cards.js';
import { EVENTS, EVENT_BY_ID } from '../data/events.js';
import { RESONANCES } from '../data/resonance.js';
import {
  newCard, cloneCard, resolveCard, canEvolve, evolveCard, evolutionOptions,
  fuseCards, previewFusion, baseDef, rarityRank,
} from './cards.js';
import { bossAdaptiveModifiers, applyBossModifiers } from './combat.js';

export const RUN_VERSION = 1;
export const SAVE_KEY = 'echobound.run.v1';

// ---------------------------------------------------------------------------
// Seeded helpers on a run
// ---------------------------------------------------------------------------
function rr(run) { const r = RNG.from(run.rngState); const v = r.next(); run.rngState = r.save(); return v; }
function rint(run, n) { return Math.floor(rr(run) * n); }
function rpick(run, list) { return list.length ? list[rint(run, list.length)] : undefined; }
function rshuffle(run, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rint(run, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function rweighted(run, entries) {
  const total = entries.reduce((s, e) => s + e.weight, 0);
  let roll = rr(run) * total;
  for (const e of entries) { roll -= e.weight; if (roll < 0) return e.value; }
  return entries[entries.length - 1]?.value;
}

// ---------------------------------------------------------------------------
// Creating a run
// ---------------------------------------------------------------------------
export function createRun({ classId, difficulty = 'woven', seedText = '', tutorial = true }) {
  const cls = CLASS_BY_ID.get(classId) ?? CLASS_BY_ID.get('pyreborn');
  const seed = seedNumber(seedText || makeSeed());
  const run = {
    version: RUN_VERSION,
    seed,
    seedText: String(seedText || seed),
    classId: cls.id,
    difficulty,
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    gold: 100,
    deck: cls.startingDeck.map((id) => newCard(id)),
    relics: [],
    act: 1,
    map: null,
    position: null,
    visited: [],
    rngState: seed >>> 0,
    metrics: {
      damageByElement: {}, cardsPlayed: 0, blockGained: 0, healing: 0, summons: 0,
      poisonApplied: 0, burnApplied: 0, resonances: 0, turns: 0, maxHit: 0,
      laneCounts: { 0: 0, 1: 0, 2: 0 }, cardTypes: {}, maxChain: 0,
    },
    stats: { totalDamage: 0, totalBlock: 0, totalHealing: 0, enemiesDefeated: 0, bossesDefeated: 0, cardsEvolved: 0, cardsFused: 0, largestResonance: null, longestChain: 0 },
    discoveredResonances: [],
    screen: 'map',
    pendingEncounter: null,
    pendingReward: null,
    merchant: null,
    forge: null,
    event: null,
    rest: null,
    treasure: null,
    summary: null,
    tutorial: !!tutorial,
    tutorialHints: {},
    log: [],
    pendingActAdvance: false,
    extraReward: null,
    startedAt: Date.now(),
    uidCounter: 1,
  };
  run.map = generateActMap(run, 1);
  return run;
}

export function runLog(run, text) {
  run.log.unshift({ turn: Date.now(), text });
  run.log = run.log.slice(0, 80);
}

// ---------------------------------------------------------------------------
// Map generation
// ---------------------------------------------------------------------------
export function generateActMap(run, act) {
  const realm = REALM_BY_ACT.get(act);
  const rows = 8;
  const cols = 3;
  const nodes = {};
  for (let row = 1; row <= rows; row++) {
    const count = row === rows ? 1 : cols;
    for (let col = 0; col < count; col++) {
      const id = `a${act}-r${row}-n${col + 1}`;
      nodes[id] = { id, row, col, act, type: 'combat', edges: [], visited: false };
    }
  }
  // Edges: every node leads somewhere, every node in a row is reachable.
  for (let row = 1; row < rows; row++) {
    const cur = Object.values(nodes).filter((n) => n.row === row);
    const next = Object.values(nodes).filter((n) => n.row === row + 1);
    for (const n of cur) {
      const near = next.filter((m) => Math.abs(m.col - n.col) <= 1);
      const pool = near.length ? near : next;
      const count = row >= rows - 1 ? pool.length : 1 + (rint(run, 2) === 0 ? 1 : 0);
      const chosen = rshuffle(run, pool).slice(0, Math.min(count, pool.length));
      n.edges = [...new Set([...n.edges, ...chosen.map((m) => m.id)])];
    }
    for (const m of next) {
      if (!cur.some((n) => n.edges.includes(m.id))) {
        const near = cur.slice().sort((a, b) => Math.abs(a.col - m.col) - Math.abs(b.col - m.col))[0];
        near.edges.push(m.id);
      }
    }
  }
  const weights = REALM_NODE_WEIGHTS[act] ?? REALM_NODE_WEIGHTS[1];
  const entries = Object.entries(weights).map(([value, weight]) => ({ value, weight }));
  const all = Object.values(nodes);
  for (const n of all) {
    if (n.row === rows) { n.type = 'boss'; continue; }
    if (n.row === 1) { n.type = 'combat'; continue; }
    if (n.row === rows - 1) { n.type = rweighted(run, [{ value: 'rest', weight: 5 }, { value: 'merchant', weight: 2 }, { value: 'forge', weight: 2 }, { value: 'combat', weight: 2 }]); continue; }
    n.type = rweighted(run, entries);
  }
  // Guarantee the core stops exist, and keep elites out of the first two rows.
  const middle = all.filter((n) => n.row >= 2 && n.row <= rows - 2);
  for (const need of ['rest', 'merchant', 'forge', 'treasure', 'event', 'shrine']) {
    if (!middle.some((n) => n.type === need)) {
      const candidates = middle.filter((n) => n.type === 'combat');
      if (candidates.length) rpick(run, candidates).type = need;
    }
  }
  for (const n of all) if (n.row < 3 && n.type === 'elite') n.type = 'combat';
  const elites = all.filter((n) => n.type === 'elite');
  while (elites.length > (act >= 3 ? 3 : 2)) elites.pop().type = 'combat';
  return { act, realmId: realm.id, rows, nodes, start: all.filter((n) => n.row === 1).map((n) => n.id) };
}

export function mapNodes(run) { return Object.values(run.map.nodes); }

export function availableNodes(run) {
  if (!run.map) return [];
  if (!run.position) return run.map.nodes ? Object.values(run.map.nodes).filter((n) => n.row === 1) : [];
  const node = run.map.nodes[run.position];
  if (!node) return [];
  return node.edges.map((id) => run.map.nodes[id]).filter((n) => n && !n.visited);
}

export function enterNode(run, nodeId) {
  const node = run.map.nodes[nodeId];
  if (!node || !availableNodes(run).some((n) => n.id === nodeId)) return false;
  node.visited = true;
  run.position = nodeId;
  run.visited.push(nodeId);
  run.screen = 'map';
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    prepareCombat(run, node);
  } else if (node.type === 'merchant') {
    openMerchant(run);
    run.screen = 'merchant';
  } else if (node.type === 'rest') {
    run.rest = { done: false };
    run.screen = 'rest';
  } else if (node.type === 'forge') {
    run.forge = { used: false };
    run.screen = 'forge';
  } else if (node.type === 'treasure') {
    openTreasure(run);
    run.screen = 'treasure';
  } else if (node.type === 'event') {
    openEvent(run);
    run.screen = 'event';
  } else if (node.type === 'shrine') {
    run.shrine = { done: false, result: null };
    run.screen = 'shrine';
  }
  return true;
}

// ---------------------------------------------------------------------------
// Encounters
// ---------------------------------------------------------------------------
export function prepareCombat(run, node) {
  const realm = REALM_BY_ACT.get(run.act);
  const kind = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'normal';
  let enemyIds;
  if (kind === 'boss') enemyIds = [realm.boss];
  else if (kind === 'elite') {
    enemyIds = [rpick(run, realm.elites)];
    if (run.act >= 3 && rint(run, 2) === 0) enemyIds.push(rpick(run, realm.enemies));
  } else {
    const count = run.act === 1 ? (rint(run, 3) === 0 ? 2 : 1) : run.act === 2 ? 1 + rint(run, 2) : 2 + rint(run, 2);
    enemyIds = [];
    for (let i = 0; i < count; i++) enemyIds.push(rpick(run, realm.enemies));
  }
  let bossModifiers = [];
  if (kind === 'boss') {
    const count = (run.act >= 4 ? 2 : 1) + (run.difficulty === 'shattered' ? 1 : 0);
    bossModifiers = bossAdaptiveModifiers(run).slice(0, count);
  }
  run.pendingEncounter = { kind, enemyIds, nodeId: node.id, bossModifiers };
  run.screen = 'combat';
  runLog(run, `${kind === 'boss' ? 'Boss' : kind === 'elite' ? 'Elite' : 'Combat'} in ${realm.name}.`);
}

// ---------------------------------------------------------------------------
// Rewards
// ---------------------------------------------------------------------------
function poolOf(run) {
  return [...classPool(run.classId), ...NEUTRAL_POOL];
}

export function rewardCards(run, count = 3) {
  const pool = poolOf(run);
  const byRarity = { common: [], uncommon: [], rare: [] };
  for (const id of pool) { const d = CARD_BY_ID.get(id); if (d) byRarity[d.rarity]?.push(id); }
  const act = run.act;
  const weights = [
    { value: 'common', weight: Math.max(30, 62 - act * 6) },
    { value: 'uncommon', weight: 28 + act * 3 },
    { value: 'rare', weight: 8 + act * 3 },
  ];
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 80) {
    const rarity = rweighted(run, weights);
    const id = rpick(run, byRarity[rarity] ?? []);
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

export function rewardRelic(run, rarity = null) {
  const owned = new Set(run.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id) && (!rarity || r.rarity === rarity));
  if (!pool.length) return null;
  const weights = pool.map((r) => ({ value: r.id, weight: r.rarity === 'common' ? 6 : r.rarity === 'uncommon' ? 3 : 1 }));
  return rweighted(run, weights);
}

export function finishCombat(run, combat) {
  run.hp = combat.player.hp;
  if (combat.flags?.phoenixUsedNow) {
    run.phoenixUsed = true;
    run.relics = run.relics.filter((r) => r !== 'phoenix_feather');
    runLog(run, 'The Phoenix Feather breaks.');
  }
  const diff = DIFFICULTY_BY_ID.get(run.difficulty) ?? DIFFICULTY_BY_ID.get('woven');
  if (combat.phase === 'defeat' || run.hp <= 0) {
    run.hp = 0;
    run.summary = buildSummary(run, false);
    run.screen = 'summary';
    clearRun();
    return;
  }
  // Experience is committed to the real deck, never to temporary copies.
  // Winning the fight is itself a lesson; elites and bosses teach more.
  const winBonus = combat.kind === 'boss' ? 3 : combat.kind === 'elite' ? 2 : 1;
  for (const card of run.deck) {
    const gained = combat.xpByUid[card.uid] ?? 0;
    if (gained > 0) { card.xp += Math.min(9, gained + winBonus); card.timesPlayed = (card.timesPlayed ?? 0) + 1; }
  }
  // Metrics feed the adaptive final boss.
  const m = run.metrics;
  for (const e of combat.events) {
    if (e.type === 'damage' && e.attacker === 'player') {
      if (e.element) m.damageByElement[e.element] = (m.damageByElement[e.element] ?? 0) + (e.amount ?? 0);
      m.maxHit = Math.max(m.maxHit, e.amount ?? 0);
    }
    if (e.type === 'status' && String(e.target).startsWith('enemy')) {
      if (e.status === 'poison') m.poisonApplied += e.stacks ?? 0;
      if (e.status === 'burn') m.burnApplied += e.stacks ?? 0;
    }
    if (e.type === 'summon') m.summons += 1;
    if (e.type === 'resonance') m.resonances += 1;
  }
  m.turns += combat.turn;
  m.blockGained += combat.totalBlockGained;
  m.healing += combat.totalHealing;
  m.cardsPlayed += combat.cardsPlayedTotal ?? 0;
  m.maxChain = Math.max(m.maxChain, combat.metrics?.maxChain ?? 0);
  for (const [lane, n] of Object.entries(combat.metrics?.laneCounts ?? {})) m.laneCounts[lane] = (m.laneCounts[lane] ?? 0) + n;
  for (const card of Object.values(combat.cardRegistry ?? {})) {
    const cat = resolveCard(card).category;
    m.cardTypes[cat] = (m.cardTypes[cat] ?? 0) + 1;
  }
  run.stats.totalDamage += combat.totalDamageDealt;
  run.stats.totalBlock += combat.totalBlockGained;
  run.stats.totalHealing += combat.totalHealing;
  run.stats.enemiesDefeated += combat.kills;
  run.stats.longestChain = Math.max(run.stats.longestChain, combat.metrics?.maxChain ?? 0);
  for (const rid of combat.resonanceLog) {
    const rec = RESONANCES.find((x) => x.id === rid);
    if (rec && (!run.stats.largestResonance || rec.seq.length > (run.stats.largestResonance.seq?.length ?? 0))) {
      run.stats.largestResonance = { id: rec.id, name: rec.name, seq: rec.seq };
    }
    if (!run.discoveredResonances.includes(rid)) run.discoveredResonances.push(rid);
  }
  if (combat.kind === 'boss') run.stats.bossesDefeated += 1;

  let gold = combat.kind === 'boss' ? 90 : combat.kind === 'elite' ? 52 : 22;
  gold += run.act * 4 + rint(run, 10);
  if (combat.kind === 'elite' && run.relics.includes('shattered_compass')) gold += 25;
  gold = Math.round(gold * diff.gold);
  run.gold += gold;

  const choices = rewardCards(run, 3 + (run.relics.includes('weaver_needle') ? 1 : 0));
  const relic = combat.kind === 'normal' ? (rr(run) < 0.28 ? rewardRelic(run) : null) : rewardRelic(run, combat.kind === 'boss' ? 'rare' : null);
  const evolvable = run.deck.filter((c) => canEvolve(c)).map((c) => c.uid);
  run.pendingReward = { gold, cardChoices: choices, relic, evolvable, kind: combat.kind, greed: combat.kind === 'elite', skipHeal: combat.kind === 'boss' ? Math.round(run.maxHp * 0.2) : 0 };
  if (combat.kind === 'boss') {
    run.pendingActAdvance = true;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.2));
  }
  if (run.extraReward === 'rareRelic') {
    const extra = rewardRelic(run, 'rare');
    if (extra) addRelic(run, extra);
  }
  run.extraReward = null;
  run.screen = 'reward';
}

// The Greed Rift: after an elite, a controlled temptation with a real cost.
export function greedMark(run) {
  if (!run.pendingReward?.greed) return { ok: false };
  run.pendingReward.greed = false;
  const relic = rewardRelic(run, 'rare');
  if (relic) addRelic(run, relic);
  const curse = rpick(run, CURSE_IDS);
  run.deck.push(newCard(curse, { uid: nextRunUid(run) }));
  runLog(run, `The Greed Rift marks you: ${CARD_BY_ID.get(curse)?.name}.`);
  return { ok: true, relic, curse };
}

export function greedSeal(run) {
  if (run.pendingReward) run.pendingReward.greed = false;
  return { ok: true };
}

export function chooseReward(run, cardId) {
  if (!run.pendingReward) return;
  if (cardId) {
    const card = newCard(cardId, { uid: nextRunUid(run) });
    run.deck.push(card);
    runLog(run, `Added ${resolveCard(card).name}.`);
  }
  if (run.pendingReward.relic && !run.relics.includes(run.pendingReward.relic)) addRelic(run, run.pendingReward.relic);
  run.pendingReward = null;
  if (run.pendingActAdvance) {
    run.pendingActAdvance = false;
    advanceAct(run);
  } else {
    run.screen = 'map';
  }
}

export function advanceAct(run) {
  if (run.act >= 4) {
    run.summary = buildSummary(run, true);
    run.screen = 'summary';
    clearRun();
    return;
  }
  run.act += 1;
  run.map = generateActMap(run, run.act);
  run.position = null;
  run.visited = [];
  run.screen = 'map';
  runLog(run, `Entered Act ${run.act}: ${REALM_BY_ACT.get(run.act).name}.`);
}

function nextRunUid(run) {
  run.uidCounter = (run.uidCounter ?? 1) + 1;
  return `r${run.uidCounter.toString(36)}`;
}

export function addRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  const relic = RELIC_BY_ID.get(id);
  if (id === 'merchant_coin') run.gold += 50;
  if (id === 'glass_heart') { run.maxHp = Math.max(20, run.maxHp - 10); run.hp = Math.min(run.hp, run.maxHp); }
  runLog(run, `Relic: ${relic?.name ?? id}.`);
}

// ---------------------------------------------------------------------------
// Merchants, rest, forge, treasure
// ---------------------------------------------------------------------------
export function openMerchant(run) {
  const discount = run.relics.includes('merchant_coin') ? 0.75 : 1;
  const cards = rewardCards(run, 4).map((id) => ({ id, price: Math.round((45 + rint(run, 35)) * discount), sold: false }));
  const relics = [];
  for (let i = 0; i < 2; i++) {
    const id = rewardRelic(run);
    if (id && !relics.some((r) => r.id === id)) relics.push({ id, price: Math.round((120 + rint(run, 80)) * discount), sold: false });
  }
  run.merchant = {
    cards, relics,
    services: {
      remove: { price: Math.round(75 * discount), used: false },
      heal: { price: Math.round(35 * discount), used: false },
      upgrade: { price: Math.round(60 * discount), used: false },
    },
  };
}

export function merchantBuy(run, kind, index) {
  const m = run.merchant;
  if (!m) return { ok: false, reason: 'No merchant.' };
  if (kind === 'card') {
    const item = m.cards[index];
    if (!item || item.sold) return { ok: false, reason: 'Sold.' };
    if (run.gold < item.price) return { ok: false, reason: 'Not enough gold.' };
    run.gold -= item.price; item.sold = true;
    run.deck.push(newCard(item.id, { uid: nextRunUid(run) }));
    return { ok: true };
  }
  if (kind === 'relic') {
    const item = m.relics[index];
    if (!item || item.sold) return { ok: false, reason: 'Sold.' };
    if (run.gold < item.price) return { ok: false, reason: 'Not enough gold.' };
    run.gold -= item.price; item.sold = true; addRelic(run, item.id);
    return { ok: true };
  }
  const svc = m.services[kind];
  if (!svc || svc.used) return { ok: false, reason: 'Already used.' };
  if (run.gold < svc.price) return { ok: false, reason: 'Not enough gold.' };
  run.gold -= svc.price; svc.used = true;
  if (kind === 'heal') healRun(run, Math.round(run.maxHp * 0.3));
  if (kind === 'remove') run.merchant.removeReady = true;
  if (kind === 'upgrade') run.merchant.upgradeReady = true;
  return { ok: true };
}

export function healRun(run, amount) {
  const diff = DIFFICULTY_BY_ID.get(run.difficulty) ?? { healing: 1 };
  run.hp = Math.min(run.maxHp, run.hp + Math.max(1, Math.round(amount * diff.healing)));
}

export function leaveNode(run) {
  run.screen = 'map';
  run.merchant = null;
  run.forge = null;
  run.event = null;
  run.rest = null;
  run.treasure = null;
  run.shrine = null;
}

export function shrineChoice(run, kind) {
  if (!run.shrine || run.shrine.done) return { ok: false, reason: 'The shrine is quiet.' };
  let text = '';
  if (kind === 'blood') {
    run.maxHp = Math.max(20, run.maxHp - 8);
    run.hp = Math.min(run.hp, run.maxHp);
    const id = rewardRelic(run, 'rare');
    if (id) addRelic(run, id);
    text = `You leave eight years of yourself on the altar. It gives you ${RELIC_BY_ID.get(id)?.name ?? 'a relic'}.`;
  } else if (kind === 'touch') {
    const id = rewardRelic(run);
    if (id) addRelic(run, id);
    const curse = rpick(run, CURSE_IDS);
    run.deck.push(newCard(curse, { uid: nextRunUid(run) }));
    text = `The shard is warm. You gain ${RELIC_BY_ID.get(id)?.name ?? 'a relic'} and ${CARD_BY_ID.get(curse)?.name ?? 'a curse'}.`;
  } else if (kind === 'cleanse') {
    if (run.gold < 40) return { ok: false, reason: 'The shrine wants 40 gold.' };
    run.gold -= 40;
    const curse = run.deck.find((c) => CARD_BY_ID.get(c.defId)?.curse);
    if (curse) {
      run.deck = run.deck.filter((c) => c.uid !== curse.uid);
      text = `The shrine swallows ${CARD_BY_ID.get(curse.defId)?.name}. You feel lighter.`;
    } else {
      const card = rpick(run, run.deck.filter((c) => !c.upgraded));
      if (card) { card.upgraded = true; text = `The shrine sharpens ${resolveCard(card).name}.`; }
      else text = 'The shrine takes your gold and returns only silence.';
    }
  } else {
    leaveNode(run);
    return { ok: true, left: true };
  }
  run.shrine.done = true;
  run.shrine.result = text;
  return { ok: true, text };
}

export function restAction(run, kind, uid = null, optionId = null) {
  if (!run.rest || run.rest.done) return { ok: false, reason: 'Already rested.' };
  if (kind === 'heal') {
    healRun(run, Math.round(run.maxHp * 0.3) + (run.relics.includes('holy_grail') ? 10 : 0));
  } else if (kind === 'smith') {
    const res = upgradeCardAt(run, uid);
    if (!res.ok) return res;
  } else if (kind === 'evolve') {
    const res = evolveAt(run, uid, optionId);
    if (!res.ok) return res;
  }
  run.rest.done = true;
  run.screen = 'map';
  return { ok: true };
}

export function merchantChooseCard(run, uid) {
  if (!run.merchant) return { ok: false };
  const m = run.merchant;
  if (m.removeReady) {
    const res = removeCardAt(run, uid);
    if (!res.ok) return res;
    m.removeReady = false;
    return res;
  }
  if (m.upgradeReady) {
    const res = upgradeCardAt(run, uid);
    if (!res.ok) return res;
    m.upgradeReady = false;
    return res;
  }
  return { ok: false, reason: 'Nothing to choose.' };
}

export function openTreasure(run) {
  const relic = rewardRelic(run);
  const gold = 35 + rint(run, 40);
  run.gold += gold;
  if (relic) addRelic(run, relic);
  const cardId = rewardCards(run, 1)[0];
  run.treasure = { relic, gold, cardId, taken: false };
}

export function takeTreasureCard(run) {
  if (!run.treasure || run.treasure.taken) return;
  run.treasure.taken = true;
  if (run.treasure.cardId) run.deck.push(newCard(run.treasure.cardId, { uid: nextRunUid(run) }));
  run.screen = 'map';
}

// ---------------------------------------------------------------------------
// Forge and evolution
// ---------------------------------------------------------------------------
export function forgePreview(run, aUid, bUid) {
  const a = run.deck.find((c) => c.uid === aUid);
  const b = run.deck.find((c) => c.uid === bUid);
  if (!a || !b || aUid === bUid) return null;
  // Rendering a preview must never consume the run's RNG: seed it from the pair.
  const rng = RNG.from(hashString(`${run.seed}:${aUid}:${bUid}:forge`));
  return previewFusion(a, b, rng);
}

export function forgeFuse(run, aUid, bUid) {
  if (run.forge?.used) return { ok: false, reason: 'The Forge has already answered once.' };
  const ai = run.deck.findIndex((c) => c.uid === aUid);
  const bi = run.deck.findIndex((c) => c.uid === bUid);
  if (ai < 0 || bi < 0 || ai === bi) return { ok: false, reason: 'Choose two different cards.' };
  const rng = RNG.from(hashString(`${run.seed}:${aUid}:${bUid}:forge`));
  const fused = fuseCards(run.deck[ai], run.deck[bi], rng);
  fused.uid = nextRunUid(run);
  const keep = run.deck.filter((_, i) => i !== ai && i !== bi);
  keep.push(fused);
  run.deck = keep;
  run.forge.used = true;
  run.stats.cardsFused += 1;
  runLog(run, `Forged ${resolveCard(fused).name}.`);
  return { ok: true, card: fused };
}

export function evolveAt(run, uid, optionId) {
  const card = run.deck.find((c) => c.uid === uid);
  if (!card || !canEvolve(card)) return { ok: false, reason: 'This card is not ready to evolve.' };
  const options = evolutionOptions(card);
  const opt = options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, reason: 'Unknown evolution.' };
  evolveCard(card, opt);
  run.stats.cardsEvolved += 1;
  runLog(run, `Evolved ${resolveCard(card).name}.`);
  return { ok: true, card };
}

export function upgradeCardAt(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (!card) return { ok: false, reason: 'No card.' };
  if (card.upgraded) return { ok: false, reason: 'Already upgraded.' };
  card.upgraded = true;
  return { ok: true, card };
}

export function removeCardAt(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i < 0) return { ok: false, reason: 'No card.' };
  if (run.deck.length <= 5) return { ok: false, reason: 'Your deck is already tiny.' };
  const [card] = run.deck.splice(i, 1);
  return { ok: true, card };
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
export function openEvent(run) {
  const id = rpick(run, EVENTS).id;
  run.event = { id, done: false, result: null };
}

export function chooseEvent(run, index) {
  if (!run.event || run.event.done) return { ok: false };
  const def = EVENT_BY_ID.get(run.event.id);
  const choice = def?.choices[index];
  if (!choice) return { ok: false };
  if (choice.require?.gold && run.gold < choice.require.gold) return { ok: false, reason: 'Not enough gold.' };
  const results = [];
  for (const outcome of choice.outcomes) {
    const res = applyOutcome(run, outcome);
    if (res) results.push(res);
  }
  run.event.done = true;
  run.event.result = results;
  if (run.screen === 'combat') return { ok: true, combat: true };
  return { ok: true, results };
}

export function applyOutcome(run, outcome) {
  switch (outcome.op) {
    case 'gainGold': run.gold += outcome.amount ?? 0; return `+${outcome.amount} gold`;
    case 'loseGold': run.gold = Math.max(0, run.gold - (outcome.amount ?? 0)); return `-${outcome.amount} gold`;
    case 'heal': healRun(run, outcome.amount ?? 0); return `Healed ${outcome.amount}`;
    case 'damage': run.hp = Math.max(1, run.hp - (outcome.amount ?? 0)); return `-${outcome.amount} HP`;
    case 'maxHp': run.maxHp += outcome.amount ?? 0; run.hp = Math.max(1, Math.min(run.maxHp, run.hp + Math.max(0, outcome.amount ?? 0))); return `${outcome.amount > 0 ? '+' : ''}${outcome.amount} max HP`;
    case 'gainRelic': { const id = rewardRelic(run, outcome.rarity ?? null); if (id) { addRelic(run, id); return `Relic: ${RELIC_BY_ID.get(id)?.name}`; } return 'No relic left to find'; }
    case 'gainCurse': { const id = rpick(run, CURSE_IDS); run.deck.push(newCard(id, { uid: nextRunUid(run) })); return `Curse: ${CARD_BY_ID.get(id)?.name}`; }
    case 'gainCard': {
      const ids = rewardCards(run, outcome.count ?? 1);
      for (const id of ids) run.deck.push(newCard(id, { uid: nextRunUid(run) }));
      return `Gained ${ids.map((id) => CARD_BY_ID.get(id)?.name).join(', ')}`;
    }
    case 'upgradeRandom': { const card = rpick(run, run.deck.filter((c) => !c.upgraded)); if (card) { card.upgraded = true; return `Upgraded ${resolveCard(card).name}`; } return 'Nothing to upgrade'; }
    case 'duplicateRandom': { const card = rpick(run, run.deck); if (card) { const copy = cloneCard(card); copy.uid = nextRunUid(run); run.deck.push(copy); return `Duplicated ${resolveCard(card).name}`; } return 'Nothing to duplicate'; }
    case 'mutateRandom': {
      const card = rpick(run, run.deck.filter((c) => c.mutations.length < 2));
      if (card) { const pool = ['echoing', 'crystalline', 'resonant', 'ancient', 'vampiric', 'volatile'].filter((m) => !card.mutations.includes(m)); const m = rpick(run, pool); if (m) card.mutations.push(m); return `Mutated ${resolveCard(card).name}: ${m}`; }
      return 'Nothing to mutate';
    }
    case 'fuseRandom': {
      const pool = run.deck.filter((c) => !CARD_BY_ID.get(c.defId)?.curse);
      if (pool.length >= 2) { const a = rpick(run, pool); const b = rpick(run, pool.filter((x) => x.uid !== a.uid)); const rng = RNG.from(run.rngState); const fused = fuseCards(a, b, rng); run.rngState = rng.save(); fused.uid = nextRunUid(run); run.deck = run.deck.filter((c) => c.uid !== a.uid && c.uid !== b.uid); run.deck.push(fused); return `Fused into ${resolveCard(fused).name}`; }
      return 'Not enough cards to fuse';
    }
    case 'removeRandom': { const card = rpick(run, run.deck); if (card && run.deck.length > 5) { run.deck = run.deck.filter((c) => c.uid !== card.uid); return `Removed ${resolveCard(card).name}`; } return 'Nothing removed'; }
    case 'transformRandom': {
      const card = rpick(run, run.deck);
      if (card) { const pool = CARDS.filter((c) => !c.curse && c.rarity === (CARD_BY_ID.get(card.defId)?.rarity ?? 'common')); const next = rpick(run, pool); if (next) { card.defId = next.id; card.custom = null; card.evoPath = null; return `Transformed into ${next.name}`; } }
      return 'Nothing transformed';
    }
    case 'discoverResonance': { const pool = RESONANCES.filter((r) => !run.discoveredResonances.includes(r.id)); const r = rpick(run, pool); if (r) { run.discoveredResonances.push(r.id); return `Discovered resonance: ${r.name}`; } return 'The Echo Chain had nothing new to say'; }
    case 'copyStrongest': {
      const sorted = run.deck.slice().sort((a, b) => (resolveCard(b).cost ?? 0) - (resolveCard(a).cost ?? 0) || rarityRank(resolveCard(b).rarity) - rarityRank(resolveCard(a).rarity));
      const strongest = sorted[0];
      if (strongest) {
        const copy = cloneCard(strongest);
        copy.uid = nextRunUid(run);
        if (outcome.corrupt) copy.mutations = [...new Set([...copy.mutations, 'corrupted'])].slice(0, 2);
        run.deck.push(copy);
        return `${outcome.corrupt ? 'Corrupted copy' : 'Copy'} of ${resolveCard(copy).name}`;
      }
      return 'No card to copy';
    }
    case 'fightElite': {
      const node = { id: 'event-elite', type: 'elite' };
      prepareCombat(run, node);
      run.extraReward = outcome.reward ?? null;
      return 'An elite blocks the path';
    }
    default: return null;
  }
}

// ---------------------------------------------------------------------------
// Summary, save, load
// ---------------------------------------------------------------------------
export function buildSummary(run, victory) {
  return {
    victory,
    seed: run.seedText,
    classId: run.classId,
    difficulty: run.difficulty,
    actsCompleted: victory ? 4 : Math.max(0, run.act - 1),
    actReached: run.act,
    enemiesDefeated: run.stats.enemiesDefeated,
    bossesDefeated: run.stats.bossesDefeated,
    damageDealt: run.stats.totalDamage,
    damageBlocked: run.stats.totalBlock,
    healing: run.stats.totalHealing,
    largestResonance: run.stats.largestResonance,
    longestChain: run.stats.longestChain,
    cardsEvolved: run.stats.cardsEvolved,
    cardsFused: run.stats.cardsFused,
    deck: run.deck.map((c) => ({ uid: c.uid, defId: c.defId, custom: c.custom, stage: c.stage, mutations: c.mutations, evoPath: c.evoPath, upgraded: c.upgraded })),
    relics: run.relics.slice(),
    discoveredResonances: run.discoveredResonances.slice(),
    gold: run.gold,
  };
}

export function saveRun(run) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: RUN_VERSION, savedAt: Date.now(), run }));
    return true;
  } catch { return false; }
}

export function loadRun() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data.version !== RUN_VERSION || !data.run) return null;
    return data.run;
  } catch { return null; }
}

export function hasSavedRun() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

export function clearRun() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing */ }
}

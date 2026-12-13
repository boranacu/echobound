// Headless engine tests: maps, every card, every enemy, every relic, statuses,
// fusion, evolution, serialisation. Run: node tools/enginetest.mjs
import assert from 'node:assert';
import {
  createRun, generateActMap, availableNodes, enterNode, prepareCombat, finishCombat,
  chooseReward, leaveNode, forgeFuse, forgePreview, evolveAt, restAction, chooseEvent,
} from '../game/src/engine/run.js';
import {
  createCombat, playCard, endTurn, canPlay, useClassAbility, movePlayer,
  addStatus, intentPreview, chainPreview, currentIntent,
} from '../game/src/engine/combat.js';
import { CARDS, CARD_BY_ID } from '../game/src/data/cards.js';
import { CLASSES } from '../game/src/data/classes.js';
import { RELICS } from '../game/src/data/relics.js';
import { ENEMIES } from '../game/src/data/enemies.js';
import { REALMS } from '../game/src/data/realms.js';
import { RESONANCES } from '../game/src/data/resonance.js';
import { STATUSES } from '../game/src/data/elements.js';
import { newCard, resolveCard, canEvolve, evolutionOptions, evolveCard, fuseCards, previewFusion } from '../game/src/engine/cards.js';
import { RNG } from '../game/src/rng.js';

let passed = 0, failed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; }
  catch (err) { failed++; failures.push(`${name}: ${err.message}`); }
}

function quietRun(seed = 12345) {
  return createRun({ classId: 'pyreborn', difficulty: 'woven', seedText: String(seed), tutorial: false });
}

// ---------------------------------------------------------------------------
// 1. Map generation is traversable and varied.
// ---------------------------------------------------------------------------
test('maps: every act is forward-traversable with a boss', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const run = quietRun(seed);
    for (let act = 1; act <= 4; act++) {
      run.act = act;
      const map = generateActMap(run, act);
      const nodes = Object.values(map.nodes);
      const byRow = new Map();
      for (const n of nodes) { if (!byRow.has(n.row)) byRow.set(n.row, []); byRow.get(n.row).push(n); }
      assert.equal(byRow.get(8).length, 1, 'one boss');
      assert.equal(byRow.get(8)[0].type, 'boss');
      // Reach every node from row 1.
      const seen = new Set(byRow.get(1).map((n) => n.id));
      const stack = [...seen];
      while (stack.length) { const id = stack.pop(); for (const to of map.nodes[id].edges) if (!seen.has(to)) { seen.add(to); stack.push(to); } }
      assert.equal(seen.size, nodes.length, `unreachable node at act ${act} seed ${seed}`);
      // Every node reaches the boss.
      for (const n of nodes) {
        const s = new Set([n.id]); const st = [n.id];
        while (st.length) { const id = st.pop(); for (const to of map.nodes[id].edges) if (!s.has(to)) { s.add(to); st.push(to); } }
        assert.ok(s.has(byRow.get(8)[0].id), `dead end ${n.id}`);
      }
      assert.ok(nodes.some((n) => n.type === 'rest'));
      assert.ok(nodes.some((n) => n.type === 'merchant'));
      assert.ok(nodes.some((n) => n.type === 'forge'));
    }
  }
});

// ---------------------------------------------------------------------------
// 2. Every card resolves without throwing, spends no negative energy and
//    leaves the hand.
// ---------------------------------------------------------------------------
function freshCombat(run) {
  prepareCombat(run, { id: 'test-node', type: 'normal' });
  const combat = createCombat(run, run.pendingEncounter);
  run.pendingEncounter = null;
  combat.enemies.forEach((e) => { e.hp = 99999; e.maxHp = 99999; e.lane = combat.player.lane; });
  combat.player.hp = 9999; combat.player.maxHp = 9999;
  combat.player.energy = 99;
  return combat;
}

test('cards: every card resolves safely', () => {
  const run = quietRun(77);
  for (const def of CARDS) {
    const combat = freshCombat(run);
    const card = newCard(def.id, { uid: `t-${def.id}` });
    combat.hand = [card];
    const enemy = combat.enemies[0];
    const target = { enemyUid: enemy?.uid, lane: combat.player.lane === 0 ? 1 : 0 };
    let res;
    try { res = playCard(combat, card.uid, target); }
    catch (err) { throw new Error(`${def.id} threw: ${err.message}`); }
    if (def.curse) { assert.equal(res.ok, false, `${def.id} should be unplayable`); continue; }
    assert.ok(res.ok, `${def.id}: ${res.reason}`);
    assert.ok(combat.player.energy >= 0, `${def.id} made energy negative`);
    assert.ok(combat.player.hp <= combat.player.maxHp, `${def.id} overhealed`);
    assert.ok(!combat.hand.some((x) => x.uid === card.uid), `${def.id} stayed in hand`);
  }
});

test('cards: dual-element fusion cards leave two echoes', () => {
  const run = quietRun(78);
  const combat = freshCombat(run);
  const card = newCard('fuse_toxic_inferno', { uid: 'dual' });
  combat.hand = [card];
  const before = combat.chain.length;
  playCard(combat, 'dual', { enemyUid: combat.enemies[0].uid });
  assert.ok(combat.chain.length >= before + 2, 'expected two echoes');
});

// ---------------------------------------------------------------------------
// 3. Every enemy pattern resolves, bosses enter phase two, summons appear.
// ---------------------------------------------------------------------------
test('enemies: every intent pattern resolves for 10 turns', () => {
  const run = quietRun(91);
  for (const def of ENEMIES) {
    const combat = createCombat(run, { kind: def.boss ? 'boss' : 'normal', enemyIds: [def.id] });
    combat.player.hp = 99999; combat.player.maxHp = 99999;
    for (let t = 0; t < 10 && combat.phase === 'player'; t++) {
      if (def.boss && t === 4) combat.enemies.forEach((e) => { if (e.boss) e.hp = Math.floor(e.maxHp * 0.4); });
      endTurn(combat);
    }
    assert.ok(['player', 'victory', 'defeat'].includes(combat.phase));
  }
});

test('statuses: every status applies, decays and does not crash', () => {
  const run = quietRun(92);
  const combat = freshCombat(run);
  for (const key of Object.keys(STATUSES)) {
    addStatus(combat, combat.player, key, 3, { source: 'player' });
    addStatus(combat, combat.enemies[0], key, 3, { source: 'player' });
  }
  for (let t = 0; t < 5 && combat.phase === 'player'; t++) endTurn(combat);
  assert.ok(combat.player.hp <= combat.player.maxHp);
});

// ---------------------------------------------------------------------------
// 4. Every relic's hooks run through combat.
// ---------------------------------------------------------------------------
test('relics: all relics active in one combat do not crash', () => {
  const run = quietRun(93);
  run.relics = RELICS.map((r) => r.id);
  const combat = createCombat(run, { kind: 'normal', enemyIds: ['cinder_hound'] });
  combat.player.hp = 500; combat.player.maxHp = 500;
  for (let t = 0; t < 6 && combat.phase === 'player'; t++) {
    combat.player.energy = 9;
    const card = combat.hand[0];
    if (card) playCard(combat, card.uid, { enemyUid: combat.enemies[0]?.uid, lane: combat.player.lane === 0 ? 1 : 0 });
    endTurn(combat);
  }
  assert.ok(combat.player.hp > 0 || combat.phase !== 'player');
});

// ---------------------------------------------------------------------------
// 5. Fusion and evolution across the whole database.
// ---------------------------------------------------------------------------
test('fusion: 600 pairs produce readable, valid cards', () => {
  const rng = new RNG(4242);
  const ids = CARDS.filter((c) => !c.curse).map((c) => c.id);
  for (let i = 0; i < 600; i++) {
    const a = newCard(ids[rng.int(ids.length)]);
    const b = newCard(ids[rng.int(ids.length)]);
    const p = previewFusion(a, b, rng);
    assert.ok(p.def.name && p.def.name.length > 2);
    assert.ok(p.def.cost >= 0 && p.def.cost <= 4);
    assert.ok(Array.isArray(p.def.effects) && p.def.effects.length > 0);
    assert.ok(!('instance' in p.def), 'preview leaked an instance');
    const fused = fuseCards(a, b, rng);
    assert.ok(!('instance' in (fused.custom ?? {})), 'fused custom leaked an instance');
    const json = JSON.stringify(fused);
    assert.ok(json.length > 20);
  }
});

test('evolution: every card can take every branch without leaking instances', () => {
  for (const def of CARDS) {
    if (def.curse) continue;
    const card = newCard(def.id);
    card.xp = 999;
    assert.ok(canEvolve(card));
    const opts = evolutionOptions(card);
    assert.ok(opts.length >= 2, `${def.id} offers no branches`);
    for (const opt of opts) {
      const copy = JSON.parse(JSON.stringify(card));
      evolveCard(copy, opt);
      assert.ok(copy.stage >= 1);
      const resolved = resolveCard(copy);
      assert.ok(resolved.name);
      assert.ok(!('instance' in (copy.custom ?? {})), `${def.id} custom leaked instance`);
      assert.doesNotThrow(() => JSON.stringify(copy));
    }
  }
});

// ---------------------------------------------------------------------------
// 6. Serialisation: run and combat states survive a JSON round trip.
// ---------------------------------------------------------------------------
test('serialisation: run and combat states are plain JSON', () => {
  const run = quietRun(95);
  prepareCombat(run, { id: 's', type: 'normal' });
  const combat = createCombat(run, run.pendingEncounter);
  run.pendingEncounter = null;
  run.screen = 'combat';
  run.combat = combat;
  const text = JSON.stringify(run);
  assert.ok(text.length > 1000);
  const back = JSON.parse(text);
  assert.equal(back.seed, run.seed);
  assert.equal(back.deck.length, run.deck.length);
  assert.equal(back.combat.player.hp, combat.player.hp);
  assert.equal(back.combat.hand.length, combat.hand.length);
});

// ---------------------------------------------------------------------------
// 7. Echo Chain holds a two-echo pattern and completes the three-echo one.
// ---------------------------------------------------------------------------
test('resonance: a holdable two-echo pattern is held, then completed', () => {
  const run = quietRun(98);
  const combat = freshCombat(run);
  const cards = [
    newCard('pyre_blood_pact', { uid: 'blood1' }),
    newCard('pyre_bloodletting', { uid: 'blood2' }),
    newCard('pyre_blood_boil', { uid: 'blood3' }),
  ];
  combat.hand = cards.slice();
  combat.player.energy = 20;
  playCard(combat, 'blood1', {});
  playCard(combat, 'blood2', {});
  assert.equal(combat.held?.id, 'bloodlust', 'Bloodlust should be held');
  assert.equal(combat.chain.length, 2);
  playCard(combat, 'blood3', {});
  assert.equal(combat.held, null);
  assert.ok(combat.resonanceLog.includes('crimson-ascension'), `got ${combat.resonanceLog.join(',')}`);
});

// ---------------------------------------------------------------------------
// 8. Class abilities and lane movement.
// ---------------------------------------------------------------------------
test('classes: every signature ability can be used', () => {
  for (const cls of CLASSES) {
    const run = createRun({ classId: cls.id, difficulty: 'woven', seedText: '44', tutorial: false });
    const combat = freshCombat(run);
    const firstCard = combat.hand[0];
    if (firstCard) playCard(combat, firstCard.uid, { enemyUid: combat.enemies[0]?.uid, lane: combat.player.lane === 0 ? 1 : 0 });
    combat.player.classResource = cls.ability.max;
    const before = combat.player.classResource;
    const res = useClassAbility(combat);
    assert.ok(res.ok, `${cls.id}: ${res.reason}`);
    assert.ok(combat.player.classResource < before);
    const move = movePlayer(combat, combat.player.lane === 0 ? 1 : combat.player.lane - 1);
    assert.ok(move.ok, `${cls.id}: ${move.reason}`);
  }
});

// ---------------------------------------------------------------------------
// 8. Realm mutations and Act IV rule rotation.
// ---------------------------------------------------------------------------
test('realms: all four acts start combat and rotate their rules', () => {
  for (const realm of REALMS) {
    const run = quietRun(96);
    run.act = realm.act;
    const combat = createCombat(run, { kind: 'normal', enemyIds: [realm.enemies[0]] });
    for (let t = 0; t < 7 && combat.phase === 'player'; t++) endTurn(combat);
    assert.ok(combat.turn >= 2);
    if (realm.act === 4) assert.ok(combat.ruleIndex >= 1, 'Act IV rule did not rotate');
  }
});

// ---------------------------------------------------------------------------
// 9. Echo recipes: every recipe can be built from a chain and triggers.
// ---------------------------------------------------------------------------
test('resonance: every recipe is reachable by its sequence', () => {
  const run = quietRun(97);
  const combat = freshCombat(run);
  for (const recipe of RESONANCES) {
    combat.chain = recipe.seq.slice(0, -1).map((element, i) => ({ element, cardUid: `rc-${i}`, name: element }));
    const preview = chainPreview(combat, recipe.seq[recipe.seq.length - 1]);
    assert.ok(preview.recipe, `${recipe.id} not recognised`);
    assert.equal(preview.recipe.id, recipe.id);
  }
});

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
console.log(`\nEngine tests: ${passed} passed, ${failed} failed`);
if (failures.length) {
  console.log(failures.map((f) => `  FAIL ${f}`).join('\n'));
  process.exitCode = 1;
}

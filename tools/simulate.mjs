// Multi-agent balance simulation over complete runs, using the real engine with
// no browser. Strategies: random, aggressive, defensive, resonance-seeking and
// balanced. Diagnostics only; playtesting is still the final word.
import {
  createRun, availableNodes, enterNode, finishCombat, chooseReward, leaveNode,
  forgeFuse, evolveAt, restAction, chooseEvent, merchantBuy, openMerchant, takeTreasureCard, shrineChoice,
} from '../game/src/engine/run.js';
import {
  createCombat, playCard, endTurn, canPlay, useClassAbility, movePlayer,
  chainPreview, intentPreview,
} from '../game/src/engine/combat.js';
import { CLASSES } from '../game/src/data/classes.js';
import { resolveCard, canEvolve, newCard, evolutionOptions } from '../game/src/engine/cards.js';
import { RNG } from '../game/src/rng.js';

const STRATEGIES = ['random', 'aggressive', 'defensive', 'resonance', 'balanced'];

function incomingDamage(combat) {
  let total = 0;
  for (const e of combat.enemies) {
    if (e.hp <= 0) continue;
    const p = intentPreview(combat, e);
    if (p.kind === 'attack') total += p.damage ?? 0;
  }
  return total;
}

function estimate(def) {
  let v = 0;
  for (const e of def.effects ?? []) {
    if (e.op === 'damage') v += (e.amount ?? 0) * (e.hits ?? 1);
    else if (e.op === 'block') v += (e.amount ?? 0) * 0.7;
    else if (e.op === 'heal') v += (e.amount ?? 0) * 0.8;
    else if (e.op === 'status') v += (e.stacks ?? 1) * (['strength', 'vulnerable', 'fracture'].includes(e.status) ? 2.5 : 1.2);
    else if (e.op === 'draw') v += (e.amount ?? 1) * 2;
    else if (e.op === 'energy') v += (e.amount ?? 1) * 4;
    else if (e.op === 'summon') v += 5;
  }
  return v;
}

function score(card, combat, strategy, rng) {
  const def = resolveCard(card);
  let v = estimate(def);
  const incoming = incomingDamage(combat);
  const el = def.element;
  if (strategy === 'aggressive') {
    v += (def.category === 'attack' ? 6 : 0);
    if (['fire', 'blood', 'storm'].includes(el)) v += 2;
  } else if (strategy === 'defensive') {
    if (incoming >= 8) v += ((def.effects ?? []).filter((e) => e.op === 'block' || e.op === 'heal').length) * 8;
    if (combat.player.hp < combat.player.maxHp * 0.5) v += ((def.effects ?? []).filter((e) => e.op === 'heal').length) * 6;
  } else if (strategy === 'resonance') {
    for (const e of [def.element, def.secondaryElement].filter(Boolean)) {
      const p = chainPreview(combat, e);
      if (p.recipe) v += 12 + p.recipe.seq.length * 3;
    }
  } else if (strategy === 'balanced') {
    v += (def.rarity === 'rare' ? 3 : 0);
    if (incoming >= 10) v += ((def.effects ?? []).filter((e) => e.op === 'block').length) * 3;
  } else {
    v += rng.next() * 8;
  }
  return v;
}

function candidates(combat, strategy, rng) {
  const out = [];
  for (const card of combat.hand) {
    const def = resolveCard(card);
    if (def.curse || (def.keywords ?? []).includes('Unplayable')) continue;
    if (def.target === 'enemy') {
      for (const e of combat.enemies) {
        if (e.hp <= 0) continue;
        if (def.melee && e.lane !== combat.player.lane) continue;
        if (canPlay(combat, card, { enemyUid: e.uid }).ok) out.push({ card, target: { enemyUid: e.uid }, score: score(card, combat, strategy, rng) });
      }
    } else if (def.target === 'lane') {
      for (const lane of [combat.player.lane - 1, combat.player.lane + 1]) {
        if (lane < 0 || lane > 2) continue;
        if (canPlay(combat, card, { lane }).ok) out.push({ card, target: { lane }, score: score(card, combat, strategy, rng) });
      }
    } else if (canPlay(combat, card, {}).ok) {
      out.push({ card, target: {}, score: score(card, combat, strategy, rng) });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

function fight(run, combat, strategy, rng) {
  let turns = 0;
  while (combat.phase === 'player' && turns < 70) {
    turns += 1;
    let plays = 0;
    // Reposition if a melee card has no target in this lane.
    if (!combat.player.freeMoveUsed) {
      const melee = combat.hand.some((c) => { const d = resolveCard(c); return d.target === 'enemy' && d.melee && !d.curse; });
      const here = combat.enemies.some((e) => e.hp > 0 && e.lane === combat.player.lane);
      if (melee && !here) {
        const lane = [combat.player.lane - 1, combat.player.lane + 1].find((l) => l >= 0 && l <= 2 && combat.enemies.some((e) => e.hp > 0 && e.lane === l));
        if (lane !== undefined) movePlayer(combat, lane);
      } else if (strategy === 'aggressive') {
        const lane = [0, 1, 2].filter((l) => Math.abs(l - combat.player.lane) === 1).sort((a, b) => combat.enemies.filter((e) => e.hp > 0 && e.lane === b).length - combat.enemies.filter((e) => e.hp > 0 && e.lane === a).length)[0];
        if (lane !== undefined && combat.enemies.some((e) => e.hp > 0 && e.lane === lane)) movePlayer(combat, lane);
      }
    }
    while (plays < 24 && combat.phase === 'player') {
      const opts = candidates(combat, strategy, rng);
      if (!opts.length) break;
      const choice = opts[0];
      const res = playCard(combat, choice.card.uid, choice.target);
      if (!res.ok) break;
      if (combat.player.energy < 0 || combat.player.hp > combat.player.maxHp || Number.isNaN(combat.player.hp)) {
        throw new Error(`invariant broken after ${resolveCard(choice.card).name}: energy=${combat.player.energy} hp=${combat.player.hp}`);
      }
      plays += 1;
      if (combat.player.abilityUsedTurn !== combat.turn) {
        const cls = CLASSES.find((x) => x.id === combat.player.classId);
        if (cls && combat.player.classResource >= cls.ability.cost) useClassAbility(combat);
      }
    }
    if (combat.phase !== 'player') break;
    endTurn(combat);
  }
  return { ended: combat.phase !== 'player', turns, phase: combat.phase };
}

function pickReward(run, strategy, rng) {
  const r = run.pendingReward;
  if (!r) return;
  let id = null;
  if (r.cardChoices?.length && rng.chance(strategy === 'random' ? 0.7 : 0.9)) {
    id = r.cardChoices.slice().sort((a, b) => (b.includes('rare') ? 1 : 0) - (a.includes('rare') ? 1 : 0))[0];
  }
  chooseReward(run, id);
}

function playOneRun({ classId, difficulty, seed, strategy }) {
  const rng = new RNG(seed * 31 + classId.length);
  const run = createRun({ classId, difficulty, seedText: String(seed), tutorial: false });
  const stats = { combats: 0, turns: 0, wins: 0, losses: 0, deadlocks: 0, events: 0, nodes: 0 };
  let guard = 0;
  while (guard++ < 500) {
    if (run.screen === 'summary') break;
    if (run.pendingEncounter) {
      const combat = createCombat(run, run.pendingEncounter);
      run.pendingEncounter = null;
      run.screen = 'combat';
      const res = fight(run, combat, strategy, rng);
      stats.combats += 1;
      stats.turns += res.turns;
      if (res.phase === 'player') {
        stats.deadlocks += 1;
        combat.player.hp = 0;
      }
      finishCombat(run, combat);
      if (run.screen === 'reward') pickReward(run, strategy, rng);
      continue;
    }
    if (run.screen === 'map') {
      const avail = availableNodes(run);
      if (!avail.length) throw new Error('map has no available node');
      const restWeight = run.hp < run.maxHp * 0.55 ? 4 : 1;
      const weighted = avail.map((n) => ({ n, w: n.type === 'combat' ? 3 : n.type === 'elite' ? (run.hp > run.maxHp * 0.6 ? 2 : 0.3) : n.type === 'rest' ? restWeight : n.type === 'boss' ? 10 : 1.5 }));
      const total = weighted.reduce((s, x) => s + x.w, 0);
      let roll = rng.next() * total;
      let node = weighted[0].n;
      for (const x of weighted) { roll -= x.w; if (roll < 0) { node = x.n; break; } }
      stats.nodes += 1;
      enterNode(run, node.id);
      continue;
    }
    if (run.screen === 'reward') { pickReward(run, strategy, rng); continue; }
    if (run.screen === 'merchant') {
      if (run.gold > 180) {
        const m = run.merchant;
        const card = m.cards.find((x) => !x.sold && x.price <= run.gold);
        if (card) merchantBuy(run, 'card', m.cards.indexOf(card));
        else {
          const relic = m.relics.find((x) => !x.sold && x.price <= run.gold);
          if (relic) merchantBuy(run, 'relic', m.relics.indexOf(relic));
        }
      }
      leaveNode(run); continue;
    }
    if (run.screen === 'rest') {
      const ready = run.deck.find((c) => canEvolve(c));
      if (run.hp < run.maxHp * 0.65) restAction(run, 'heal');
      else if (ready) {
        const opts = evolutionOptions(ready);
        restAction(run, 'evolve', ready.uid, opts[0].id);
      } else restAction(run, 'smith', run.deck[0].uid);
      continue;
    }
    if (run.screen === 'forge') {
      const ready = run.deck.find((c) => canEvolve(c));
      if (ready) {
        const opts = evolutionOptions(ready);
        evolveAt(run, ready.uid, opts[0].id);
        run.forge.used = true;
      } else if (run.deck.length >= 10) {
        const pool = run.deck.filter((c) => !['curse_fractured_memory', 'curse_unwritten_mark', 'curse_hollow_echo', 'curse_binding_chain'].includes(c.defId));
        if (pool.length >= 2) forgeFuse(run, pool[0].uid, pool[1].uid);
      }
      leaveNode(run); continue;
    }
    if (run.screen === 'event') {
      stats.events += 1;
      const e = run.event;
      if (!e.done) {
        const res = chooseEvent(run, Math.floor(rng.next() * 3));
        if (run.screen === 'combat') continue;
      } else {
        leaveNode(run);
      }
      continue;
    }
    if (run.screen === 'treasure') { takeTreasureCard(run); continue; }
    if (run.screen === 'shrine') {
      if (!run.shrine.done) shrineChoice(run, rng.chance(0.5) ? 'blood' : 'cleanse');
      else leaveNode(run);
      continue;
    }
    throw new Error(`unknown screen ${run.screen}`);
  }
  const summary = run.summary;
  return {
    classId, strategy, seed, difficulty,
    victory: !!summary?.victory,
    actReached: summary?.actReached ?? run.act,
    hp: run.hp,
    ...stats,
    guard,
  };
}

// ---------------------------------------------------------------------------
const results = [];
const runsPer = Number(process.argv[2] ?? 2);
for (const cls of CLASSES) {
  for (const strategy of STRATEGIES) {
    for (let seed = 1; seed <= runsPer; seed++) {
      try {
        results.push(playOneRun({ classId: cls.id, difficulty: 'woven', seed: seed * 7 + 3, strategy }));
      } catch (err) {
        results.push({ classId: cls.id, strategy, seed, error: err.message });
      }
    }
  }
}

const errors = results.filter((r) => r.error);
const ok = results.filter((r) => !r.error);
const wins = ok.filter((r) => r.victory);
const byClass = {};
for (const r of ok) {
  const b = byClass[r.classId] ??= { runs: 0, wins: 0, turns: 0, combats: 0, deadlocks: 0, maxAct: 0 };
  b.runs++; if (r.victory) b.wins++; b.turns += r.turns; b.combats += r.combats; b.deadlocks += r.deadlocks; b.maxAct = Math.max(b.maxAct, r.actReached);
}
const byStrategy = {};
for (const r of ok) {
  const b = byStrategy[r.strategy] ??= { runs: 0, wins: 0 };
  b.runs++; if (r.victory) b.wins++;
}
console.log(`Runs: ${results.length}  ok: ${ok.length}  errors: ${errors.length}`);
console.log(`Victories: ${wins.length}/${ok.length} (${ok.length ? Math.round((wins.length / ok.length) * 100) : 0}%)`);
console.log('By class:', JSON.stringify(byClass, null, 2));
console.log('By strategy:', JSON.stringify(byStrategy, null, 2));
if (errors.length) {
  console.log('Errors:');
  for (const e of errors) console.log(`  ${e.classId}/${e.strategy}/${e.seed}: ${e.error}`);
  process.exitCode = 1;
}

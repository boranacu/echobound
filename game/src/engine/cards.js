// Card instances: living cards that carry experience, evolution and mutation
// from one combat to the next. Definitions stay in data/cards.js; this layer
// resolves an instance into the statistics combat actually reads.
import { CARD_BY_ID, cardDef, CARDS } from '../data/cards.js';
import { ELEMENTS, elementOf } from '../data/elements.js';
import { RNG } from '../rng.js';

export const MUTATIONS = [
  { id: 'volatile', name: 'Volatile', desc: '+3 damage, but lose 2 HP when played.', color: '#ff6a3d' },
  { id: 'echoing', name: 'Echoing', desc: 'Adds an extra Echo when played.', color: '#5eead4' },
  { id: 'vampiric', name: 'Vampiric', desc: 'Heal 2 when this card damages an enemy.', color: '#ff4d6d' },
  { id: 'crystalline', name: 'Crystalline', desc: 'Gain 4 Block when played.', color: '#7fd8ff' },
  { id: 'recursive', name: 'Recursive', desc: 'Draw 1 card when this card completes a resonance.', color: '#b18cff' },
  { id: 'unstable', name: 'Unstable', desc: 'Damage varies by 0-4 (seeded, never a crash).', color: '#ffe066' },
  { id: 'corrupted', name: 'Corrupted', desc: '+25% damage, but lose 2 HP each combat.', color: '#ff4d6d' },
  { id: 'ethereal', name: 'Ethereal', desc: 'Costs 1 less, but Exhausts when played.', color: '#b18cff' },
  { id: 'resonant', name: 'Resonant', desc: 'Resonances this card completes are 20% stronger.', color: '#ffd98a' },
  { id: 'ancient', name: 'Ancient', desc: '+1 to all damage, Block and healing.', color: '#e3d4ff' },
];

export const MUTATION_BY_ID = new Map(MUTATIONS.map((m) => [m.id, m]));

let uidFallback = 0;
export function nextUid(prefix = 'c') {
  uidFallback += 1;
  return `${prefix}${uidFallback.toString(36)}`;
}

export function newCard(defId, opts = {}) {
  return {
    uid: opts.uid ?? nextUid(),
    defId,
    custom: opts.custom ?? null,
    xp: opts.xp ?? 0,
    stage: opts.stage ?? 0,
    evoPath: opts.evoPath ?? null,
    ascended: opts.ascended ?? false,
    mutations: opts.mutations ?? [],
    upgraded: opts.upgraded ?? false,
    costMod: opts.costMod ?? 0,
    timesPlayed: opts.timesPlayed ?? 0,
    xpGained: 0,
    frozenThisTurn: false,
    temporary: opts.temporary ?? false,
  };
}

export function cloneCard(card) {
  return JSON.parse(JSON.stringify(card));
}

export function baseDef(card) {
  return card.custom ?? cardDef(card.defId);
}

function evolutionNode(def, evoPath) {
  if (!def.evolve) return null;
  return def.evolve.find((e) => e.id === evoPath) ?? null;
}

export function resolveCard(card) {
  const base = baseDef(card);
  let def = { ...base };
  const evo = evolutionNode(base, card.evoPath);
  if (evo) {
    def = { ...def, ...evo, evolve: base.evolve, baseId: base.id };
    def.effects = evo.effects ?? base.effects;
  }
  if (card.ascended) {
    def = ascendDef(def);
  }
  if (card.upgraded) def = upgradeDef(def);
  const mods = mutationMods(card.mutations);
  if (mods.cost) def.cost = Math.max(0, def.cost + mods.cost);
  if (mods.ancient) def = addToNumbers(def, 1);
  def.mutations = card.mutations;
  def.instance = card;
  return def;
}

export function cardCost(card, extra = 0) {
  const def = resolveCard(card);
  let cost = Math.max(0, (def.cost ?? 0) + (card.costMod ?? 0) + extra);
  if (card.frozenThisTurn) cost += 1;
  return cost;
}

export function cardElements(card) {
  const def = resolveCard(card);
  return def.elements ?? [def.element, ...(def.secondaryElement ? [def.secondaryElement] : [])];
}

export function cardName(card) {
  return resolveCard(card).name;
}

export function mutationMods(mutations = []) {
  const has = (id) => mutations.includes(id);
  return {
    damage: has('volatile') ? 3 : 0,
    block: has('crystalline') ? 4 : 0,
    cost: has('ethereal') ? -1 : 0,
    selfDamage: has('volatile') ? 2 : 0,
    echoExtra: has('echoing') ? 1 : 0,
    lifesteal: has('vampiric') ? 2 : 0,
    drawOnResonance: has('recursive') ? 1 : 0,
    unstable: has('unstable'),
    corrupted: has('corrupted'),
    resonant: has('resonant'),
    ancient: has('ancient'),
  };
}

export function mutationText(card) {
  return card.mutations.map((m) => MUTATION_BY_ID.get(m)?.desc ?? m);
}

function addToNumbers(def, n) {
  const effects = (def.effects ?? []).map((e) => {
    if (['damage', 'block', 'heal'].includes(e.op)) return { ...e, amount: (e.amount ?? 0) + n };
    if (e.op === 'status') return { ...e, stacks: (e.stacks ?? 0) + (n > 0 ? 1 : 0) };
    return e;
  });
  return { ...def, effects };
}

function upgradeDef(def) {
  return addToNumbers({ ...def, name: `${def.name}+` }, 2);
}

function ascendDef(def) {
  const out = addToNumbers(def, 3);
  return { ...out, name: `${out.name} Ascendant`, ascended: true };
}

// ---------------------------------------------------------------------------
// Evolution
// ---------------------------------------------------------------------------

export const XP_THRESHOLDS = [6, 16, 28];

export function xpToNext(card) {
  return XP_THRESHOLDS[Math.min(card.stage, XP_THRESHOLDS.length - 1)];
}

export function canEvolve(card) {
  return card.stage < 2 && card.xp >= xpToNext(card) && !card.temporary;
}

const GENERIC_BRANCHES = {
  fire: [
    { suffix: 'Blazing', note: 'Offence: more damage, adds Burn.', effect: (d) => addBurn(d, 2) },
    { suffix: 'Kindled', note: 'Tempo: costs less, hits all enemies.', effect: (d) => ({ ...d, cost: Math.max(0, d.cost - 1), effects: [...d.effects, { op: 'damage', amount: 3, target: 'allEnemies' }] }) },
  ],
  frost: [
    { suffix: 'Rimed', note: 'Control: adds Frostbite.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'status', status: 'frostbite', stacks: 2, target: 'enemy' }] }) },
    { suffix: 'Aegis', note: 'Defence: more Block, gains Ward.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'block', amount: 5 }, { op: 'status', status: 'ward', stacks: 2, target: 'self' }] }) },
  ],
  storm: [
    { suffix: 'Charged', note: 'Speed: draw a card and apply Shock.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'draw', amount: 1 }, { op: 'status', status: 'shock', stacks: 1, target: 'enemy' }] }) },
    { suffix: 'Tempest', note: 'Power: hits twice, costs 1 more.', effect: (d) => ({ ...d, cost: d.cost + 1, effects: d.effects.map((e) => (e.op === 'damage' ? { ...e, hits: (e.hits ?? 1) + 1 } : e)) }) },
  ],
  nature: [
    { suffix: 'Blooming', note: 'Growth: adds Poison and Regeneration.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'status', status: 'poison', stacks: 2, target: 'enemy' }, { op: 'status', status: 'regen', stacks: 1, target: 'self' }] }) },
    { suffix: 'Thorned', note: 'Retaliation: gains Thorns.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'status', status: 'thorns', stacks: 3, target: 'self' }] }) },
  ],
  blood: [
    { suffix: 'Sanguine', note: 'Risk: more damage, costs HP.', effect: (d) => ({ ...d, effects: [{ op: 'loseHp', amount: 2 }, ...d.effects.map((e) => (e.op === 'damage' ? { ...e, amount: e.amount + 3 } : e))] }) },
    { suffix: 'Crimson', note: 'Sustain: heals when it damages.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'heal', amount: 3 }] }) },
  ],
  void: [
    { suffix: 'Unmade', note: 'Debuff: adds Fracture and Vulnerable.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'status', status: 'fracture', stacks: 1, target: 'enemy' }, { op: 'status', status: 'vulnerable', stacks: 1, target: 'enemy' }] }) },
    { suffix: 'Recursive', note: 'Combo: draws a card, Exhausts.', effect: (d) => ({ ...d, keywords: [...(d.keywords ?? []), 'Exhaust'], effects: [...d.effects, { op: 'draw', amount: 1 }] }) },
  ],
  holy: [
    { suffix: 'Sanctified', note: 'Support: heals and cleanses.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'heal', amount: 4 }, { op: 'cleanse', target: 'self' }] }) },
    { suffix: 'Radiant', note: 'Judgement: more damage against debuffed foes.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'bonusIfStatus', status: 'vulnerable', amount: 4, target: 'enemy' }] }) },
  ],
  arcane: [
    { suffix: 'Inscribed', note: 'Card flow: draws and gains energy.', effect: (d) => ({ ...d, effects: [...d.effects, { op: 'draw', amount: 1 }, { op: 'energy', amount: 1 }] }) },
    { suffix: 'Folded', note: 'Efficiency: costs 1 less.', effect: (d) => ({ ...d, cost: Math.max(0, d.cost - 1) }) },
  ],
};

function addBurn(def, n) {
  return { ...def, effects: [...def.effects, { op: 'status', status: 'burn', stacks: n, target: 'enemy' }] };
}

export function evolutionOptions(card) {
  if (!canEvolve(card)) return [];
  const base = resolveCard(card);
  if (card.stage === 0 && base.evolve && base.evolve.length) {
    return base.evolve.map((e) => ({
      id: e.id,
      name: e.name,
      text: e.text,
      note: e.note ?? '',
      cost: e.cost ?? base.cost,
      element: e.element ?? base.element,
      effects: e.effects ?? base.effects,
    }));
  }
  if (card.stage === 0) {
    const branches = GENERIC_BRANCHES[base.element] ?? GENERIC_BRANCHES.arcane;
    return branches.map((b, i) => {
      const next = b.effect(base);
      return {
        id: `gen-${base.element}-${i}`,
        name: `${base.name} ${b.suffix}`,
        text: describeEffects(next.effects ?? [], next),
        note: b.note,
        cost: next.cost,
        element: next.element,
        effects: next.effects,
        generic: true,
      };
    });
  }
  // Stage 2: two ascension paths with a real trade-off.
  return [
    {
      id: 'ascend-power',
      name: `${base.name} Ascendant`,
      text: describeEffects(addToNumbers(base, 3).effects, base),
      note: 'Ascension: bigger numbers, same cost.',
      cost: base.cost,
      element: base.element,
      effects: addToNumbers(base, 3).effects,
      ascend: true,
    },
    {
      id: 'ascend-efficiency',
      name: `${base.name} Perfected`,
      text: describeEffects(base.effects, base) + ' Costs 1 less.',
      note: 'Ascension: cheaper, but no extra power.',
      cost: Math.max(0, base.cost - 1),
      element: base.element,
      effects: base.effects,
      ascend: true,
      efficiency: true,
    },
  ];
}

export function evolveCard(card, option) {
  if (option.ascend) {
    card.ascended = true;
    if (option.efficiency) card.costMod -= 1;
    card.stage = 2;
  } else {
    card.evoPath = option.id;
    card.stage = 1;
    if (option.generic) {
      const base = baseDef(card);
      card.custom = {
        ...base,
        id: `${card.defId}-${option.id}`,
        name: option.name,
        cost: option.cost,
        effects: option.effects,
        evolvedFrom: card.defId,
      };
    }
  }
  card.xp = 0;
  return card;
}

// ---------------------------------------------------------------------------
// Fusion
// ---------------------------------------------------------------------------

export const FUSION_RECIPES = new Map([
  ['pyre_ember_strike|wil_venom_spore', 'fuse_toxic_inferno'],
  ['fro_frost_shard|pyre_ember_strike', 'fuse_thermal_blade'],
  ['fro_frost_shard|voi_void_bolt', 'fuse_timeglass_lance'],
  ['pyre_ember_strike|wil_thorn_lash', 'fuse_wildfire_lash'],
  ['fro_glacier_guard|neu_sacred_light', 'fuse_cathedral_ward'],
  ['neu_static_charge|voi_astral_pulse', 'fuse_arcane_battery'],
  ['pyre_blood_pact|wil_sprout', 'fuse_bloodroot_familiar'],
  ['neu_solar_flare|voi_entropy', 'fuse_collapsing_sun'],
  ['fro_judgment|voi_null_lance', 'fuse_verdict_silence'],
  ['pyre_scorch|wil_gale_bolt', 'fuse_storm_cinders'],
]);

const FUSION_NOUNS = {
  fire: ['Pyre', 'Ember', 'Flame'], frost: ['Rime', 'Glacier', 'Frost'], storm: ['Gale', 'Arc', 'Tempest'],
  nature: ['Bloom', 'Root', 'Thorn'], blood: ['Wound', 'Vein', 'Chalice'], void: ['Rift', 'Null', 'Absence'],
  holy: ['Halo', 'Vow', 'Dawn'], arcane: ['Sigil', 'Prism', 'Glyph'],
};
const FUSION_ADJECTIVES = {
  fire: 'Blazing', frost: 'Frozen', storm: 'Charged', nature: 'Verdant', blood: 'Crimson', void: 'Unmade', holy: 'Hallowed', arcane: 'Inscribed',
};

export function fusionKey(a, b) {
  return [baseDef(a).id, baseDef(b).id].sort().join('|');
}

export function previewFusion(a, b, rng = new RNG(1)) {
  const key = fusionKey(a, b);
  const recipe = FUSION_RECIPES.get(key);
  if (recipe) {
    const def = cardDef(recipe);
    return { def, recipe: true };
  }
  const da = resolveCard(a);
  const db = resolveCard(b);
  const elA = da.element;
  const elB = db.element;
  const noun = (FUSION_NOUNS[elA] ?? FUSION_NOUNS.arcane)[0];
  const name = `${FUSION_ADJECTIVES[elB] ?? 'Strange'} ${noun}`;
  const effects = [];
  const sources = [...(da.effects ?? []), ...(db.effects ?? [])];
  for (const e of sources) {
    if (['damage', 'block', 'heal'].includes(e.op)) {
      effects.push({ ...e, amount: Math.max(1, Math.round((e.amount ?? 0) * 0.8)) });
    } else if (e.op === 'status') {
      effects.push({ ...e, stacks: Math.max(1, Math.round((e.stacks ?? 1) * 0.8)) });
    } else if (e.op === 'draw' || e.op === 'energy') {
      effects.push({ ...e, amount: Math.max(1, e.amount ?? 1) });
    }
  }
  const dedup = [];
  for (const e of effects) {
    const key2 = `${e.op}:${e.status ?? ''}`;
    if (dedup.some((x) => `${x.op}:${x.status ?? ''}` === key2)) continue;
    dedup.push(e);
    if (dedup.length >= 4) break;
  }
  if (!dedup.length) dedup.push({ op: 'damage', amount: 6, target: 'enemy' });
  const statusOfB = (db.effects ?? []).find((e) => e.op === 'status');
  if (statusOfB && !dedup.some((e) => e.status === statusOfB.status)) dedup.push({ ...statusOfB, stacks: 1 });
  const cost = Math.min(3, Math.max(0, Math.round(((da.cost ?? 1) + (db.cost ?? 1)) / 2)));
  const def = {
    id: `fuse-gen-${elA}-${elB}-${rng.int(9999)}`,
    name,
    element: elA,
    secondaryElement: elB !== elA ? elB : undefined,
    category: da.category === 'attack' || db.category === 'attack' ? 'attack' : da.category,
    rarity: 'rare',
    cost: cost === 0 && dedup.some((e) => e.op === 'damage') ? 1 : cost,
    target: dedup.some((e) => e.target === 'allEnemies') ? 'all' : dedup.some((e) => e.target === 'enemy') ? 'enemy' : 'self',
    text: describeEffects(dedup, { cost }),
    flavor: 'Two memories, forced to share a name.',
    effects: dedup,
    fused: true,
    class: 'neutral',
    keywords: [],
  };
  return { def, recipe: false };
}

export function fuseCards(a, b, rng) {
  const preview = previewFusion(a, b, rng);
  const def = preview.def;
  const mutations = [...new Set([...a.mutations, ...b.mutations])].slice(0, 2);
  if (!mutations.length && rng.chance(0.55)) {
    mutations.push(MUTATIONS[rng.int(MUTATIONS.length)].id);
  }
  const card = newCard(def.id, {
    custom: def,
    stage: Math.min(2, Math.max(a.stage, b.stage)),
    xp: 0,
    mutations,
    uid: nextUid('f'),
  });
  // Inheritance rule: the stronger history survives once, never twice.
  card.upgraded = !!(a.upgraded || b.upgraded);
  return card;
}

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

const OP_TEXT = {
  damage: (e) => `Deal ${e.amount} damage${e.hits > 1 ? ` ${e.hits} times` : ''}${e.target === 'allEnemies' ? ' to ALL enemies' : e.target === 'randomEnemy' ? ' to a random enemy' : ''}.`,
  block: (e) => `Gain ${e.amount} Block.`,
  status: (e) => `Apply ${e.stacks} ${e.status}${e.target === 'allEnemies' ? ' to ALL enemies' : e.target === 'self' ? ' to yourself' : ''}.`,
  draw: (e) => `Draw ${e.amount} card${e.amount === 1 ? '' : 's'}.`,
  energy: (e) => `Gain ${e.amount} Energy.`,
  heal: (e) => `Heal ${e.amount} HP.`,
  loseHp: (e) => `Lose ${e.amount} HP.`,
  summon: (e) => `Summon a ${e.summon} (${e.hp} HP, ${e.atk} Attack).`,
  move: () => 'Move to an adjacent lane.',
  cleanse: () => 'Remove all debuffs from yourself.',
  discard: (e) => `Discard ${e.amount} card${e.amount === 1 ? '' : 's'}.`,
  addCard: (e) => `Add ${e.cardId?.replace(/_/g, ' ') ?? 'a card'} to your ${e.to ?? 'hand'}.`,
};

export function describeEffects(effects, def = {}) {
  const parts = [];
  for (const e of effects ?? []) {
    const fn = OP_TEXT[e.op];
    if (fn) parts.push(fn(e));
    else if (e.op === 'bonusIfStatus') parts.push(`Deal ${e.amount} more if the target has ${e.status}.`);
    else if (e.op === 'power') parts.push('Gain a persistent power.');
    else if (e.op === 'stripBlock') parts.push(`Remove up to ${e.amount} Block.`);
    else if (e.op === 'consumeStatus') parts.push(`Remove ${e.status} from the target.`);
    else if (e.op === 'consumeStatusDamage') parts.push(`Deal damage equal to the target's ${e.status}, then remove it.`);
    else if (e.op === 'copyLastCard') parts.push('Copy the last card you played.');
    else if (e.op === 'duplicateHandCard') parts.push('Duplicate a card in your hand.');
    else if (e.op === 'foldHand') parts.push('Discard your hand, then draw that many plus 1.');
    else if (e.op === 'setFlag') parts.push(e.flag === 'extraEcho' ? 'The next card adds an extra Echo.' : 'Your next resonance is amplified.');
    else if (e.op === 'healIfKill') parts.push(`Heal ${e.amount} more if this kills.`);
    else if (e.op === 'bonusIfBothStatus') parts.push(`Deal ${e.amount} more if the target has both ${e.a} and ${e.b}.`);
  }
  return parts.filter(Boolean).join(' ');
}

export function elementLabel(card) {
  const els = cardElements(card);
  return els.map((e) => elementOf(e).name).join(' / ');
}

export function rarityRank(r) {
  return { common: 0, uncommon: 1, rare: 2, legendary: 3 }[r] ?? 0;
}

export function allCardIds() {
  return CARDS.map((c) => c.id);
}

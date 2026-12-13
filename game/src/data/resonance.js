// Data-driven Echo Chain recipes. Order matters: the sequence is read as a suffix
// of the chain in the order the cards were played. Longer recipes win.
export const RESONANCES = [
  // ---- two echoes ----------------------------------------------------------
  { id: 'thermal-shock', name: 'Thermal Shock', seq: ['fire', 'frost'], desc: 'Crack the air: damage and Fracture.', effects: [{ op: 'damage', amount: 8, target: 'enemy' }, { op: 'status', status: 'fracture', stacks: 2, target: 'enemy' }] },
  { id: 'flash-steam', name: 'Flash Steam', seq: ['frost', 'fire'], desc: 'A scalding burst across the field.', effects: [{ op: 'damage', amount: 6, target: 'allEnemies' }, { op: 'status', status: 'weak', stacks: 1, target: 'allEnemies' }] },
  { id: 'kindle', name: 'Kindle', seq: ['fire', 'fire'], desc: 'The flame remembers itself.', effects: [{ op: 'status', status: 'burn', stacks: 4, target: 'enemy' }] },
  { id: 'deep-chill', name: 'Deep Chill', seq: ['frost', 'frost'], desc: 'Cold layered on cold.', effects: [{ op: 'block', amount: 6 }, { op: 'status', status: 'frostbite', stacks: 2, target: 'enemy' }] },
  { id: 'chain-arc', name: 'Chain Arc', seq: ['storm', 'storm'], desc: 'Lightning finds its own tail.', effects: [{ op: 'damage', amount: 5, target: 'enemy', hits: 2 }] },
  { id: 'wild-growth', name: 'Wild Growth', seq: ['nature', 'nature'], desc: 'Roots answer roots.', effects: [{ op: 'status', status: 'regen', stacks: 3, target: 'self' }, { op: 'block', amount: 4 }] },
  { id: 'bloodlust', name: 'Bloodlust', seq: ['blood', 'blood'], desc: 'Pay in blood for strength.', effects: [{ op: 'loseHp', amount: 3 }, { op: 'status', status: 'strength', stacks: 2, target: 'self' }] },
  { id: 'rift', name: 'Rift', seq: ['void', 'void'], desc: 'Reality frays at the edges.', effects: [{ op: 'status', status: 'fracture', stacks: 2, target: 'allEnemies' }] },
  { id: 'sanctum', name: 'Sanctum', seq: ['holy', 'holy'], desc: 'A moment of unbroken light.', effects: [{ op: 'block', amount: 8 }, { op: 'heal', amount: 4 }] },
  { id: 'double-sigil', name: 'Double Sigil', seq: ['arcane', 'arcane'], desc: 'The sigil writes itself twice.', effects: [{ op: 'draw', amount: 2 }, { op: 'energy', amount: 1 }] },
  { id: 'sanguine-flame', name: 'Sanguine Flame', seq: ['fire', 'blood'], desc: 'Fire drunk on its own smoke.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 2, target: 'enemy' }, { op: 'heal', amount: 2 }] },
  { id: 'boiling-blood', name: 'Boiling Blood', seq: ['blood', 'fire'], desc: 'The wound becomes a furnace.', effects: [{ op: 'loseHp', amount: 2 }, { op: 'damage', amount: 11, target: 'enemy' }] },
  { id: 'frozen-thunder', name: 'Frozen Thunder', seq: ['frost', 'storm'], desc: 'A thunderclap sealed in ice.', effects: [{ op: 'damage', amount: 6, target: 'allEnemies' }, { op: 'status', status: 'freeze', stacks: 1, target: 'randomEnemy' }] },
  { id: 'static-ice', name: 'Static Ice', seq: ['storm', 'frost'], desc: 'Charge held in a crystal lattice.', effects: [{ op: 'block', amount: 8 }, { op: 'status', status: 'shock', stacks: 2, target: 'enemy' }] },
  { id: 'life-sacrifice', name: 'Life Sacrifice', seq: ['nature', 'blood'], desc: 'Give life; take life back stronger.', effects: [{ op: 'loseHp', amount: 4 }, { op: 'heal', amount: 8 }, { op: 'status', status: 'strength', stacks: 2, target: 'self' }] },
  { id: 'crimson-bloom', name: 'Crimson Bloom', seq: ['blood', 'nature'], desc: 'A flower fed on a heartbeat.', effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'status', status: 'poison', stacks: 3, target: 'enemy' }] },
  { id: 'time-collapse', name: 'Time Collapse', seq: ['void', 'frost'], desc: 'The moment freezes and forgets.', effects: [{ op: 'status', status: 'weak', stacks: 2, target: 'allEnemies' }, { op: 'status', status: 'frostbite', stacks: 2, target: 'allEnemies' }] },
  { id: 'hollow-ice', name: 'Hollow Ice', seq: ['frost', 'void'], desc: 'A shield with nothing behind it.', effects: [{ op: 'block', amount: 10 }, { op: 'draw', amount: 1 }] },
  { id: 'reality-paradox', name: 'Reality Paradox', seq: ['holy', 'void'], desc: 'Two truths, both impossible.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'cleanse', target: 'self' }] },
  { id: 'false-light', name: 'False Light', seq: ['void', 'holy'], desc: 'A halo made of absence.', effects: [{ op: 'damage', amount: 8, target: 'enemy' }, { op: 'status', status: 'corruption', stacks: 1, target: 'self' }] },
  { id: 'blooming-light', name: 'Blooming Light', seq: ['holy', 'nature'], desc: 'Warmth that grows.', effects: [{ op: 'heal', amount: 5 }, { op: 'status', status: 'regen', stacks: 3, target: 'self' }] },
  { id: 'overcharge', name: 'Overcharge', seq: ['arcane', 'storm'], desc: 'The current becomes a thought.', effects: [{ op: 'energy', amount: 2 }, { op: 'damage', amount: 4, target: 'enemy' }] },
  { id: 'quickening', name: 'Quickening', seq: ['storm', 'arcane'], desc: 'A spell that arrives before it is cast.', effects: [{ op: 'draw', amount: 2 }, { op: 'damage', amount: 3, target: 'enemy' }] },
  { id: 'stormbloom', name: 'Stormbloom', seq: ['nature', 'storm'], desc: 'Pollen carried on a gale.', effects: [{ op: 'status', status: 'poison', stacks: 3, target: 'allEnemies' }, { op: 'damage', amount: 4, target: 'allEnemies' }] },
  { id: 'verdant-bolt', name: 'Verdant Bolt', seq: ['storm', 'nature'], desc: 'Lightning that takes root.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'status', status: 'regen', stacks: 2, target: 'self' }] },

  // ---- three echoes --------------------------------------------------------
  { id: 'chaos-resonance', name: 'Chaos Resonance', seq: ['fire', 'void', 'storm'], desc: 'Three laws break at once.', effects: [{ op: 'damage', amount: 10, target: 'allEnemies' }, { op: 'status', status: 'fracture', stacks: 2, target: 'allEnemies' }, { op: 'damage', amount: 4, target: 'randomEnemy', hits: 2 }] },
  { id: 'supernova', name: 'Supernova', seq: ['fire', 'fire', 'fire'], desc: 'A star born and spent in one breath.', effects: [{ op: 'damage', amount: 18, target: 'allEnemies' }, { op: 'status', status: 'burn', stacks: 3, target: 'allEnemies' }] },
  { id: 'glacial-storm', name: 'Glacial Storm', seq: ['storm', 'frost', 'storm'], desc: 'Cold lightning falls like hail.', effects: [{ op: 'damage', amount: 8, target: 'allEnemies' }, { op: 'status', status: 'freeze', stacks: 1, target: 'allEnemies' }] },
  { id: 'paradox-winter', name: 'Paradox Winter', seq: ['frost', 'void', 'frost'], desc: 'An ice that remembers summer.', effects: [{ op: 'block', amount: 14 }, { op: 'status', status: 'vulnerable', stacks: 2, target: 'allEnemies' }] },
  { id: 'paradox-triune', name: 'Triune Paradox', seq: ['holy', 'void', 'holy'], desc: 'The circle closes on itself.', effects: [{ op: 'damage', amount: 9, target: 'allEnemies' }, { op: 'cleanse', target: 'self' }, { op: 'block', amount: 9 }] },
  { id: 'plasma-overload', name: 'Plasma Overload', seq: ['storm', 'storm', 'fire'], desc: 'A current with nowhere left to go.', effects: [{ op: 'damage', amount: 15, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 4, target: 'allEnemies' }] },
  { id: 'crimson-ascension', name: 'Crimson Ascension', seq: ['blood', 'blood', 'blood'], desc: 'The body becomes a throne.', effects: [{ op: 'loseHp', amount: 5 }, { op: 'status', status: 'strength', stacks: 3, target: 'self' }, { op: 'heal', amount: 8 }] },
  { id: 'eternal-sanctuary', name: 'Eternal Sanctuary', seq: ['nature', 'holy', 'frost'], desc: 'A garden no winter can enter.', effects: [{ op: 'block', amount: 12 }, { op: 'heal', amount: 6 }, { op: 'status', status: 'regen', stacks: 2, target: 'self' }] },
  { id: 'reality-overclock', name: 'Reality Overclock', seq: ['arcane', 'storm', 'void'], desc: 'Run the world faster than it can object.', effects: [{ op: 'energy', amount: 2 }, { op: 'draw', amount: 3 }, { op: 'damage', amount: 5, target: 'allEnemies' }] },
  { id: 'recursive-singularity', name: 'Recursive Singularity', seq: ['void', 'arcane', 'void'], desc: 'The hole looks into itself.', effects: [{ op: 'damage', amount: 9, target: 'enemy', hits: 2 }, { op: 'status', status: 'fracture', stacks: 1, target: 'allEnemies' }] },
  { id: 'pyre-of-flesh', name: 'Pyre of Flesh', seq: ['fire', 'blood', 'fire'], desc: 'Feed the flame with the hand that lit it.', effects: [{ op: 'damage', amount: 12, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 4, target: 'enemy' }, { op: 'heal', amount: 4 }] },
  { id: 'thorned-garden', name: 'Thorned Garden', seq: ['nature', 'nature', 'blood'], desc: 'Beauty with teeth.', effects: [{ op: 'status', status: 'thorns', stacks: 4, target: 'self' }, { op: 'status', status: 'poison', stacks: 5, target: 'allEnemies' }] },
  { id: 'cathedral-of-ice', name: 'Cathedral of Ice', seq: ['frost', 'frost', 'holy'], desc: 'A prayer answered in crystal.', effects: [{ op: 'block', amount: 16 }, { op: 'status', status: 'ward', stacks: 4, target: 'self' }] },
  { id: 'thunderfire', name: 'Thunderfire', seq: ['storm', 'fire', 'storm'], desc: 'The sky catches alight.', effects: [{ op: 'damage', amount: 8, target: 'enemy', hits: 3 }] },
  { id: 'unwritten-loop', name: 'Unwritten Loop', seq: ['arcane', 'arcane', 'void'], desc: 'A page that refuses its ending.', effects: [{ op: 'draw', amount: 3 }, { op: 'energy', amount: 1 }, { op: 'damage', amount: 6, target: 'randomEnemy' }] },
  { id: 'sacred-current', name: 'Sacred Current', seq: ['holy', 'storm', 'nature'], desc: 'Lightning blessed and rooted.', effects: [{ op: 'heal', amount: 7 }, { op: 'damage', amount: 7, target: 'allEnemies' }, { op: 'status', status: 'regen', stacks: 2, target: 'self' }] },

  // ---- four echoes (rare, the chain almost sings) ---------------------------
  { id: 'eternal-pyre', name: 'Eternal Pyre', seq: ['fire', 'fire', 'fire', 'fire'], desc: 'A fire that has outlived its fuel.', effects: [{ op: 'damage', amount: 24, target: 'allEnemies' }, { op: 'status', status: 'burn', stacks: 6, target: 'allEnemies' }] },
  { id: 'singularity-engine', name: 'Singularity Engine', seq: ['void', 'arcane', 'storm', 'void'], desc: 'A machine made of missing time.', effects: [{ op: 'damage', amount: 20, target: 'allEnemies' }, { op: 'energy', amount: 2 }, { op: 'draw', amount: 2 }] },
  { id: 'worldheart-bloom', name: 'Worldheart Bloom', seq: ['nature', 'holy', 'frost', 'nature'], desc: 'The old heart remembers a garden.', effects: [{ op: 'heal', amount: 12 }, { op: 'block', amount: 10 }, { op: 'status', status: 'regen', stacks: 3, target: 'self' }] },
  { id: 'throne-of-crimson', name: 'Throne of Crimson', seq: ['blood', 'blood', 'blood', 'blood'], desc: 'Every drop becomes a crown.', effects: [{ op: 'loseHp', amount: 8 }, { op: 'status', status: 'strength', stacks: 5, target: 'self' }, { op: 'heal', amount: 12 }] },
  { id: 'prismatic-ruin', name: 'Prismatic Ruin', seq: ['frost', 'storm', 'fire', 'void'], desc: 'Every law at once, and none.', effects: [{ op: 'damage', amount: 15, target: 'allEnemies' }, { op: 'status', status: 'fracture', stacks: 2, target: 'allEnemies' }, { op: 'status', status: 'burn', stacks: 2, target: 'allEnemies' }] },
];

export const RESONANCE_BY_ID = new Map(RESONANCES.map((r) => [r.id, r]));

// Index sequences by their joined key for deterministic suffix matching.
export const RESONANCE_INDEX = (() => {
  const map = new Map();
  for (const r of RESONANCES) map.set(r.seq.join('>'), r);
  return map;
})();

// Two-echo recipes that are the prefix of a longer one: the chain can hold them
// for one card so the player may complete the greater pattern instead.
export const HOLDABLE = new Map();
for (const r of RESONANCES) {
  if (r.seq.length !== 2) continue;
  if (RESONANCES.some((o) => o.seq.length >= 3 && o.seq[0] === r.seq[0] && o.seq[1] === r.seq[1])) HOLDABLE.set(r.seq.join('>'), r);
}

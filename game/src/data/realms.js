// The four Shattered Realms. Each act changes both what you see and one rule
// you play by; Act IV rotates its rule every three turns.
export const REALMS = [
  {
    act: 1,
    id: 'ashen',
    name: 'The Ashen Kingdom',
    subtitle: 'Act I - Where the Fire Learned to Rule',
    lore: 'A kingdom that burned so completely the fire became its government. The roads are warm. The statues are warmer.',
    palette: { bg: '#120806', deep: '#1f0c08', accent: '#ff6a3d', accent2: '#ffd98a', fog: '#521c0e', text: '#ffe9d6' },
    mutation: { id: 'spreadingEmbers', name: 'Spreading Embers', desc: 'When a burning enemy dies, its Burn spreads to another enemy.' },
    hazard: { id: 'emberVent', name: 'Ember Vent', desc: 'End your turn here: take 4 damage.' },
    boss: 'cinder_king',
    enemies: ['ash_knight', 'cinder_hound', 'molten_revenant', 'ember_cultist'],
    elites: ['furnace_colossus'],
    ambient: 'ember',
  },
  {
    act: 2,
    id: 'frozen',
    name: 'The Frozen Abyss',
    subtitle: 'Act II - Where Winter Kept Everything',
    lore: 'A glacier swallowed a civilisation and politely kept it. Nothing here has decayed. Nothing here has moved either.',
    palette: { bg: '#06101a', deep: '#0a1a26', accent: '#7fd8ff', accent2: '#ffd98a', fog: '#12384a', text: '#e6f8ff' },
    mutation: { id: 'frozenPages', name: 'Frozen Pages', desc: 'At the start of each player turn, one card in your hand becomes Frozen: it costs 1 more this turn.' },
    hazard: { id: 'rimeField', name: 'Rime Field', desc: 'End your turn here: gain 1 Frostbite.' },
    boss: 'hollow_guardian',
    enemies: ['ice_wraith', 'frozen_sentinel', 'hollow_acolyte', 'glacier_beast'],
    elites: ['rime_revenant'],
    ambient: 'snow',
  },
  {
    act: 3,
    id: 'hollow',
    name: 'The Hollow Forest',
    subtitle: 'Act III - Where Memory Grows Teeth',
    lore: 'The forest does not want your body. It wants the thing you call yourself, and it is patient enough to wait for it.',
    palette: { bg: '#07110a', deep: '#0d1c10', accent: '#6ee7a0', accent2: '#ffe066', fog: '#164022', text: '#e8fff0' },
    mutation: { id: 'livingRoots', name: 'Living Roots', desc: 'The first time you heal each turn, gain 1 Energy.' },
    hazard: { id: 'sporeTide', name: 'Spore Tide', desc: 'End your turn here: gain 2 Poison.' },
    boss: 'rootmother',
    enemies: ['root_stalker', 'spore_mother', 'thorned_beast', 'memory_moth'],
    elites: ['ancient_treant'],
    ambient: 'spore',
  },
  {
    act: 4,
    id: 'fractured',
    name: 'The Fractured Cosmos',
    subtitle: 'Act IV - Where the Page Runs Out',
    lore: 'Stars are falling upward. A staircase exists in two places and neither of them is here. Something is editing.',
    palette: { bg: '#070512', deep: '#0d0920', accent: '#b18cff', accent2: '#5eead4', fog: '#2a1a4a', text: '#f2eaff' },
    mutation: { id: 'unstableLaw', name: 'Unstable Law', desc: 'Every 3 turns a new reality rule takes hold. The next rule is always shown.' },
    hazard: { id: 'gravityScar', name: 'Gravity Scar', desc: 'End your turn here: gain 1 Fracture and 1 Weak.' },
    boss: 'unwritten_god',
    enemies: ['fractured_echo', 'star_leech', 'void_seraph', 'collapsing_witness'],
    elites: ['gravity_tyrant'],
    ambient: 'shard',
  },
];

export const REALM_BY_ACT = new Map(REALMS.map((r) => [r.act, r]));

// Act IV's rotating laws.
export const COSMIC_RULES = [
  { id: 'starlight', name: 'Starlight Surge', desc: 'Draw 1 additional card at the start of your turn.' },
  { id: 'entropy-tax', name: 'Entropy Tax', desc: 'Cards cost 1 more, but you gain 1 Energy at the start of your turn.' },
  { id: 'prismatic', name: 'Prismatic Shift', desc: 'All resonance damage and Block are increased by 50%.' },
  { id: 'fractured-lanes', name: 'Fractured Lanes', desc: 'Enemies may shift lanes at the start of their turn.' },
  { id: 'amplified', name: 'Amplified Echoes', desc: 'Resonances are 50% stronger, but Echo Chain capacity is 2 lower.' },
  { id: 'gravity', name: 'Gravity Well', desc: 'You gain 3 additional Block, but all damage you deal is reduced by 2.' },
  { id: 'unwritten', name: 'The Unwritten Rule', desc: 'All statuses you apply gain 1 additional stack.' },
];

export const REALM_NODE_WEIGHTS = {
  1: { combat: 43, elite: 10, event: 13, merchant: 8, rest: 8, forge: 7, treasure: 6, shrine: 5 },
  2: { combat: 41, elite: 12, event: 13, merchant: 8, rest: 8, forge: 7, treasure: 6, shrine: 5 },
  3: { combat: 39, elite: 14, event: 14, merchant: 8, rest: 8, forge: 6, treasure: 6, shrine: 5 },
  4: { combat: 37, elite: 16, event: 13, merchant: 8, rest: 8, forge: 7, treasure: 6, shrine: 5 },
};

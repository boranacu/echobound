// The eight elemental schools. Colour is never the only signal: every element
// also has a glyph and a short name shown wherever it matters.
export const ELEMENTS = {
  fire:    { name: 'Fire',    short: 'FIR', color: '#ff6a3d', dim: '#7a2a16', glow: '#ffb066', glyph: 'M12 2c2 4-2 6 0 9 1.5-1 2-3 2-5 3 3 5 6 5 10a7 7 0 1 1-14 0c0-4 3-7 4-10 0 2 .5 4 2 5 2-3-2-5 1-9z', motif: 'ember' },
  frost:   { name: 'Frost',   short: 'FRS', color: '#7fd8ff', dim: '#1c4a63', glow: '#c9f2ff', glyph: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M12 2l-2.5 3M12 2l2.5 3M12 22l-2.5-3M12 22l2.5-3', motif: 'crystal' },
  storm:   { name: 'Storm',   short: 'STM', color: '#ffe066', dim: '#6b5a12', glow: '#fff6b0', glyph: 'M13 2L4 14h6l-1 8 9-12h-6l1-8z', motif: 'arc' },
  nature:  { name: 'Nature',  short: 'NAT', color: '#6ee7a0', dim: '#1d5236', glow: '#c5ffd9', glyph: 'M12 22V9M12 9C7 9 4 6 4 2c4 0 8 3 8 7zM12 13c5 0 8-3 8-7-4 0-8 3-8 7z', motif: 'bloom' },
  blood:   { name: 'Blood',   short: 'BLD', color: '#ff4d6d', dim: '#641a2a', glow: '#ffb3c1', glyph: 'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13z', motif: 'drop' },
  void:    { name: 'Void',    short: 'VOI', color: '#b18cff', dim: '#3a2464', glow: '#e3d4ff', glyph: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9zM12 8a4 4 0 1 0 4 4 3 3 0 0 1-4-4z', motif: 'rift' },
  holy:    { name: 'Holy',    short: 'HOL', color: '#ffd98a', dim: '#6b5320', glow: '#fff3cf', glyph: 'M12 2l2.4 6.1L21 10l-5 4 1.4 7-5.4-3.7L6.6 21 8 14l-5-4 6.6-1.9z', motif: 'halo' },
  arcane:  { name: 'Arcane',  short: 'ARC', color: '#5eead4', dim: '#155e56', glow: '#c4fff6', glyph: 'M12 2l7 5v10l-7 5-7-5V7zM12 7l-3 5 3 5 3-5z', motif: 'sigil' },
};

export const ELEMENT_KEYS = Object.keys(ELEMENTS);

export function elementOf(key) { return ELEMENTS[key] ?? ELEMENTS.arcane; }

export function elementChip(key) {
  const e = elementOf(key);
  return `<span class="el-chip" style="--el:${e.color};--el-dim:${e.dim}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.glyph}"/></svg>${e.short}</span>`;
}

export const STATUSES = {
  burn:       { name: 'Burn',       icon: 'flame',   kind: 'debuff', decay: 'turnEnd', max: 99, desc: 'At the end of its turn, takes damage equal to Burn, then Burn falls by 1.' },
  poison:     { name: 'Poison',     icon: 'venom',   kind: 'debuff', decay: 'turnStart', max: 99, desc: 'At the start of its turn, takes damage equal to Poison, then Poison falls by 1.' },
  frostbite:  { name: 'Frostbite',  icon: 'snow',    kind: 'debuff', decay: 'turnEnd', max: 5, desc: 'Deals 20% less attack damage per stack. Falls by 1 each turn.' },
  freeze:     { name: 'Freeze',     icon: 'ice',     kind: 'control', decay: 'onAction', max: 2, desc: 'Skips its next action. One stack is spent per skipped action.' },
  fracture:   { name: 'Fracture',   icon: 'crack',   kind: 'debuff', decay: 'turnEnd', max: 9, desc: 'Takes 15% more damage per stack. Falls by 1 each turn.' },
  weak:       { name: 'Weak',       icon: 'down',    kind: 'debuff', decay: 'turnEnd', max: 9, desc: 'Deals 25% less attack damage. Lasts the listed turns.' },
  vulnerable: { name: 'Vulnerable', icon: 'target',  kind: 'debuff', decay: 'turnEnd', max: 9, desc: 'Takes 50% more attack damage. Lasts the listed turns.' },
  strength:   { name: 'Strength',   icon: 'up',      kind: 'buff',   decay: 'never',   max: 99, desc: 'Adds this much damage to every attack.' },
  ward:       { name: 'Ward',       icon: 'shield',  kind: 'buff',   decay: 'never',   max: 999, desc: 'Absorbs damage. Unlike Block it does not expire at the start of your turn.' },
  regen:      { name: 'Regeneration', icon: 'leaf',  kind: 'buff',   decay: 'turnEnd', max: 9, desc: 'Heals this much at the end of its turn, then falls by 1.' },
  bleed:      { name: 'Bleed',      icon: 'drop',    kind: 'debuff', decay: 'onAttack', max: 9, desc: 'When it attacks, it loses HP equal to Bleed. Bleed falls by 1 each attack.' },
  shock:      { name: 'Shock',      icon: 'bolt',    kind: 'debuff', decay: 'onTrigger', max: 5, desc: 'The next Storm damage it takes is increased by 50% and arcs to another enemy.' },
  thorns:     { name: 'Thorns',     icon: 'thorn',   kind: 'buff',   decay: 'never',   max: 99, desc: 'Deals this much damage back to melee attackers.' },
  barrier:    { name: 'Barrier',    icon: 'wall',    kind: 'buff',   decay: 'never',   max: 999, desc: 'Persistent Block that survives turn changes.' },
  corruption: { name: 'Corruption', icon: 'eye',     kind: 'debuff', decay: 'never',   max: 9, desc: 'Deals 10% more damage per stack, but you lose 1 HP per stack each turn.' },
  doom:       { name: 'Doom',       icon: 'skull',   kind: 'debuff', decay: 'turns',   max: 5, desc: 'After 3 turns, takes 8 damage per stack and Doom is removed.' },
  stagger:    { name: 'Stagger',    icon: 'stun',    kind: 'control', decay: 'onAction', max: 2, desc: 'Its next intent is delayed by one turn.' },
  silence:    { name: 'Silence',    icon: 'mute',    kind: 'control', decay: 'turnEnd', max: 3, desc: 'Cannot use special abilities. Lasts the listed turns.' },
};

export function statusName(key) { return STATUSES[key]?.name ?? key; }

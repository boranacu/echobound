// Enemies are deterministic intent machines. The pattern loops unless a boss
// phase replaces it; weighted choice is only used where an intent says so.
function enemy(def) {
  return {
    role: 'attacker',
    elite: false,
    boss: false,
    art: 'wraith',
    scale: 1,
    pattern: [],
    ...def,
  };
}

const E = [];

// --------------------------------------------------------------------------
// ACT I - The Ashen Kingdom
// --------------------------------------------------------------------------
E.push(enemy({ id: 'ash_knight', name: 'Ashbound Knight', act: 1, role: 'tank', hp: 30, art: 'knight', palette: ['#ff6a3d', '#2a1712', '#ffd98a'], lore: 'Its oath outlived its kingdom.', pattern: [
  { kind: 'block', amount: 8, label: 'Raise Shield' },
  { kind: 'attack', damage: 8, lanes: 'same', label: 'Ashen Cleave' },
  { kind: 'attack', damage: 6, lanes: 'adjacent', label: 'Sweeping Ember' },
] }));
E.push(enemy({ id: 'cinder_hound', name: 'Cinder Hound', act: 1, role: 'assassin', hp: 22, art: 'hound', palette: ['#ff6a3d', '#3a120a', '#ffb066'], lore: 'It hunts by warmth, and everything is warm.', pattern: [
  { kind: 'attack', damage: 6, lanes: 'same', label: 'Cinder Bite' },
  { kind: 'attack', damage: 4, lanes: 'adjacent', hits: 2, label: 'Frenzy' },
  { kind: 'buff', status: 'strength', stacks: 1, label: 'Howl' },
] }));
E.push(enemy({ id: 'molten_revenant', name: 'Molten Revenant', act: 1, role: 'scaling', hp: 26, art: 'wraith', palette: ['#ff6a3d', '#1b0d0a', '#ff4d6d'], lore: 'Died in the fire. Kept the fire.', pattern: [
  { kind: 'attack', damage: 5, lanes: 'all', label: 'Molten Gaze' },
  { kind: 'buff', status: 'strength', stacks: 2, label: 'Stoke' },
  { kind: 'attack', damage: 9, lanes: 'same', label: 'Revenant Claw' },
] }));
E.push(enemy({ id: 'ember_cultist', name: 'Ember Cultist', act: 1, role: 'summoner', hp: 18, art: 'cultist', palette: ['#ffd98a', '#2a1712', '#ff6a3d'], lore: 'Burns offerings. Sometimes the offering is you.', pattern: [
  { kind: 'debuff', status: 'burn', stacks: 3, label: 'Ember Hex' },
  { kind: 'attack', damage: 4, lanes: 'random', label: 'Cinder Dart' },
  { kind: 'summon', enemy: 'cinder_hound', label: 'Call the Hound' },
] }));
E.push(enemy({ id: 'furnace_colossus', name: 'Furnace Colossus', act: 1, role: 'tank', elite: true, hp: 68, art: 'colossus', palette: ['#ff6a3d', '#120b09', '#ffd98a'], lore: 'A cathedral that learned to walk toward you.', pattern: [
  { kind: 'block', amount: 10, label: 'Iron Furnace' },
  { kind: 'attack', damage: 12, lanes: 'all', label: 'Slagfall' },
  { kind: 'debuff', status: 'burn', stacks: 3, label: 'Heat Vent' },
  { kind: 'attack', damage: 8, lanes: 'same', hits: 2, label: 'Forge Fist' },
] }));
E.push(enemy({ id: 'cinder_king', name: 'The Cinder King', act: 1, role: 'boss', boss: true, hp: 110, art: 'crown', palette: ['#ff6a3d', '#1a0c08', '#ffd98a'], lore: 'He would not leave his throne, so the throne became a pyre.', phaseAt: 0.5, phaseLine: 'THEN LET THE CROWN BURN WITH ME.', pattern: [
  { kind: 'attack', damage: 10, lanes: 'all', label: 'Gilded Pyre' },
  { kind: 'debuff', status: 'burn', stacks: 4, label: 'Crown of Embers' },
  { kind: 'block', amount: 15, label: 'Obsidian Throne', extra: { kind: 'buff', status: 'strength', stacks: 2 } },
  { kind: 'attack', damage: 9, lanes: 'same', hits: 2, label: 'Royal Execution' },
], phase2Pattern: [
  { kind: 'attack', damage: 8, lanes: 'all', hits: 2, label: 'Crownfall' },
  { kind: 'summon', enemy: 'molten_revenant', label: 'Raise the Court' },
  { kind: 'special', special: 'crownOfAsh', label: 'Ash Ascendant' },
  { kind: 'attack', damage: 14, lanes: 'same', label: 'The Last Decree' },
] }));

// --------------------------------------------------------------------------
// ACT II - The Frozen Abyss
// --------------------------------------------------------------------------
E.push(enemy({ id: 'ice_wraith', name: 'Ice Wraith', act: 2, role: 'controller', hp: 30, art: 'wraith', palette: ['#7fd8ff', '#0d1f2b', '#c9f2ff'], lore: 'A thought frozen mid-sentence.', pattern: [
  { kind: 'attack', damage: 7, lanes: 'same', label: 'Frost Claw' },
  { kind: 'debuff', status: 'frostbite', stacks: 2, label: 'Rime Touch' },
  { kind: 'block', amount: 6, extra: { kind: 'debuff', status: 'weak', stacks: 1 }, label: 'Cold Grip' },
] }));
E.push(enemy({ id: 'frozen_sentinel', name: 'Frozen Sentinel', act: 2, role: 'tank', hp: 36, art: 'construct', palette: ['#7fd8ff', '#122633', '#ffd98a'], lore: 'Still guarding a door that melted centuries ago.', pattern: [
  { kind: 'block', amount: 12, label: 'Ice Wall' },
  { kind: 'attack', damage: 9, lanes: 'same', label: 'Glacier Hammer' },
  { kind: 'debuff', status: 'weak', stacks: 2, label: 'Cold Grip' },
] }));
E.push(enemy({ id: 'hollow_acolyte', name: 'Hollow Acolyte', act: 2, role: 'support', hp: 24, art: 'cultist', palette: ['#c9f2ff', '#101a2a', '#b18cff'], lore: 'Prays to the space where a god used to be.', pattern: [
  { kind: 'heal', amount: 8, label: 'Hollow Prayer' },
  { kind: 'debuff', status: 'vulnerable', stacks: 2, label: 'Unmake' },
  { kind: 'attack', damage: 6, lanes: 'random', label: 'Soul Lance' },
] }));
E.push(enemy({ id: 'glacier_beast', name: 'Glacier Beast', act: 2, role: 'attacker', hp: 40, art: 'beast', palette: ['#7fd8ff', '#0b1a24', '#c9f2ff'], lore: 'It sleeps inside a mountain. The mountain moves.', pattern: [
  { kind: 'attack', damage: 8, lanes: 'adjacent', label: 'Maul' },
  { kind: 'block', amount: 8, extra: { kind: 'buff', status: 'regen', stacks: 2 }, label: 'Hibernate' },
  { kind: 'attack', damage: 5, lanes: 'all', label: 'Avalanche' },
] }));
E.push(enemy({ id: 'rime_revenant', name: 'Rime Revenant', act: 2, role: 'elite', elite: true, hp: 78, art: 'wraith', palette: ['#7fd8ff', '#0a1620', '#ff4d6d'], lore: 'The cold kept the wound, and the wound kept the cold.', pattern: [
  { kind: 'attack', damage: 10, lanes: 'same', hits: 2, label: 'Rime Slash' },
  { kind: 'debuff', status: 'freeze', stacks: 1, label: 'Deep Freeze' },
  { kind: 'block', amount: 15, extra: { kind: 'buff', status: 'strength', stacks: 2 }, label: 'Cold Fury' },
] }));
E.push(enemy({ id: 'hollow_guardian', name: 'The Hollow Guardian', act: 2, role: 'boss', boss: true, hp: 135, art: 'colossus', palette: ['#7fd8ff', '#0a1620', '#ffd98a'], lore: 'A shelter for a dead civilisation, and a jailer for what they became.', phaseAt: 0.5, phaseLine: 'I KEPT THEM WARM. I KEPT THEM FOREVER.', pattern: [
  { kind: 'block', amount: 18, label: 'Hollow Bulwark' },
  { kind: 'attack', damage: 11, lanes: 'all', label: 'Glacier Fall' },
  { kind: 'debuff', status: 'freeze', stacks: 1, label: 'Seal Away' },
  { kind: 'attack', damage: 13, lanes: 'same', label: 'Guardian Strike' },
], phase2Pattern: [
  { kind: 'attack', damage: 8, lanes: 'all', hits: 2, label: 'Shattering Heart' },
  { kind: 'summon', enemy: 'ice_wraith', label: 'Release the Souls' },
  { kind: 'special', special: 'glacierPrison', label: 'Prison of Ages' },
  { kind: 'attack', damage: 16, lanes: 'same', label: 'Last Duty' },
] }));

// --------------------------------------------------------------------------
// ACT III - The Hollow Forest
// --------------------------------------------------------------------------
E.push(enemy({ id: 'root_stalker', name: 'Root Stalker', act: 3, role: 'attacker', hp: 34, art: 'beast', palette: ['#6ee7a0', '#102016', '#ffe066'], lore: 'The forest grew a wolf and called it a root.', pattern: [
  { kind: 'attack', damage: 8, lanes: 'same', label: 'Rip', extra: { kind: 'debuff', status: 'weak', stacks: 1 } },
  { kind: 'buff', status: 'strength', stacks: 2, label: 'Deepen Roots' },
  { kind: 'attack', damage: 6, lanes: 'adjacent', label: 'Snap' },
] }));
E.push(enemy({ id: 'spore_mother', name: 'Spore Mother', act: 3, role: 'summoner', hp: 32, art: 'spore', palette: ['#6ee7a0', '#132417', '#c5ffd9'], lore: 'Every breath is a nursery.', pattern: [
  { kind: 'debuff', status: 'poison', stacks: 4, label: 'Spore Cloud' },
  { kind: 'summon', enemy: 'sporeling', label: 'Birth' },
  { kind: 'heal', amount: 6, label: 'Photosynthesize' },
] }));
E.push(enemy({ id: 'thorned_beast', name: 'Thorned Beast', act: 3, role: 'tank', hp: 44, art: 'beast', palette: ['#6ee7a0', '#0d1a10', '#ff4d6d'], lore: 'It does not attack. It simply occupies the space you wanted.', pattern: [
  { kind: 'attack', damage: 10, lanes: 'adjacent', label: 'Gore' },
  { kind: 'buff', status: 'thorns', stacks: 3, label: 'Bristle' },
  { kind: 'attack', damage: 6, lanes: 'all', label: 'Stampede' },
] }));
E.push(enemy({ id: 'memory_moth', name: 'Memory Moth', act: 3, role: 'controller', hp: 28, art: 'moth', palette: ['#c5ffd9', '#1a1020', '#b18cff'], lore: 'It eats the name of the thing you loved.', pattern: [
  { kind: 'debuff', status: 'vulnerable', stacks: 2, label: 'Dust of Forgetting' },
  { kind: 'attack', damage: 6, lanes: 'random', hits: 2, label: 'Wingbeat' },
  { kind: 'block', amount: 8, label: 'Veil' },
] }));
E.push(enemy({ id: 'ancient_treant', name: 'Ancient Treant', act: 3, role: 'elite', elite: true, hp: 88, art: 'treant', palette: ['#6ee7a0', '#0b1a0d', '#ffe066'], lore: 'It remembers when the forest was a seed.', pattern: [
  { kind: 'attack', damage: 12, lanes: 'all', label: 'Rootquake' },
  { kind: 'block', amount: 18, extra: { kind: 'buff', status: 'regen', stacks: 4 }, label: 'Grow Bark' },
  { kind: 'debuff', status: 'poison', stacks: 4, label: 'Sporefall' },
] }));
E.push(enemy({ id: 'rootmother', name: 'The Rootmother', act: 3, role: 'boss', boss: true, hp: 150, art: 'treant', palette: ['#6ee7a0', '#0a140b', '#ffd98a'], lore: 'Every road in the forest is one of her fingers.', phaseAt: 0.5, phaseLine: 'YOU ARE NOT A VISITOR. YOU ARE FOOD THAT WALKED IN.', pattern: [
  { kind: 'attack', damage: 10, lanes: 'all', label: 'Lashing Roots' },
  { kind: 'summon', enemy: 'root_stalker', label: 'Send a Child' },
  { kind: 'debuff', status: 'poison', stacks: 5, label: 'Spore Chorus' },
  { kind: 'attack', damage: 12, lanes: 'same', hits: 2, label: 'Strangle' },
], phase2Pattern: [
  { kind: 'special', special: 'rootSpread', label: 'The Forest Moves' },
  { kind: 'attack', damage: 7, lanes: 'all', hits: 2, label: 'Canopy Collapse' },
  { kind: 'buff', status: 'strength', stacks: 4, label: 'Eternal Growth' },
  { kind: 'attack', damage: 18, lanes: 'same', label: 'Devour' },
] }));

// --------------------------------------------------------------------------
// ACT IV - The Fractured Cosmos
// --------------------------------------------------------------------------
E.push(enemy({ id: 'fractured_echo', name: 'Fractured Echo', act: 4, role: 'scaling', hp: 30, art: 'echo', palette: ['#b18cff', '#120c1e', '#5eead4'], lore: 'A version of you that chose differently.', pattern: [
  { kind: 'attack', damage: 7, lanes: 'all', label: 'Displace' },
  { kind: 'debuff', status: 'fracture', stacks: 2, label: 'Unmake' },
  { kind: 'buff', status: 'strength', stacks: 2, label: 'Remember Better' },
] }));
E.push(enemy({ id: 'star_leech', name: 'Star Leech', act: 4, role: 'support', hp: 36, art: 'leech', palette: ['#5eead4', '#0a1a18', '#b18cff'], lore: 'It drinks the light between stars.', pattern: [
  { kind: 'attack', damage: 6, lanes: 'same', extra: { kind: 'heal', amount: 6 }, label: 'Drain' },
  { kind: 'special', special: 'drainEnergy', label: 'Siphon' },
  { kind: 'block', amount: 10, label: 'Event Horizon' },
] }));
E.push(enemy({ id: 'void_seraph', name: 'Void Seraph', act: 4, role: 'controller', hp: 40, art: 'seraph', palette: ['#b18cff', '#0c0816', '#ffd98a'], lore: 'Six wings, none of them attached.', pattern: [
  { kind: 'attack', damage: 11, lanes: 'same', label: 'Null Blade' },
  { kind: 'debuff', status: 'silence', stacks: 1, label: 'Hush' },
  { kind: 'buff', status: 'strength', stacks: 2, label: 'Ascend' },
] }));
E.push(enemy({ id: 'collapsing_witness', name: 'Collapsing Witness', act: 4, role: 'attacker', hp: 38, art: 'wraith', palette: ['#b18cff', '#0a0812', '#ff4d6d'], lore: 'It saw the end and could not stop describing it.', pattern: [
  { kind: 'attack', damage: 5, lanes: 'all', hits: 2, label: 'Recount' },
  { kind: 'debuff', status: 'doom', stacks: 2, label: 'Mark the End' },
  { kind: 'block', amount: 10, label: 'Deny' },
] }));
E.push(enemy({ id: 'gravity_tyrant', name: 'Gravity Tyrant', act: 4, role: 'elite', elite: true, hp: 100, art: 'colossus', palette: ['#b18cff', '#0a0812', '#5eead4'], lore: 'A king of falling.', pattern: [
  { kind: 'attack', damage: 15, lanes: 'all', label: 'Mass Crush' },
  { kind: 'special', special: 'gravityPull', label: 'Gravity Well' },
  { kind: 'block', amount: 20, extra: { kind: 'buff', status: 'strength', stacks: 3 }, label: 'Dense Body' },
] }));
E.push(enemy({ id: 'unwritten_god', name: 'The Unwritten God', act: 4, role: 'boss', boss: true, hp: 170, art: 'god', palette: ['#e3d4ff', '#050409', '#ffd98a'], lore: 'It has been editing you since the first page.', phaseAt: 0.5, phaseLine: 'YOU WERE A DRAFT. I AM REMOVING THE DRAFT.', pattern: [
  { kind: 'attack', damage: 10, lanes: 'all', label: 'Redaction' },
  { kind: 'debuff', status: 'vulnerable', stacks: 2, label: 'Expose the Draft' },
  { kind: 'special', special: 'unwrite', label: 'Erase a Card' },
  { kind: 'block', amount: 12, extra: { kind: 'buff', status: 'strength', stacks: 2 }, label: 'Revise' },
], phase2Pattern: [
  { kind: 'attack', damage: 8, lanes: 'all', hits: 2, label: 'Final Proof' },
  { kind: 'special', special: 'unwrite', label: 'Erase a Card' },
  { kind: 'summon', enemy: 'fractured_echo', label: 'Summon a Draft' },
  { kind: 'attack', damage: 20, lanes: 'same', label: 'The Last Word' },
] }));

// Small summons used by enemy abilities.
E.push(enemy({ id: 'sporeling', name: 'Sporeling', act: 3, role: 'summon', hp: 12, art: 'spore', palette: ['#6ee7a0', '#102016', '#c5ffd9'], lore: 'A small bad idea with roots.', pattern: [
  { kind: 'debuff', status: 'poison', stacks: 2, label: 'Spore' },
  { kind: 'attack', damage: 4, lanes: 'random', label: 'Bite' },
] }));

export const ENEMIES = E;
export const ENEMY_BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));

export function enemiesOfAct(act, tier = 'normal') {
  return ENEMIES.filter((e) => e.act === act && e.role !== 'summon' && (tier === 'elite' ? e.elite : tier === 'boss' ? e.boss : !e.elite && !e.boss)).map((e) => e.id);
}

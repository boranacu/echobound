// Card database. Every entry is data: the resolver in engine/effects.js knows the
// operations, so content can grow without touching combat code.
const RAW = [];

function card(def) {
  RAW.push({
    rarity: 'common',
    category: 'skill',
    target: 'none',
    melee: false,
    keywords: [],
    effects: [],
    class: 'neutral',
    ...def,
  });
}

// ---------------------------------------------------------------------------
// Neutral foundations
// ---------------------------------------------------------------------------
card({ id: 'neu_strike', name: 'Echo Strike', element: 'arcane', category: 'attack', cost: 1, target: 'enemy', rarity: 'common', text: 'Deal 6 damage.', effects: [{ op: 'damage', amount: 6, target: 'enemy' }], flavor: 'The first card remembers being a weapon.' });
card({ id: 'neu_defend', name: 'Hold the Line', element: 'frost', category: 'defense', cost: 1, target: 'self', text: 'Gain 5 Block.', effects: [{ op: 'block', amount: 5 }] });
card({ id: 'neu_fracture_bolt', name: 'Fracture Bolt', element: 'void', category: 'attack', cost: 1, target: 'enemy', text: 'Deal 5 damage. Apply 1 Fracture.', effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'status', status: 'fracture', stacks: 1, target: 'enemy' }] });
card({ id: 'neu_solar_flare', name: 'Solar Flare', element: 'fire', category: 'attack', cost: 2, target: 'all', rarity: 'uncommon', text: 'Deal 8 damage to ALL enemies.', effects: [{ op: 'damage', amount: 8, target: 'allEnemies' }] });
card({ id: 'neu_glacial_wall', name: 'Glacial Wall', element: 'frost', category: 'defense', cost: 2, target: 'self', rarity: 'uncommon', text: 'Gain 12 Block.', effects: [{ op: 'block', amount: 12 }] });
card({ id: 'neu_static_charge', name: 'Static Charge', element: 'storm', category: 'skill', cost: 0, target: 'enemy', rarity: 'uncommon', text: 'Gain 1 Energy. Apply 1 Shock.', effects: [{ op: 'energy', amount: 1 }, { op: 'status', status: 'shock', stacks: 1, target: 'enemy' }] });
card({ id: 'neu_blood_offering', name: 'Blood Offering', element: 'blood', category: 'skill', cost: 0, target: 'self', rarity: 'uncommon', text: 'Lose 3 HP. Gain 2 Energy.', effects: [{ op: 'loseHp', amount: 3 }, { op: 'energy', amount: 2 }] });
card({ id: 'neu_sacred_light', name: 'Sacred Light', element: 'holy', category: 'skill', cost: 1, target: 'self', text: 'Heal 6 HP.', effects: [{ op: 'heal', amount: 6 }] });
card({ id: 'neu_arcane_insight', name: 'Arcane Insight', element: 'arcane', category: 'skill', cost: 1, target: 'self', rarity: 'uncommon', text: 'Draw 2 cards.', effects: [{ op: 'draw', amount: 2 }] });
card({ id: 'neu_beast_call', name: 'Beast Call', element: 'nature', category: 'summon', cost: 1, target: 'none', rarity: 'uncommon', text: 'Summon a Beast (3 HP, 3 Attack).', effects: [{ op: 'summon', summon: 'beast', hp: 3, atk: 3 }] });
card({ id: 'neu_reality_anchor', name: 'Reality Anchor', element: 'void', category: 'defense', cost: 1, target: 'self', rarity: 'uncommon', keywords: ['Retain'], text: 'Gain 6 Block. Retain.', effects: [{ op: 'block', amount: 6 }] });
card({ id: 'neu_echo_shard', name: 'Echo Shard', element: 'arcane', category: 'special', cost: 0, target: 'none', rarity: 'uncommon', keywords: ['Exhaust'], text: 'The next card you play adds an extra Echo. Exhaust.', effects: [{ op: 'setFlag', flag: 'extraEcho', value: 1 }] });
card({ id: 'neu_prism_strike', name: 'Prism Strike', element: 'arcane', category: 'attack', cost: 1, target: 'enemy', text: 'Deal 4 damage. Draw 1 card.', effects: [{ op: 'damage', amount: 4, target: 'enemy' }, { op: 'draw', amount: 1 }] });
card({ id: 'neu_sacrificial_blade', name: 'Sacrificial Blade', element: 'blood', category: 'attack', cost: 1, target: 'enemy', rarity: 'uncommon', melee: true, text: 'Lose 3 HP. Deal 14 damage.', effects: [{ op: 'loseHp', amount: 3 }, { op: 'damage', amount: 14, target: 'enemy' }] });
card({ id: 'neu_mirror_ward', name: 'Mirror Ward', element: 'frost', category: 'defense', cost: 1, target: 'self', rarity: 'uncommon', text: 'Gain 8 Block, 2 Ward and 2 Barrier.', effects: [{ op: 'block', amount: 8 }, { op: 'status', status: 'ward', stacks: 2, target: 'self' }, { op: 'status', status: 'barrier', stacks: 2, target: 'self' }] });
card({ id: 'neu_chain_lightning', name: 'Chain Lightning', element: 'storm', category: 'attack', cost: 1, target: 'enemy', rarity: 'uncommon', text: 'Deal 5 damage. If the target has Shock, deal 5 more.', effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'bonusIfStatus', status: 'shock', amount: 5, target: 'enemy' }] });
card({ id: 'neu_purge', name: 'Purge', element: 'holy', category: 'skill', cost: 1, target: 'self', text: 'Remove all debuffs from yourself. Draw 1 card.', effects: [{ op: 'cleanse', target: 'self' }, { op: 'draw', amount: 1 }] });
card({ id: 'neu_void_pact', name: 'Void Pact', element: 'void', category: 'skill', cost: 0, target: 'self', rarity: 'rare', keywords: ['Exhaust'], text: 'Gain 2 Energy. Add a Fractured Memory to your discard. Exhaust.', effects: [{ op: 'energy', amount: 2 }, { op: 'addCard', cardId: 'curse_fractured_memory', to: 'discard' }] });
card({ id: 'neu_wild_growth', name: 'Wild Growth', element: 'nature', category: 'skill', cost: 1, target: 'self', text: 'Gain 3 Regeneration.', effects: [{ op: 'status', status: 'regen', stacks: 3, target: 'self' }] });
card({ id: 'neu_meteor', name: 'Meteor', element: 'fire', category: 'attack', cost: 3, target: 'enemy', rarity: 'rare', keywords: ['Exhaust'], text: 'Deal 20 damage. Exhaust.', effects: [{ op: 'damage', amount: 20, target: 'enemy' }] });
card({ id: 'neu_time_skip', name: 'Time Skip', element: 'arcane', category: 'skill', cost: 0, target: 'self', rarity: 'rare', keywords: ['Exhaust'], text: 'Draw 1 card. Exhaust.', effects: [{ op: 'draw', amount: 1 }] });
card({ id: 'neu_resonant_prism', name: 'Resonant Prism', element: 'arcane', category: 'special', cost: 0, target: 'none', rarity: 'rare', keywords: ['Exhaust'], text: 'Your next resonance this turn is amplified by 50%. Exhaust.', effects: [{ op: 'setFlag', flag: 'resonanceBonus', value: 0.5 }] });

// ---------------------------------------------------------------------------
// Pyreborn - fire / blood
// ---------------------------------------------------------------------------
card({ id: 'pyre_ember_strike', name: 'Ember Strike', element: 'fire', category: 'attack', cost: 1, target: 'enemy', class: 'pyreborn', text: 'Deal 8 damage.', effects: [{ op: 'damage', amount: 8, target: 'enemy' }], flavor: 'Every spark insists it was once a star.',
  evolve: [
    { id: 'inferno_blade', name: 'Inferno Blade', text: 'Deal 11 damage. Apply 2 Burn.', note: 'Offence: more damage and Burn.', cost: 1, effects: [{ op: 'damage', amount: 11, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 2, target: 'enemy' }] },
    { id: 'phoenix_fang', name: 'Phoenix Fang', text: 'Deal 8 damage. Heal 3. Heal 4 more if this kills.', note: 'Sustain: trade a little power for healing.', cost: 1, effects: [{ op: 'damage', amount: 8, target: 'enemy' }, { op: 'heal', amount: 3 }, { op: 'healIfKill', amount: 4 }] },
    { id: 'hellfire_curse', name: 'Hellfire Curse', text: 'Deal 5 damage. Apply 2 Burn and 2 Fracture.', note: 'Curse: lower direct damage, stronger debuffs.', cost: 1, effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 2, target: 'enemy' }, { op: 'status', status: 'fracture', stacks: 2, target: 'enemy' }] },
  ] });
card({ id: 'pyre_cinder_guard', name: 'Cinder Guard', element: 'fire', category: 'defense', cost: 1, target: 'self', class: 'pyreborn', text: 'Gain 6 Block. Apply 1 Burn to a random enemy.', effects: [{ op: 'block', amount: 6 }, { op: 'status', status: 'burn', stacks: 1, target: 'randomEnemy' }] });
card({ id: 'pyre_blood_pact', name: 'Blood Pact', element: 'blood', category: 'skill', cost: 0, target: 'self', class: 'pyreborn', text: 'Lose 2 HP. Gain 1 Energy. Draw 1 card.', effects: [{ op: 'loseHp', amount: 2 }, { op: 'energy', amount: 1 }, { op: 'draw', amount: 1 }] });
card({ id: 'pyre_ashen_cleave', name: 'Ashen Cleave', element: 'fire', category: 'attack', cost: 1, target: 'all', class: 'pyreborn', text: 'Deal 6 damage to ALL enemies.', effects: [{ op: 'damage', amount: 6, target: 'allEnemies' }] });
card({ id: 'pyre_molten_heart', name: 'Molten Heart', element: 'fire', category: 'power', cost: 1, target: 'none', class: 'pyreborn', rarity: 'uncommon', keywords: ['Power'], text: 'Whenever you apply Burn, gain 2 Block.', effects: [{ op: 'power', power: 'moltenHeart' }] });
card({ id: 'pyre_scorch', name: 'Scorch', element: 'fire', category: 'skill', cost: 1, target: 'enemy', class: 'pyreborn', text: 'Apply 3 Burn.', effects: [{ op: 'status', status: 'burn', stacks: 3, target: 'enemy' }] });
card({ id: 'pyre_bloodletting', name: 'Bloodletting', element: 'blood', category: 'skill', cost: 0, target: 'self', class: 'pyreborn', text: 'Lose 3 HP. Draw 2 cards.', effects: [{ op: 'loseHp', amount: 3 }, { op: 'draw', amount: 2 }] });
card({ id: 'pyre_inferno_blade', name: 'Inferno Blade', element: 'fire', category: 'attack', cost: 2, target: 'enemy', class: 'pyreborn', rarity: 'uncommon', text: 'Deal 14 damage. Apply 2 Burn.', effects: [{ op: 'damage', amount: 14, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 2, target: 'enemy' }] });
card({ id: 'pyre_phoenix_fang', name: 'Phoenix Fang', element: 'fire', category: 'attack', cost: 1, target: 'enemy', class: 'pyreborn', rarity: 'uncommon', text: 'Deal 7 damage. Heal 3.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'heal', amount: 3 }] });
card({ id: 'pyre_hellfire_curse', name: 'Hellfire Curse', element: 'fire', category: 'attack', cost: 1, target: 'enemy', class: 'pyreborn', rarity: 'uncommon', text: 'Deal 5 damage. Apply 2 Burn, 1 Fracture and 2 Bleed.', effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 2, target: 'enemy' }, { op: 'status', status: 'fracture', stacks: 1, target: 'enemy' }, { op: 'status', status: 'bleed', stacks: 2, target: 'enemy' }] });
card({ id: 'pyre_immolation', name: 'Immolation', element: 'fire', category: 'attack', cost: 2, target: 'all', class: 'pyreborn', rarity: 'rare', text: 'Deal 9 damage to ALL enemies. Apply 2 Burn to yourself.', effects: [{ op: 'damage', amount: 9, target: 'allEnemies' }, { op: 'status', status: 'burn', stacks: 2, target: 'self' }] });
card({ id: 'pyre_blood_boil', name: 'Blood Boil', element: 'blood', category: 'skill', cost: 1, target: 'self', class: 'pyreborn', rarity: 'uncommon', text: 'Lose 4 HP. Gain 2 Strength.', effects: [{ op: 'loseHp', amount: 4 }, { op: 'status', status: 'strength', stacks: 2, target: 'self' }] });
card({ id: 'pyre_combustion', name: 'Combustion', element: 'fire', category: 'attack', cost: 1, target: 'enemy', class: 'pyreborn', rarity: 'rare', keywords: ['Exhaust'], text: 'Deal damage equal to twice the target\'s Burn, then remove its Burn. Exhaust.', effects: [{ op: 'consumeStatusDamage', status: 'burn', target: 'enemy', multiplier: 2 }] });
card({ id: 'pyre_ashen_crown', name: 'Ashen Crown', element: 'fire', category: 'power', cost: 2, target: 'none', class: 'pyreborn', rarity: 'rare', keywords: ['Power'], text: 'At the start of your turn, apply 1 Burn to ALL enemies.', effects: [{ op: 'power', power: 'ashenCrown' }] });

// ---------------------------------------------------------------------------
// Frostwarden - frost / holy
// ---------------------------------------------------------------------------
card({ id: 'fro_frost_shard', name: 'Frost Shard', element: 'frost', category: 'attack', cost: 1, target: 'enemy', class: 'frostwarden', text: 'Deal 5 damage. Gain 2 Block.', effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'block', amount: 2 }] });
card({ id: 'fro_glacier_guard', name: 'Glacier Guard', element: 'frost', category: 'defense', cost: 1, target: 'self', class: 'frostwarden', text: 'Gain 10 Block.', effects: [{ op: 'block', amount: 10 }] });
card({ id: 'fro_purify', name: 'Purify', element: 'holy', category: 'skill', cost: 1, target: 'self', class: 'frostwarden', text: 'Remove all debuffs. Heal 3 HP.', effects: [{ op: 'cleanse', target: 'self' }, { op: 'heal', amount: 3 }] });
card({ id: 'fro_cold_snap', name: 'Cold Snap', element: 'frost', category: 'attack', cost: 1, target: 'all', class: 'frostwarden', text: 'Deal 4 damage to ALL enemies. Apply 1 Frostbite.', effects: [{ op: 'damage', amount: 4, target: 'allEnemies' }, { op: 'status', status: 'frostbite', stacks: 1, target: 'allEnemies' }] });
card({ id: 'fro_ward_of_dawn', name: 'Ward of Dawn', element: 'holy', category: 'defense', cost: 1, target: 'self', class: 'frostwarden', text: 'Gain 4 Block and 3 Ward.', effects: [{ op: 'block', amount: 4 }, { op: 'status', status: 'ward', stacks: 3, target: 'self' }] });
card({ id: 'fro_frozen_aegis', name: 'Frozen Aegis', element: 'frost', category: 'power', cost: 1, target: 'none', class: 'frostwarden', rarity: 'uncommon', keywords: ['Power'], text: 'Whenever you apply Freeze, gain 4 Block.', effects: [{ op: 'power', power: 'frozenAegis' }] });
card({ id: 'fro_judgment', name: 'Judgment', element: 'holy', category: 'attack', cost: 1, target: 'enemy', class: 'frostwarden', text: 'Deal 8 damage. Deal 4 more if the target is Frozen.', effects: [{ op: 'damage', amount: 8, target: 'enemy' }, { op: 'bonusIfStatus', status: 'freeze', amount: 4, target: 'enemy' }] });
card({ id: 'fro_ice_mirror', name: 'Ice Mirror', element: 'frost', category: 'defense', cost: 1, target: 'self', class: 'frostwarden', text: 'Gain 6 Block and 2 Thorns.', effects: [{ op: 'block', amount: 6 }, { op: 'status', status: 'thorns', stacks: 2, target: 'self' }] });
card({ id: 'fro_hymn', name: 'Hymn of the Deep', element: 'holy', category: 'skill', cost: 1, target: 'self', class: 'frostwarden', text: 'Heal 5 HP. Draw 1 card.', effects: [{ op: 'heal', amount: 5 }, { op: 'draw', amount: 1 }] });
card({ id: 'fro_permafrost', name: 'Permafrost', element: 'frost', category: 'skill', cost: 1, target: 'enemy', class: 'frostwarden', rarity: 'uncommon', text: 'Gain 5 Block. Apply 1 Freeze.', effects: [{ op: 'block', amount: 5 }, { op: 'status', status: 'freeze', stacks: 1, target: 'enemy' }] });
card({ id: 'fro_shatter', name: 'Shatter', element: 'frost', category: 'attack', cost: 1, target: 'enemy', class: 'frostwarden', rarity: 'uncommon', text: 'Deal 12 damage. Remove Frostbite from the target.', effects: [{ op: 'damage', amount: 12, target: 'enemy' }, { op: 'consumeStatus', status: 'frostbite', target: 'enemy' }] });
card({ id: 'fro_holy_lance', name: 'Holy Lance', element: 'holy', category: 'attack', cost: 1, target: 'enemy', class: 'frostwarden', rarity: 'uncommon', text: 'Deal 9 damage. Apply 1 Weak.', effects: [{ op: 'damage', amount: 9, target: 'enemy' }, { op: 'status', status: 'weak', stacks: 1, target: 'enemy' }] });
card({ id: 'fro_sanctuary', name: 'Sanctuary', element: 'holy', category: 'power', cost: 2, target: 'none', class: 'frostwarden', rarity: 'rare', keywords: ['Power'], text: 'At the end of your turn, gain 4 Block.', effects: [{ op: 'power', power: 'sanctuary' }] });
card({ id: 'fro_frozen_time', name: 'Frozen Time', element: 'frost', category: 'skill', cost: 2, target: 'all', class: 'frostwarden', rarity: 'rare', keywords: ['Exhaust'], text: 'Apply 1 Freeze to ALL enemies. Exhaust.', effects: [{ op: 'status', status: 'freeze', stacks: 1, target: 'allEnemies' }] });
card({ id: 'fro_retribution', name: 'Retribution', element: 'frost', category: 'attack', cost: 1, target: 'enemy', class: 'frostwarden', rarity: 'uncommon', text: 'Deal 6 damage. Gain 3 Thorns.', effects: [{ op: 'damage', amount: 6, target: 'enemy' }, { op: 'status', status: 'thorns', stacks: 3, target: 'self' }] });
card({ id: 'fro_aurora_veil', name: 'Aurora Veil', element: 'holy', category: 'power', cost: 2, target: 'none', class: 'frostwarden', rarity: 'rare', keywords: ['Power'], text: 'At the start of your turn, gain 2 Ward.', effects: [{ op: 'power', power: 'auroraVeil' }] });

// ---------------------------------------------------------------------------
// Void Architect - void / arcane
// ---------------------------------------------------------------------------
card({ id: 'voi_void_bolt', name: 'Void Bolt', element: 'void', category: 'attack', cost: 1, target: 'enemy', class: 'voidarchitect', text: 'Deal 6 damage. Apply 1 Fracture.', effects: [{ op: 'damage', amount: 6, target: 'enemy' }, { op: 'status', status: 'fracture', stacks: 1, target: 'enemy' }] });
card({ id: 'voi_warp', name: 'Warp', element: 'arcane', category: 'skill', cost: 1, target: 'self', class: 'voidarchitect', text: 'Draw 2 cards. Discard 1 card.', effects: [{ op: 'draw', amount: 2 }, { op: 'discard', amount: 1 }] });
card({ id: 'voi_unravel', name: 'Unravel', element: 'void', category: 'attack', cost: 1, target: 'enemy', class: 'voidarchitect', text: 'Remove up to 3 Block from the target, then deal 5 damage.', effects: [{ op: 'stripBlock', amount: 3, target: 'enemy' }, { op: 'damage', amount: 5, target: 'enemy' }] });
card({ id: 'voi_mirror_sigil', name: 'Mirror Sigil', element: 'arcane', category: 'skill', cost: 1, target: 'none', class: 'voidarchitect', keywords: ['Exhaust'], text: 'Add a 0-cost copy of the last card you played to your hand. Exhaust.', effects: [{ op: 'copyLastCard', cost: 0 }] });
card({ id: 'voi_phase_step', name: 'Phase Step', element: 'void', category: 'movement', cost: 0, target: 'lane', class: 'voidarchitect', text: 'Move to an adjacent lane. Gain 5 Block.', effects: [{ op: 'move', mode: 'adjacent' }, { op: 'block', amount: 5 }] });
card({ id: 'voi_entropy', name: 'Entropy', element: 'void', category: 'skill', cost: 1, target: 'enemy', class: 'voidarchitect', text: 'Apply 2 Vulnerable.', effects: [{ op: 'status', status: 'vulnerable', stacks: 2, target: 'enemy' }] });
card({ id: 'voi_astral_pulse', name: 'Astral Pulse', element: 'arcane', category: 'skill', cost: 0, target: 'self', class: 'voidarchitect', text: 'Gain 1 Energy. Draw 1 card.', effects: [{ op: 'energy', amount: 1 }, { op: 'draw', amount: 1 }] });
card({ id: 'voi_collapse', name: 'Collapse', element: 'void', category: 'attack', cost: 1, target: 'enemy', class: 'voidarchitect', text: 'Lose 2 HP. Deal 10 damage.', effects: [{ op: 'loseHp', amount: 2 }, { op: 'damage', amount: 10, target: 'enemy' }] });
card({ id: 'voi_rift_ward', name: 'Rift Ward', element: 'void', category: 'defense', cost: 1, target: 'self', class: 'voidarchitect', text: 'Gain 8 Block.', effects: [{ op: 'block', amount: 8 }] });
card({ id: 'voi_null_lance', name: 'Null Lance', element: 'void', category: 'attack', cost: 1, target: 'enemy', class: 'voidarchitect', rarity: 'uncommon', text: 'Deal 7 damage. Apply 1 Silence.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'status', status: 'silence', stacks: 1, target: 'enemy' }] });
card({ id: 'voi_dimensional_fold', name: 'Dimensional Fold', element: 'arcane', category: 'skill', cost: 1, target: 'none', class: 'voidarchitect', rarity: 'uncommon', keywords: ['Exhaust'], text: 'Discard your hand. Draw that many cards plus 1. Exhaust.', effects: [{ op: 'foldHand', bonus: 1 }] });
card({ id: 'voi_echo_chamber', name: 'Echo Chamber', element: 'arcane', category: 'power', cost: 1, target: 'none', class: 'voidarchitect', rarity: 'uncommon', keywords: ['Power'], text: 'The first resonance each turn draws 1 card.', effects: [{ op: 'power', power: 'echoChamber' }] });
card({ id: 'voi_reality_slip', name: 'Reality Slip', element: 'void', category: 'skill', cost: 0, target: 'self', class: 'voidarchitect', rarity: 'rare', keywords: ['Exhaust'], text: 'Gain 2 Energy. Add a Fractured Memory to your discard. Exhaust.', effects: [{ op: 'energy', amount: 2 }, { op: 'addCard', cardId: 'curse_fractured_memory', to: 'discard' }] });
card({ id: 'voi_arcane_font', name: 'Arcane Font', element: 'arcane', category: 'power', cost: 2, target: 'none', class: 'voidarchitect', rarity: 'rare', keywords: ['Power'], text: 'At the start of your turn, gain 1 Energy and draw 1 fewer card.', effects: [{ op: 'power', power: 'arcaneFont' }] });
card({ id: 'voi_void_mirror', name: 'Void Mirror', element: 'void', category: 'skill', cost: 1, target: 'none', class: 'voidarchitect', rarity: 'uncommon', text: 'Duplicate a random card in your hand. The copy costs 0 and Exhausts.', effects: [{ op: 'duplicateHandCard' }] });
card({ id: 'voi_singularity', name: 'Singularity', element: 'void', category: 'attack', cost: 3, target: 'all', class: 'voidarchitect', rarity: 'rare', keywords: ['Exhaust'], text: 'Deal 8 damage to ALL enemies. Apply 2 Fracture. Exhaust.', effects: [{ op: 'damage', amount: 8, target: 'allEnemies' }, { op: 'status', status: 'fracture', stacks: 2, target: 'allEnemies' }] });

// ---------------------------------------------------------------------------
// Wildroot - nature / storm
// ---------------------------------------------------------------------------
card({ id: 'wil_thorn_lash', name: 'Thorn Lash', element: 'nature', category: 'attack', cost: 1, target: 'enemy', class: 'wildroot', text: 'Deal 5 damage. Apply 2 Poison.', effects: [{ op: 'damage', amount: 5, target: 'enemy' }, { op: 'status', status: 'poison', stacks: 2, target: 'enemy' }] });
card({ id: 'wil_barkskin', name: 'Barkskin', element: 'nature', category: 'defense', cost: 1, target: 'self', class: 'wildroot', text: 'Gain 8 Block.', effects: [{ op: 'block', amount: 8 }] });
card({ id: 'wil_sprout', name: 'Sprout', element: 'nature', category: 'summon', cost: 1, target: 'none', class: 'wildroot', text: 'Summon a Sapling (4 HP, 4 Attack).', effects: [{ op: 'summon', summon: 'sapling', hp: 4, atk: 4 }] });
card({ id: 'wil_gale_bolt', name: 'Gale Bolt', element: 'storm', category: 'attack', cost: 1, target: 'enemy', class: 'wildroot', text: 'Deal 4 damage twice.', effects: [{ op: 'damage', amount: 4, target: 'enemy', hits: 2 }] });
card({ id: 'wil_photosynthesis', name: 'Photosynthesis', element: 'nature', category: 'skill', cost: 1, target: 'self', class: 'wildroot', text: 'Heal 4 HP. Draw 1 card.', effects: [{ op: 'heal', amount: 4 }, { op: 'draw', amount: 1 }] });
card({ id: 'wil_toxic_bloom', name: 'Toxic Bloom', element: 'nature', category: 'skill', cost: 1, target: 'all', class: 'wildroot', text: 'Apply 4 Poison to ALL enemies.', effects: [{ op: 'status', status: 'poison', stacks: 4, target: 'allEnemies' }] });
card({ id: 'wil_storm_seed', name: 'Storm Seed', element: 'storm', category: 'attack', cost: 1, target: 'all', class: 'wildroot', text: 'Deal 3 damage to ALL enemies. Draw 1 card.', effects: [{ op: 'damage', amount: 3, target: 'allEnemies' }, { op: 'draw', amount: 1 }] });
card({ id: 'wil_root_snare', name: 'Root Snare', element: 'nature', category: 'skill', cost: 1, target: 'enemy', class: 'wildroot', text: 'Gain 4 Block. Apply 2 Weak.', effects: [{ op: 'block', amount: 4 }, { op: 'status', status: 'weak', stacks: 2, target: 'enemy' }] });
card({ id: 'wil_verdant_surge', name: 'Verdant Surge', element: 'nature', category: 'power', cost: 1, target: 'none', class: 'wildroot', rarity: 'uncommon', keywords: ['Power'], text: 'Your summons gain 2 Attack and 2 HP when summoned.', effects: [{ op: 'power', power: 'verdantSurge' }] });
card({ id: 'wil_venom_spore', name: 'Venom Spore', element: 'nature', category: 'attack', cost: 0, target: 'enemy', class: 'wildroot', rarity: 'uncommon', text: 'Deal 3 damage. Apply 3 Poison.', effects: [{ op: 'damage', amount: 3, target: 'enemy' }, { op: 'status', status: 'poison', stacks: 3, target: 'enemy' }] });
card({ id: 'wil_stormcall', name: 'Stormcall', element: 'storm', category: 'attack', cost: 1, target: 'enemy', class: 'wildroot', rarity: 'uncommon', text: 'Deal 6 damage to the target and 3 to another enemy.', effects: [{ op: 'damage', amount: 6, target: 'enemy' }, { op: 'damage', amount: 3, target: 'randomEnemy' }] });
card({ id: 'wil_ancient_bark', name: 'Ancient Bark', element: 'nature', category: 'defense', cost: 2, target: 'self', class: 'wildroot', rarity: 'uncommon', text: 'Gain 12 Block and 2 Regeneration.', effects: [{ op: 'block', amount: 12 }, { op: 'status', status: 'regen', stacks: 2, target: 'self' }] });
card({ id: 'wil_spirit_bond', name: 'Spirit Bond', element: 'nature', category: 'power', cost: 2, target: 'none', class: 'wildroot', rarity: 'rare', keywords: ['Power'], text: 'At the start of your turn, if you have no summon, summon a Spirit (5 HP, 5 Attack).', effects: [{ op: 'power', power: 'spiritBond' }] });
card({ id: 'wil_overgrowth', name: 'Overgrowth', element: 'nature', category: 'power', cost: 1, target: 'none', class: 'wildroot', rarity: 'uncommon', keywords: ['Power'], text: 'Whenever you apply Poison, apply 1 more.', effects: [{ op: 'power', power: 'overgrowth' }] });
card({ id: 'wil_lightning_rod', name: 'Lightning Rod', element: 'storm', category: 'skill', cost: 1, target: 'all', class: 'wildroot', rarity: 'uncommon', text: 'Apply 2 Shock to ALL enemies. Draw 1 card.', effects: [{ op: 'status', status: 'shock', stacks: 2, target: 'allEnemies' }, { op: 'draw', amount: 1 }] });
card({ id: 'wil_gaia_wrath', name: "Gaia's Wrath", element: 'nature', category: 'attack', cost: 3, target: 'all', class: 'wildroot', rarity: 'rare', text: 'Deal 10 damage to ALL enemies. Gain 3 Regeneration.', effects: [{ op: 'damage', amount: 10, target: 'allEnemies' }, { op: 'status', status: 'regen', stacks: 3, target: 'self' }] });
card({ id: 'wil_regrowth', name: 'Regrowth', element: 'nature', category: 'skill', cost: 1, target: 'self', class: 'wildroot', rarity: 'uncommon', keywords: ['Exhaust'], text: 'Heal 8 HP. Exhaust.', effects: [{ op: 'heal', amount: 8 }] });

// ---------------------------------------------------------------------------
// Curses
// ---------------------------------------------------------------------------
card({ id: 'curse_fractured_memory', name: 'Fractured Memory', element: 'void', category: 'curse', cost: 0, target: 'none', rarity: 'common', keywords: ['Unplayable', 'Ethereal'], text: 'Unplayable. Ethereal.', curse: true, effects: [] });
card({ id: 'curse_unwritten_mark', name: 'Unwritten Mark', element: 'void', category: 'curse', cost: 0, target: 'none', rarity: 'common', keywords: ['Unplayable'], text: 'Unplayable. At the end of your turn, lose 1 HP.', curse: true, effects: [{ op: 'curseTurnEnd', amount: 1 }] });
card({ id: 'curse_hollow_echo', name: 'Hollow Echo', element: 'void', category: 'curse', cost: 0, target: 'none', rarity: 'common', keywords: ['Unplayable'], text: 'Unplayable. At the start of your turn, draw 1 fewer card.', curse: true, effects: [{ op: 'curseDrawPenalty', amount: 1 }] });
card({ id: 'curse_binding_chain', name: 'Binding Chain', element: 'void', category: 'curse', cost: 0, target: 'none', rarity: 'common', keywords: ['Unplayable'], text: 'Unplayable. Cannot be removed during combat.', curse: true, effects: [] });

// ---------------------------------------------------------------------------
// Handcrafted fusion results (the Forge also assembles procedural hybrids)
// ---------------------------------------------------------------------------
card({ id: 'fuse_toxic_inferno', name: 'Toxic Inferno', element: 'fire', secondaryElement: 'nature', category: 'attack', cost: 1, target: 'enemy', rarity: 'rare', className: 'Forge', text: 'Deal 7 damage. Apply 2 Burn and 3 Poison. If the target has both, deal 4 more.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 2, target: 'enemy' }, { op: 'status', status: 'poison', stacks: 3, target: 'enemy' }, { op: 'bonusIfBothStatus', a: 'burn', b: 'poison', amount: 4, target: 'enemy' }] });
card({ id: 'fuse_thermal_blade', name: 'Thermal Blade', element: 'fire', secondaryElement: 'frost', category: 'attack', cost: 1, target: 'enemy', rarity: 'rare', text: 'Deal 9 damage. Gain 4 Block. Apply 1 Frostbite.', effects: [{ op: 'damage', amount: 9, target: 'enemy' }, { op: 'block', amount: 4 }, { op: 'status', status: 'frostbite', stacks: 1, target: 'enemy' }] });
card({ id: 'fuse_timeglass_lance', name: 'Timeglass Lance', element: 'void', secondaryElement: 'frost', category: 'attack', cost: 1, target: 'enemy', rarity: 'rare', text: 'Deal 7 damage. Apply 2 Fracture and 1 Weak.', effects: [{ op: 'damage', amount: 7, target: 'enemy' }, { op: 'status', status: 'fracture', stacks: 2, target: 'enemy' }, { op: 'status', status: 'weak', stacks: 1, target: 'enemy' }] });
card({ id: 'fuse_wildfire_lash', name: 'Wildfire Lash', element: 'nature', secondaryElement: 'fire', category: 'attack', cost: 1, target: 'enemy', rarity: 'rare', text: 'Deal 6 damage. Apply 3 Burn and 2 Poison.', effects: [{ op: 'damage', amount: 6, target: 'enemy' }, { op: 'status', status: 'burn', stacks: 3, target: 'enemy' }, { op: 'status', status: 'poison', stacks: 2, target: 'enemy' }] });
card({ id: 'fuse_cathedral_ward', name: 'Cathedral Ward', element: 'frost', secondaryElement: 'holy', category: 'defense', cost: 1, target: 'self', rarity: 'rare', text: 'Gain 10 Block and 5 Ward.', effects: [{ op: 'block', amount: 10 }, { op: 'status', status: 'ward', stacks: 5, target: 'self' }] });
card({ id: 'fuse_arcane_battery', name: 'Arcane Battery', element: 'arcane', secondaryElement: 'storm', category: 'skill', cost: 0, target: 'self', rarity: 'rare', text: 'Gain 2 Energy. Draw 1 card.', effects: [{ op: 'energy', amount: 2 }, { op: 'draw', amount: 1 }] });
card({ id: 'fuse_bloodroot_familiar', name: 'Bloodroot Familiar', element: 'blood', secondaryElement: 'nature', category: 'summon', cost: 1, target: 'none', rarity: 'rare', text: 'Lose 2 HP. Summon a Bloodroot (5 HP, 5 Attack). It heals you 2 when it attacks.', effects: [{ op: 'loseHp', amount: 2 }, { op: 'summon', summon: 'bloodroot', hp: 5, atk: 5, leech: true }] });
card({ id: 'fuse_collapsing_sun', name: 'Collapsing Sun', element: 'fire', secondaryElement: 'void', category: 'attack', cost: 2, target: 'all', rarity: 'rare', text: 'Deal 10 damage to ALL enemies. Apply 1 Fracture.', effects: [{ op: 'damage', amount: 10, target: 'allEnemies' }, { op: 'status', status: 'fracture', stacks: 1, target: 'allEnemies' }] });
card({ id: 'fuse_verdict_silence', name: 'Verdict of Silence', element: 'holy', secondaryElement: 'void', category: 'attack', cost: 1, target: 'enemy', rarity: 'rare', text: 'Deal 8 damage. Apply 2 Silence and 1 Weak.', effects: [{ op: 'damage', amount: 8, target: 'enemy' }, { op: 'status', status: 'silence', stacks: 2, target: 'enemy' }, { op: 'status', status: 'weak', stacks: 1, target: 'enemy' }] });
card({ id: 'fuse_storm_cinders', name: 'Storm of Cinders', element: 'storm', secondaryElement: 'fire', category: 'attack', cost: 2, target: 'all', rarity: 'rare', text: 'Deal 6 damage to ALL enemies. Apply 2 Burn.', effects: [{ op: 'damage', amount: 6, target: 'allEnemies' }, { op: 'status', status: 'burn', stacks: 2, target: 'allEnemies' }] });

export const CARDS = RAW;
export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export const STARTER_CARD_IDS = new Set([
  'neu_strike', 'neu_defend',
  'pyre_ember_strike', 'pyre_cinder_guard', 'pyre_blood_pact', 'pyre_ashen_cleave', 'pyre_molten_heart', 'pyre_scorch', 'pyre_bloodletting',
  'fro_frost_shard', 'fro_glacier_guard', 'fro_purify', 'fro_cold_snap', 'fro_ward_of_dawn', 'fro_frozen_aegis', 'fro_judgment', 'fro_ice_mirror', 'fro_hymn',
  'voi_void_bolt', 'voi_warp', 'voi_unravel', 'voi_mirror_sigil', 'voi_phase_step', 'voi_entropy', 'voi_astral_pulse', 'voi_collapse', 'voi_rift_ward',
  'wil_thorn_lash', 'wil_barkskin', 'wil_sprout', 'wil_gale_bolt', 'wil_photosynthesis', 'wil_toxic_bloom', 'wil_storm_seed', 'wil_root_snare', 'wil_verdant_surge',
]);

export const NEUTRAL_POOL = CARDS.filter((c) => c.class === 'neutral' && !c.curse && !STARTER_CARD_IDS.has(c.id)).map((c) => c.id);
export const CURSE_IDS = CARDS.filter((c) => c.curse).map((c) => c.id);

export function cardDef(id, custom = null) {
  if (custom) return custom;
  return CARD_BY_ID.get(id) ?? CARD_BY_ID.get('neu_strike');
}

export function classPool(classId) {
  return CARDS.filter((c) => c.class === classId && !STARTER_CARD_IDS.has(c.id)).map((c) => c.id);
}

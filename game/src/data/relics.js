// Persistent run modifiers. Each hook id is handled by engine/combat.js at a
// named moment; a relic with no matching hook is inert and is never shipped.
export const RELICS = [
  { id: 'ember_crown', name: 'Crown of the Cinder King', rarity: 'common', hook: 'emberCrown', lore: 'A molten circlet that still remembers a kingdom.', desc: 'The first Fire resonance each combat applies 3 Burn to ALL enemies.' },
  { id: 'broken_hourglass', name: 'The Broken Hourglass', rarity: 'common', hook: 'brokenHourglass', lore: 'One grain of sand refuses to fall.', desc: 'Retain the leftmost card you would discard at the end of each turn.' },
  { id: 'eye_unwritten', name: 'Eye of the Unwritten God', rarity: 'rare', hook: 'eyeUnwritten', lore: 'It blinks when you do.', desc: 'Every 4th turn gain 1 Energy, then 1 Corruption.' },
  { id: 'frozen_heart', name: 'Frozen Heart', rarity: 'common', hook: 'frozenHeart', lore: 'Beating once every hundred years is enough.', desc: 'The first HP loss each combat is reduced by 5.' },
  { id: 'thorned_chalice', name: 'Thorned Chalice', rarity: 'common', hook: 'thornedChalice', lore: 'Every kindness has a stem.', desc: 'Whenever you heal, gain 2 Thorns.' },
  { id: 'infinite_prism', name: 'The Infinite Prism', rarity: 'rare', hook: 'infinitePrism', lore: 'A colour that has not been named yet.', desc: 'At the start of combat, one random card in your deck changes elemental identity.' },
  { id: 'dead_star', name: 'Memory of a Dead Star', rarity: 'rare', hook: 'deadStar', lore: 'Light arrives after the star is gone.', desc: 'The first three-element resonance each combat deals 8 bonus damage to ALL enemies.' },
  { id: 'hollow_crown', name: 'The Hollow Crown', rarity: 'uncommon', hook: 'hollowCrown', lore: 'Heavy is the head that is not there.', desc: 'Your summons gain 5 HP when summoned into an empty lane.' },
  { id: 'resonant_lens', name: 'Resonant Lens', rarity: 'uncommon', hook: 'resonantLens', lore: 'Every echo looks larger through it.', desc: 'Resonance damage and Block are increased by 15%.' },
  { id: 'chain_link', name: 'The Ninth Link', rarity: 'uncommon', hook: 'chainLink', lore: 'The chain was supposed to end at eight.', desc: 'Echo Chain capacity +2.' },
  { id: 'bloodstone', name: 'Bloodstone', rarity: 'uncommon', hook: 'bloodstone', lore: 'Warm even when the hand is cold.', desc: 'While below half HP, gain 2 Strength at the start of your turn.' },
  { id: 'phoenix_feather', name: 'Phoenix Feather', rarity: 'rare', hook: 'phoenixFeather', lore: 'Not a promise of return. A stubbornness.', desc: 'The first time you would die each run, revive at 25% HP. Then this relic breaks.' },
  { id: 'merchant_coin', name: 'Merchant Coin', rarity: 'common', hook: 'merchantCoin', lore: 'It always lands on its edge.', desc: 'Gain 50 Gold now and 25% lower merchant prices.' },
  { id: 'void_anchor', name: 'Void Anchor', rarity: 'uncommon', hook: 'voidAnchor', lore: 'Holds nothing in place very well.', desc: 'Start each combat with 5 Ward.' },
  { id: 'storm_bottle', name: 'Bottled Storm', rarity: 'uncommon', hook: 'stormBottle', lore: 'Do not open indoors.', desc: 'The first Storm card each turn grants 1 Energy.' },
  { id: 'nature_idol', name: 'Idol of the First Root', rarity: 'uncommon', hook: 'natureIdol', lore: 'Older than the forest it grew.', desc: 'The first Poison you apply each turn applies 2 more.' },
  { id: 'frost_sigil', name: 'Frost Sigil', rarity: 'uncommon', hook: 'frostSigil', lore: 'Its edge is always facing you.', desc: 'The first Frost card each turn grants 3 Block.' },
  { id: 'holy_grail', name: 'The Quiet Grail', rarity: 'common', hook: 'holyGrail', lore: 'Empty, and somehow full.', desc: 'Rest sites heal 10 additional HP.' },
  { id: 'arcane_codex', name: 'Arcane Codex', rarity: 'common', hook: 'arcaneCodex', lore: 'Page 1 is missing. So is the last page.', desc: 'Draw 1 additional card on the first turn of each combat.' },
  { id: 'sacrificial_dagger', name: 'Sacrificial Dagger', rarity: 'uncommon', hook: 'sacrificialDagger', lore: 'The handle is warmer than the blade.', desc: 'Gain 1 Energy on the first turn of each combat. Lose 3 HP.' },
  { id: 'glass_heart', name: 'Glass Heart', rarity: 'rare', hook: 'glassHeart', lore: 'Beautiful. Loud when it matters.', desc: '+1 Energy each turn, but -10 maximum HP.' },
  { id: 'echo_charm', name: 'Echo Charm', rarity: 'rare', hook: 'echoCharm', lore: 'A word that keeps saying itself.', desc: 'The first card each combat adds 2 Echoes instead of 1.' },
  { id: 'crown_of_thorns', name: 'Crown of Thorns', rarity: 'uncommon', hook: 'crownOfThorns', lore: 'A ruler is just a target with jewellery.', desc: 'Gain 3 Thorns at the start of each combat.' },
  { id: 'chrono_shard', name: 'Chrono Shard', rarity: 'rare', hook: 'chronoShard', lore: 'A second that got loose.', desc: 'At the start of each combat, gain 1 Energy and draw 1 card.' },
  { id: 'weaver_needle', name: 'The Weaver\'s Needle', rarity: 'common', hook: 'weaverNeedle', lore: 'It sews seams in things that were never cut.', desc: 'Card rewards offer 1 additional choice.' },
  { id: 'shattered_compass', name: 'Shattered Compass', rarity: 'common', hook: 'shatteredCompass', lore: 'It points to what you have lost.', desc: 'Elite encounters grant 25 additional Gold.' },
];

export const RELIC_BY_ID = new Map(RELICS.map((r) => [r.id, r]));
export const RELIC_POOL = RELICS.map((r) => r.id);

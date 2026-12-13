// Branching events. Outcomes are declarative operations the run layer executes.
export const EVENTS = [
  {
    id: 'mirror-without-reflection',
    name: 'The Mirror Without a Reflection',
    art: 'mirror',
    text: 'A tall mirror stands in the ash. It shows the room behind you, but not you. Your strongest card is lying on the glass, face up, as if it had been dropped there.',
    choices: [
      { label: 'Accept the copy', hint: 'Gain a corrupted copy of your strongest card', outcomes: [{ op: 'copyStrongest', corrupt: true }] },
      { label: 'Pay the mirror 40 gold', hint: 'Gain a purified copy', require: { gold: 40 }, outcomes: [{ op: 'loseGold', amount: 40 }, { op: 'copyStrongest', corrupt: false }] },
      { label: 'Break the mirror', hint: 'Fight an elite enemy for a rare relic', outcomes: [{ op: 'fightElite', reward: 'rareRelic' }] },
      { label: 'Walk away', hint: 'Nothing happens', outcomes: [] },
    ],
  },
  {
    id: 'forgotten-god',
    name: 'A God With No Name Left',
    art: 'idol',
    text: 'A stone god kneels in a clearing, its face worn smooth. It opens a palm. In the palm is a small, warm relic and a very old debt.',
    choices: [
      { label: 'Take the relic', hint: 'Gain a relic and a curse', outcomes: [{ op: 'gainRelic', rarity: 'rare' }, { op: 'gainCurse' }] },
      { label: 'Pray', hint: 'Heal 20 HP', outcomes: [{ op: 'heal', amount: 20 }] },
      { label: 'Sacrifice 8 max HP', hint: 'Gain 2 random relics', outcomes: [{ op: 'maxHp', amount: -8 }, { op: 'gainRelic' }, { op: 'gainRelic' }] },
    ],
  },
  {
    id: 'dying-traveler',
    name: 'The Traveler Who Remembered Forward',
    art: 'traveler',
    text: 'A traveler lies against a broken signpost, breathing in reverse. "I have already been where you are going," they say. "I did not care for it."',
    choices: [
      { label: 'Help them', hint: 'Lose 5 HP, gain 35 gold and a card', outcomes: [{ op: 'damage', amount: 5 }, { op: 'gainGold', amount: 35 }, { op: 'gainCard', count: 1 }] },
      { label: 'Take their pack', hint: 'Gain 60 gold and a curse', outcomes: [{ op: 'gainGold', amount: 60 }, { op: 'gainCurse' }] },
      { label: 'Listen', hint: 'Upgrade a random card', outcomes: [{ op: 'upgradeRandom' }] },
      { label: 'Leave', hint: 'Nothing happens', outcomes: [] },
    ],
  },
  {
    id: 'time-loop',
    name: 'A Room You Have Already Left',
    art: 'hourglass',
    text: 'You enter a room. You are already inside it, leaving. On the table is a card you have not drawn yet, and a note: DO NOT TAKE IT TWICE.',
    choices: [
      { label: 'Take the card once', hint: 'Duplicate a random card', outcomes: [{ op: 'duplicateRandom' }] },
      { label: 'Take it twice', hint: 'Duplicate two cards, lose 10 HP', outcomes: [{ op: 'duplicateRandom' }, { op: 'duplicateRandom' }, { op: 'damage', amount: 10 }] },
      { label: 'Leave the room before you entered', hint: 'Gain 25 gold', outcomes: [{ op: 'gainGold', amount: 25 }] },
    ],
  },
  {
    id: 'living-card',
    name: 'The Card That Was Breathing',
    art: 'card',
    text: 'A card lies on the path, pulsing like a small animal. Its illustration is of a hand reaching out. The hand is yours.',
    choices: [
      { label: 'Feed it 6 HP', hint: 'A random card gains a mutation', outcomes: [{ op: 'damage', amount: 6 }, { op: 'mutateRandom' }] },
      { label: 'Feed it a card', hint: 'Fuse two random cards', outcomes: [{ op: 'fuseRandom' }] },
      { label: 'Put it out of its misery', hint: 'Gain 30 gold', outcomes: [{ op: 'gainGold', amount: 30 }] },
    ],
  },
  {
    id: 'hidden-temple',
    name: 'The Temple Under the Temple',
    art: 'temple',
    text: 'Beneath the ruin is another ruin, and beneath that, a door with your name on it. The name is spelled slightly wrong.',
    choices: [
      { label: 'Open the door', hint: 'Gain a random relic, but take 8 damage', outcomes: [{ op: 'gainRelic' }, { op: 'damage', amount: 8 }] },
      { label: 'Leave an offering', hint: 'Pay 50 gold to upgrade 2 random cards', require: { gold: 50 }, outcomes: [{ op: 'loseGold', amount: 50 }, { op: 'upgradeRandom' }, { op: 'upgradeRandom' }] },
      { label: 'Walk around it', hint: 'Heal 10 HP', outcomes: [{ op: 'heal', amount: 10 }] },
    ],
  },
  {
    id: 'realm-anomaly',
    name: 'A Tear in the Rule',
    art: 'rift',
    text: 'A vertical wound in the air shows a different version of this road: greener, then colder, then gone. Something small falls out of it and lands at your feet.',
    choices: [
      { label: 'Reach through', hint: 'Transform a random card', outcomes: [{ op: 'transformRandom' }] },
      { label: 'Catch the falling thing', hint: 'Gain a random rare card', outcomes: [{ op: 'gainCard', rarity: 'rare', count: 1 }] },
      { label: 'Seal the tear', hint: 'Gain 20 gold and 5 max HP', outcomes: [{ op: 'gainGold', amount: 20 }, { op: 'maxHp', amount: 5 }] },
    ],
  },
  {
    id: 'cursed-artifact',
    name: 'The Artifact That Chose You',
    art: 'artifact',
    text: 'A black lacquer box sits open on a pedestal. Inside, a relic hums your name. The box has teeth along its hinge, but they are very small teeth.',
    choices: [
      { label: 'Take the relic', hint: 'Gain a relic and a curse', outcomes: [{ op: 'gainRelic', rarity: 'uncommon' }, { op: 'gainCurse' }] },
      { label: 'Purify the box for 45 gold', hint: 'Gain the relic without the curse', require: { gold: 45 }, outcomes: [{ op: 'loseGold', amount: 45 }, { op: 'gainRelic', rarity: 'uncommon' }] },
      { label: 'Close the box', hint: 'Nothing happens', outcomes: [] },
    ],
  },
  {
    id: 'greed-shrine',
    name: 'The Shrine of Reasonable Prices',
    art: 'shrine',
    text: 'A merchant-shaped stone holds out two scales. One asks for blood. The other asks for gold. Both are smiling.',
    choices: [
      { label: 'Pay 8 HP', hint: 'Gain a random rare card', outcomes: [{ op: 'damage', amount: 8 }, { op: 'gainCard', rarity: 'rare', count: 1 }] },
      { label: 'Pay 70 gold', hint: 'Gain a random relic', require: { gold: 70 }, outcomes: [{ op: 'loseGold', amount: 70 }, { op: 'gainRelic' }] },
      { label: 'Pay nothing', hint: 'Gain 15 gold from the offering bowl', outcomes: [{ op: 'gainGold', amount: 15 }] },
    ],
  },
  {
    id: 'echo-well',
    name: 'The Well That Answers',
    art: 'well',
    text: 'A well with no water. When you speak into it, your voice comes back a little later, a little wiser, and slightly older than you.',
    choices: [
      { label: 'Drop a card in', hint: 'Remove a random card', outcomes: [{ op: 'removeRandom' }] },
      { label: 'Ask for a secret', hint: 'Discover a resonance and gain 15 gold', outcomes: [{ op: 'discoverResonance' }, { op: 'gainGold', amount: 15 }] },
      { label: 'Ask for nothing', hint: 'Heal 12 HP', outcomes: [{ op: 'heal', amount: 12 }] },
    ],
  },
];

export const EVENT_BY_ID = new Map(EVENTS.map((e) => [e.id, e]));

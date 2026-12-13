# Architecture

Echobound is a dependency-free browser game: static HTML, CSS and ES modules, with no build step and no network access at runtime.

```
game/index.html              the entry document
game/src/main.js             app state, navigation, input, ambient canvas
game/src/style.css           the whole visual system
game/src/audio.js            procedural Web Audio music and SFX
game/src/rng.js              seeded mulberry32 + visual-only RNG
game/src/data/               content databases (cards, classes, enemies, realms, relics, events, resonance, elements)
game/src/engine/cards.js     card instances, evolution, fusion, mutations, text
game/src/engine/combat.js    turn pipeline, effects, statuses, lanes, AI intents, relics, resonance
game/src/engine/run.js       maps, encounters, rewards, merchants, rest, forge, events, shrine, save/load
game/src/engine/save.js      versioned settings and codex storage
game/src/ui/art.js          procedural SVG card/enemy/class/icon art
game/src/ui/dom.js          shared rendering helpers
game/src/ui/screens.js      non-combat screens
game/src/ui/combat.js       battlefield, hand, Echo Timeline, targeting, event feedback
game/src/ui/menus.js        codex, settings, how-to, credits, pause, evolution tree
```

## Core loop

`run.js` owns the run: HP, gold, deck instances, relics, map, act and metrics. Entering a map node either opens a screen or prepares an encounter. `createCombat` builds a serialisable combat state from the run, drawing combat copies of the deck so temporary costs and cards never corrupt the real deck. When combat ends, `finishCombat` commits experience, metrics, gold and rewards back to the run.

## Determinism

- One seeded `RNG` for the run (map, encounters, rewards, shops, events).
- Each combat gets its own seed drawn from the run RNG, stored as a number in the combat state.
- Rendering never consumes gameplay RNG. Visual variation (star fields, particle phases, audio noise) uses separate sources.
- Card, map and reward choices are pure functions of state plus RNG state, so the same seed and choices reproduce a run.
- Runs save as plain JSON (`echobound.run.v1`), including mid-combat state, with a version check and corruption fallback.

## The action pipeline

A card play validates phase, energy and target, pays the cost, resolves its effects in order, applies statuses and relic triggers, appends Echoes, resolves the longest matching resonance (with a one-card hold for growable two-Echo patterns), checks deaths and victory/defeat, then updates UI. The engine resolves synchronously; the UI animates the recorded event log afterwards, so gameplay numbers never depend on animation completion.

## Bounded systems

- Echo Chain capacity is capped (8, or 10 with a relic); resonance effects never generate new Echoes; the chain resolver has a hard guard.
- Per-card experience per combat is capped.
- Rewrite, duplication and free-card effects produce temporary, exhausting copies.
- Enemies gain Reality Pressure after turn 9, so stun or turtle loops have a cost.
- Every procedural map is validated by tests across many seeds.

## Testing

Development tools live outside `game/`:

```sh
node tools/enginetest.mjs   # maps, every card, enemy, relic, status, fusion, evolution, serialisation
node tools/simulate.mjs 2  # full runs with five agent strategies
node tools/smoke.mjs       # browser boot and first combat
node tools/autorun.mjs     # complete browser run through the real UI
node tools/systemtest.mjs  # evolution, forge, merchant, save/continue, defeat
node tools/layout.mjs       # 1280x720 and 1920x1080 overflow audit
node tools/capture.mjs     # real competition screenshots from a full run
```

The browser tools use a local Chrome through the DevTools protocol; the game itself has no such dependency.

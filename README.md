# ECHOBOUND: THE SHATTERED REALMS

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/boranacu/echobound/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/boranacu/echobound/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

*Every card remembers. Every choice fractures reality.*

Bounty page: <https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600>

An original roguelike deckbuilder for the desktop browser. You are a Reality Weaver crossing four broken realms, building a living deck, chaining elemental Echoes into Resonances, evolving and fusing cards, and finally facing the Unwritten God.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network. `game/index.html` is the whole game and runs from static files.

## Hand in

```sh
node main.ts
# writes /output/game, /output/screenshots and /output/dossier.json
# locally, choose a writable directory: MAKEFUN_OUTPUT_DIR=out node main.ts
# (PowerShell: $env:MAKEFUN_OUTPUT_DIR='out'; node main.ts)
```

`main.ts` copies the playable files and the real screenshots and writes a `makefun/dossier/v1` dossier with the unchanged kit library in `vendor/makefun-game.ts`.

## The idea

- **Echo Chain:** every card leaves an elemental Echo. Card order decides which of 45 Resonance recipes fire. Two-echo patterns that can grow into a three-echo pattern are held for one card, with a release button.
- **Living cards:** instances gain experience from real play, resonance participation and victories, then branch into evolutions with trade-offs.
- **Reality Forge:** fuse two cards into a hybrid. Known recipes produce named cards; other pairs are assembled from validated effect templates and may surface a mutation.
- **Three-lane tactics:** melee needs your lane, intents show their lanes, and one free reposition per turn keeps positioning meaningful without becoming a grid puzzle.
- **Four Realms, four rules:** spreading embers, frozen pages, living roots, and a cosmic law that rotates every three turns.
- **Adaptive nemesis:** bosses read the run's metrics (poison, summons, block, burst, resonance, healing) and announce bounded counterplay before combat.

## Structure

```
game/index.html          entry
game/src/main.js         app state, navigation, ambient canvas
game/src/engine/         combat, cards, run, save
game/src/data/           cards, classes, enemies, realms, relics, events, resonance
game/src/ui/             screens, combat UI, menus, procedural SVG art
game/src/audio.js        procedural Web Audio
main.ts                  hand-in program (Node 22)
vendor/makefun-game.ts   unchanged kit library
```

MIT licensed. All art is procedural SVG made by the game's own code; all audio is Web Audio synthesis; no third-party assets are used.

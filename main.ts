// Echobound: The Shattered Realms - hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output (or $MAKEFUN_OUTPUT_DIR)
// and writes /output/dossier.json with buildDossier from the unchanged kit library
// ./vendor/makefun-game.ts. No network, no build step, no dependencies.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  // The scorer's own caps: only text_max_bytes shapes the dossier text; the rest
  // refuse an entry the scorer would refuse anyway.
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };

  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.error(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused (${err.limit ?? 'unknown'}): ${err.message}`);
  } else {
    console.error(`main.ts: fatal: ${err && err.message ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}

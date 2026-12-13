// Capture the genuine 3-4 competition screenshots from a full automated run:
// the Act IV boss battle, the Shattered Realms map, a Living Card evolution, and
// the final run summary. Every image is a real render of the game's own DOM.
import { Cdp, sleep } from './cdp.mjs';
import { statSync, mkdirSync } from 'node:fs';

const W = Number(process.env.SHOT_W ?? 1600);
const H = Number(process.env.SHOT_H ?? 900);
const QUALITY = Number(process.env.SHOT_Q ?? 88);
const MAX_BYTES = 262144;
mkdirSync('screenshots', { recursive: true });

const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: W, height: H });
const captured = { boss: false, map: false, evolution: false, victory: false };

async function shot(name) {
  // Try the requested quality, then step down until the dossier's 256 KiB cap is met.
  for (const q of [QUALITY, 80, 70, 60, 50]) {
    const path = `screenshots/${name}.jpg`;
    await cdp.shot(path, { format: 'jpeg', quality: q });
    const bytes = statSync(path).size;
    if (bytes <= MAX_BYTES) { console.log(`captured ${path} (${bytes} bytes, q${q})`); return path; }
  }
  console.log(`WARNING: ${name} could not be squeezed under ${MAX_BYTES} bytes`);
  return null;
}

try {
  await cdp.waitFor('.title-screen');
  await cdp.eval(`(async () => {
    const app = window.__ECHO__;
    app.ui.selectedClass = 'frostwarden';
    app.ui.difficulty = 'woven';
    app.ui.seed = 'ECHOBOUND-SHOT-1';
    app.beginRun();
    app.run.tutorial = false;
    app.render();
  })()`);
  await sleep(200);

  await cdp.eval(`window.__AUTO = {
    click(sel) { const el = document.querySelector(sel); if (!el) return false; if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; },
    state() {
      const app = window.__ECHO__, run = app.run, c = app.combat;
      return {
        screen: run ? run.screen : app.screen,
        act: run?.act, hp: run?.hp, maxHp: run?.maxHp,
        combat: c ? { kind: c.kind, phase: c.phase, turn: c.turn, chain: c.chain.length, held: !!c.held, hand: c.hand.length, enemies: c.enemies.filter((e) => e.hp > 0).length, boss: c.enemies.some((e) => e.boss) } : null,
        summary: run?.summary ? { victory: run.summary.victory } : null,
        ready: run?.deck ? run.deck.filter((x) => x.stage < 2 && x.xp >= (x.stage === 0 ? 6 : 16)).map((x) => x.uid) : [],
        mapBossAvailable: !!document.querySelector('.map-node.boss.available'),
      };
    },
    step() {
      const app = window.__ECHO__, run = app.run;
      if (!run) return this.state();
      if (run.screen === 'summary') return this.state();
      if (run.pendingEncounter) { app.afterNodeEnter(); return this.state(); }
      if (run.screen === 'map') {
        const nodes = [...document.querySelectorAll('[data-action="enter-node"]')];
        if (!nodes.length) return this.state();
        const pick = nodes.find((n) => n.classList.contains('rest') && run.hp < run.maxHp * 0.5) ?? nodes[Math.floor(nodes.length / 2)];
        pick.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return this.state();
      }
      if (run.screen === 'combat') {
        const c = app.combat;
        if (!c || c.phase !== 'player') return this.state();
        if (app.ui.selectedCardUid) {
          const t = document.querySelector('.enemy-card.targetable, .lane-targetable');
          if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          return this.state();
        }
        const ability = document.querySelector('[data-action="use-ability"]:not(:disabled)');
        if (ability) { ability.click(); return this.state(); }
        const card = document.querySelector('.hand-slot .card:not(.disabled)');
        if (card) {
          card.click();
          const t = document.querySelector('.enemy-card.targetable, .lane-targetable');
          if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          return this.state();
        }
        this.click('[data-action="end-turn"]');
        return this.state();
      }
      if (run.screen === 'reward') { this.click('[data-action="claim-card"]') || this.click('[data-action="claim-skip"]'); return this.state(); }
      if (run.screen === 'merchant') { this.click('[data-action="leave-node"]'); return this.state(); }
      if (run.screen === 'rest') { this.click('[data-action="rest-heal"]'); return this.state(); }
      if (run.screen === 'forge') { this.click('[data-action="leave-node"]'); return this.state(); }
      if (run.screen === 'event') { const ch = document.querySelector('[data-action="event-choice"]:not(:disabled)'); if (ch) ch.click(); else this.click('[data-action="leave-node"]'); return this.state(); }
      if (run.screen === 'treasure') { this.click('[data-action="take-treasure"]') || this.click('[data-action="leave-node"]'); return this.state(); }
      if (run.screen === 'shrine') { const b = document.querySelector('[data-action="shrine-choice"]:not(:disabled)'); if (b) b.click(); else this.click('[data-action="leave-node"]'); return this.state(); }
      return this.state();
    },
    setupBoss() {
      const app = window.__ECHO__, c = app.combat;
      if (!c) return this.state();
      c.autoHold = true;
      // Move toward the lane holding the guardian if we have a free move.
      const boss = c.enemies.find((e) => e.boss && e.hp > 0);
      if (boss && !c.player.freeMoveUsed && Math.abs(boss.lane - c.player.lane) === 1) {
        const btn = document.querySelector('[data-action="move-lane"][data-lane="' + boss.lane + '"]:not(:disabled)');
        if (btn) btn.click();
      }
      for (let i = 0; i < 3 && c.phase === 'player'; i++) {
        const ability = document.querySelector('[data-action="use-ability"]:not(:disabled)');
        if (ability) { ability.click(); continue; }
        const card = document.querySelector('.hand-slot .card:not(.disabled)');
        if (!card) break;
        card.click();
        const t = document.querySelector('.enemy-card.targetable, .lane-targetable');
        if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
      return this.state();
    }
  }`);

  let lastScreen = null;
  for (let i = 0; i < 900; i++) {
    const s = await cdp.eval('window.__AUTO.step()');
    if (s.screen !== lastScreen) { console.log(`step ${i}: ${s.screen} act ${s.act} hp ${s.hp}`); lastScreen = s.screen; }

    if (!captured.map && s.act === 4 && s.screen === 'map' && s.mapBossAvailable) {
      await sleep(150);
      await shot('2-map');
      captured.map = true;
    }
    if (!captured.evolution && s.ready?.length && (s.screen === 'map' || s.screen === 'reward')) {
      await cdp.eval(`window.__ECHO__.openEvolution(window.__ECHO__.run.deck.find((c) => c.uid === ${JSON.stringify(s.ready[0])}).uid)`);
      await sleep(250);
      await shot('3-evolution');
      captured.evolution = true;
      await cdp.eval(`document.querySelector('[data-action="close-modal"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    }
    if (!captured.boss && s.combat?.boss && s.act === 4 && s.combat.phase === 'player') {
      const after = await cdp.eval('window.__AUTO.setupBoss()');
      await sleep(1900); // let resonance banners finish; the chain and board stay
      await shot('1-boss');
      captured.boss = true;
      console.log('boss setup', JSON.stringify(after.combat));
    }
    if (s.screen === 'summary') {
      await sleep(300);
      if (!captured.victory) { await shot('4-victory'); captured.victory = true; }
      break;
    }
    if (s.combat && s.combat.phase !== 'player') await sleep(1050);
    else await sleep(4);
  }
  console.log('captured:', captured);
  console.log('errors:', JSON.stringify(cdp.errors(), null, 2));
} finally {
  await cdp.close();
}

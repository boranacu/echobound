// Automated end-to-end playtest through the real UI, driven by the exposed
// window.__ECHO__ debug hook. Reports screens reached, errors and the summary.
import { Cdp, sleep } from './cdp.mjs';

const classId = process.argv[2] ?? 'pyreborn';
const difficulty = process.argv[3] ?? 'woven';

const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: 1280, height: 720 });
try {
  await cdp.waitFor('.title-screen');
  const report = await cdp.eval(`(async () => {
    const app = window.__ECHO__;
    const log = [];
    const click = (sel) => { const el = document.querySelector(sel); if (!el) return false; if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
    const clickAny = (...sels) => { for (const s of sels) if (click(s)) return s; return null; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const seen = new Set();
    click('[data-action="new-run"]');
    await wait(20);
    click('[data-action="select-class"][data-class="${classId}"]');
    click('[data-action="select-difficulty"][data-difficulty="${difficulty}"]');
    click('[data-action="begin-run"]');
    await wait(30);
    let guard = 0;
    while (guard++ < 600) {
      const run = app.run;
      if (!run) { log.push('no run'); break; }
      seen.add(run.screen);
      if (run.screen === 'summary') break;
      if (run.screen === 'map') {
        const nodes = [...document.querySelectorAll('[data-action="enter-node"]')];
        if (!nodes.length) { log.push('map: no available nodes'); break; }
        // Prefer non-combat nodes early to exercise every screen, then any.
        const pick = nodes.find((n) => { const t = n.className.baseVal ?? n.className; return String(t).includes('event') || String(t).includes('forge') || String(t).includes('treasure') || String(t).includes('rest') || String(t).includes('merchant'); }) ?? nodes[Math.floor(nodes.length / 2)];
        pick.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await wait(15);
      } else if (run.screen === 'combat') {
        let turns = 0;
        while (app.combat && app.combat.phase === 'player' && turns++ < 60) {
          let plays = 0;
          while (plays++ < 10) {
            const card = document.querySelector('.hand-slot .card:not(.disabled)');
            if (!card) break;
            card.click();
            const target = document.querySelector('.enemy-card.targetable') || document.querySelector('.lane-targetable');
            if (target) target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            await wait(2);
            if (!document.querySelector('.combat-shell')) break;
          }
          click('[data-action="end-turn"]');
          await wait(5);
        }
        // Let the victory/defeat transition timer finish.
        await wait(1100);
      } else if (run.screen === 'reward') {
        clickAny('[data-action="claim-card"]', '[data-action="claim-skip"]');
        await wait(20);
      } else if (run.screen === 'merchant') {
        click('[data-action="leave-node"]'); await wait(10);
      } else if (run.screen === 'rest') {
        clickAny('[data-action="rest-heal"]', '[data-action="leave-node"]'); await wait(10);
      } else if (run.screen === 'forge') {
        click('[data-action="leave-node"]'); await wait(10);
      } else if (run.screen === 'event') {
        const choice = document.querySelector('[data-action="event-choice"]:not(:disabled)');
        if (choice) choice.click(); else click('[data-action="leave-node"]');
        await wait(10);
      } else if (run.screen === 'treasure') {
        clickAny('[data-action="take-treasure"]', '[data-action="leave-node"]');
        await wait(10);
      } else if (run.screen === 'shrine') {
        clickAny('[data-action="shrine-choice"]:not(:disabled)', '[data-action="leave-node"]');
        await wait(10);
      } else {
        log.push('unknown screen: ' + run.screen);
        break;
      }
    }
    return {
      guard,
      screens: [...seen],
      finalScreen: app.run?.screen ?? null,
      act: app.run?.act ?? null,
      hp: app.run?.hp ?? null,
      summary: app.run?.summary ? { victory: app.run.summary.victory, actReached: app.run.summary.actReached, enemies: app.run.summary.enemiesDefeated, bosses: app.run.summary.bossesDefeated, evolved: app.run.summary.cardsEvolved, fused: app.run.summary.cardsFused } : null,
      log,
    };
  })()`);
  console.log(JSON.stringify(report, null, 2));
  console.log('console errors:', JSON.stringify(cdp.errors(), null, 2));
} finally {
  await cdp.close();
}

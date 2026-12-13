// Layout audit at the two required desktop resolutions. Catches overflow,
// cards spilling out of their frames, and controls below the fold.
import { Cdp } from './cdp.mjs';

const sizes = [[1280, 720], [1920, 1080]];
for (const [width, height] of sizes) {
  const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width, height });
  try {
    await cdp.waitFor('.title-screen');
    const report = await cdp.eval(`(async () => {
      const app = window.__ECHO__;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const click = (sel) => { const el = document.querySelector(sel); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
      const out = {};
      const measure = (name) => {
        const vw = innerWidth, vh = innerHeight;
        const doc = document.documentElement;
        const cards = [...document.querySelectorAll('.card')].map((c) => {
          const r = c.getBoundingClientRect();
          const text = c.querySelector('.card-text');
          const tr = text?.getBoundingClientRect();
          const body = c.querySelector('.card-body');
          const br = body?.getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height), overflowText: !!(tr && br && tr.bottom > br.bottom + 3), clippedText: text ? text.scrollHeight > text.clientHeight + 3 : false };
        });
        const hand = [...document.querySelectorAll('.hand-slot')].map((h) => h.getBoundingClientRect());
        const bottom = document.querySelector('.combat-bottom')?.getBoundingClientRect();
        out[name] = {
          vw, vh, scrollW: doc.scrollWidth, scrollH: doc.scrollHeight,
          horizontalOverflow: doc.scrollWidth > vw + 2,
          combatBottomBelowFold: bottom ? Math.round(bottom.bottom) > vh + 2 : null,
          handOutside: hand.length ? (Math.round(Math.min(...hand.map((r) => r.left))) < 0 || Math.round(Math.max(...hand.map((r) => r.right))) > vw) : null,
          cards: cards.length, cardSizes: cards.slice(0, 4), badCards: cards.filter((c) => c.overflowText || c.clippedText).length,
        };
      };
      measure('title');
      click('[data-action="new-run"]'); await wait(20);
      measure('class');
      click('[data-action="select-class"][data-class="pyreborn"]');
      click('[data-action="begin-run"]'); await wait(30);
      measure('map');
      document.querySelector('[data-action="enter-node"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wait(40);
      measure('combat');
      app.run.deck[0].xp = 30; app.render(); app.openEvolution(app.run.deck[0].uid); await wait(20);
      measure('evolution');
      click('[data-action="close-modal"]'); await wait(10);
      app.goTitle(); await wait(10);
      click('[data-action="open-codex"]'); await wait(10);
      measure('codex');
      click('[data-action="close-meta"]'); await wait(10);
      click('[data-action="open-howto"]'); await wait(10);
      measure('howto');
      click('[data-action="close-meta"]'); await wait(10);
      return out;
    })()`);
    console.log(`\n=== ${width}x${height} ===`);
    for (const [name, m] of Object.entries(report)) {
      const flags = [m.horizontalOverflow ? 'H-OVERFLOW' : '', m.combatBottomBelowFold ? 'BELOW-FOLD' : '', m.handOutside ? 'HAND-OUTSIDE' : '', m.badCards ? `${m.badCards} BAD-CARDS` : ''].filter(Boolean);
      console.log(`${name.padEnd(10)} scroll ${m.scrollW}x${m.scrollH} cards ${m.cards} ${flags.join(' ') || 'ok'}`, m.cardSizes?.map((c) => `${c.w}x${c.h}`).join(' '));
    }
  } finally { await cdp.close(); }
}

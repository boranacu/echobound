// UI-level system test: evolution tree, forge fusion, merchant, save/continue
// (outside and inside combat), defeat summary, codex and settings.
import { Cdp } from './cdp.mjs';

const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: 1280, height: 720 });
try {
  await cdp.waitFor('.title-screen');
  const report = await cdp.eval(`(async () => {
    const app = window.__ECHO__;
    const out = [];
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (sel) => { const el = document.querySelector(sel); if (!el) return false; if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
    click('[data-action="new-run"]'); await wait(20);
    click('[data-action="select-class"][data-class="voidarchitect"]');
    click('[data-action="begin-run"]'); await wait(30);
    out.push(['map rendered', !!document.querySelector('.map-screen')]);

    // Evolution: first and second branch
    const card = app.run.deck[0];
    card.xp = 30; app.render();
    app.openEvolution(card.uid); await wait(10);
    out.push(['evolution modal', !!document.querySelector('.evo-node'), 'branches', document.querySelectorAll('.evo-node').length]);
    document.querySelector('.evo-node').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(10);
    out.push(['after evolution', card.stage, card.evoPath ?? 'ascended']);
    card.xp = 99;
    app.openEvolution(card.uid); await wait(10);
    out.push(['second evolution nodes', document.querySelectorAll('.evo-node').length]);
    document.querySelector('.evo-node')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(10);
    out.push(['after ascension', card.stage, card.ascended]);
    try { JSON.stringify(app.run); out.push(['run serialises after evolution', true]); } catch (err) { out.push(['run serialises after evolution', err.message]); }

    // Forge fusion
    app.run.screen = 'forge'; app.run.forge = { used: false }; app.render(); await wait(5);
    document.querySelectorAll('.card-mini')[0]?.click(); await wait(5);
    document.querySelectorAll('.card-mini')[1]?.click(); await wait(10);
    out.push(['fusion preview', !!document.querySelector('.forge-preview .card')]);
    const before = app.run.deck.length;
    click('[data-action="forge-confirm"]'); await wait(10);
    out.push(['fusion result', before, app.run.deck.length, app.run.forge.used]);

    // Merchant
    app.run.screen = 'map'; app.run.position = null; app.run.gold = 1000;
    const node = Object.values(app.run.map.nodes).find((n) => n.row === 1);
    node.type = 'merchant'; app.render(); await wait(5);
    document.querySelector('[data-node="' + node.id + '"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(20);
    out.push(['merchant rendered', !!document.querySelector('.merchant-screen'), 'gold', app.run.gold]);
    const deckBefore = app.run.deck.length;
    click('[data-action="merchant-buy"][data-kind="card"]'); await wait(10);
    out.push(['bought card', app.run.deck.length === deckBefore + 1]);
    click('[data-action="merchant-buy"][data-kind="remove"]'); await wait(10);
    const removeTarget = document.querySelector('[data-action="merchant-choose-card"]');
    out.push(['remove picker', !!removeTarget]);
    removeTarget?.click(); await wait(10);
    click('[data-action="leave-node"]'); await wait(10);

    // Save and continue outside combat
    const seed = app.run.seed, act = app.run.act, deckLen = app.run.deck.length;
    app.save();
    app.run = null; app.combat = null;
    app.continueRun(); await wait(20);
    out.push(['continue outside combat', app.run?.seed === seed, app.run?.act === act, app.run?.deck.length === deckLen]);

    // Enter a combat
    app.run.position = null;
    const cnode = Object.values(app.run.map.nodes).find((n) => n.row === 1);
    cnode.type = 'combat'; app.render(); await wait(5);
    document.querySelector('[data-node="' + cnode.id + '"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(40);
    out.push(['combat rendered', !!document.querySelector('.combat-shell')]);
    document.querySelector('.hand-slot .card:not(.disabled)')?.click(); await wait(5);
    document.querySelector('.enemy-card.targetable, .lane-targetable')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(20);

    // Save and continue inside combat
    app.save();
    const turn = app.combat?.turn, hand = app.combat?.hand.length, hp = app.combat?.player.hp;
    app.run = null; app.combat = null;
    app.continueRun(); await wait(30);
    out.push(['continue inside combat', app.combat?.turn === turn, app.combat?.hand.length === hand, app.combat?.player.hp === hp]);

    // Defeat path
    app.combat.player.hp = 0;
    app.combatFinished(app.combat);
    await wait(1300);
    out.push(['defeat summary', app.run?.screen, app.run?.summary?.victory]);

    // Codex and settings
    app.goTitle(); await wait(10);
    click('[data-action="open-codex"]'); await wait(10);
    out.push(['codex', !!document.querySelector('.codex-screen')]);
    click('[data-action="close-meta"]'); await wait(10);
    click('[data-action="open-settings"]'); await wait(10);
    const slider = document.querySelector('input[data-setting="master"]');
    if (slider) { slider.value = '0.42'; slider.dispatchEvent(new Event('input', { bubbles: true })); }
    out.push(['settings slider', app.settings.master]);
    click('[data-action="close-meta"]'); await wait(10);
    out.push(['back at title', !!document.querySelector('.title-screen')]);
    return out;
  })()`);
  console.log(JSON.stringify(report, null, 2));
  console.log('console errors:', JSON.stringify(cdp.errors(), null, 2));
} finally {
  await cdp.close();
}

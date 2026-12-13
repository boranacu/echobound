import { Cdp } from './cdp.mjs';
const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: 1280, height: 720 });
try {
  await cdp.waitFor('.title-screen');
  const out = await cdp.eval(`(async () => {
    const app = window.__ECHO__; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (sel) => { const el = document.querySelector(sel); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
    const out = {};
    app.beginRun();
    await wait(30);
    const node = Object.values(app.run.map.nodes).find((n) => n.row === 1);
    node.type = 'combat'; app.render(); await wait(10);
    document.querySelector('[data-node="' + node.id + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(40);
    out.combat = !!app.combat;
    app.combat.player.hp = 0;
    app.combatFinished(app.combat);
    await wait(1300);
    out.afterDefeat = [app.run?.screen, app.run?.summary?.victory];
    app.goTitle(); await wait(20);
    out.title = !!document.querySelector('.title-screen');
    click('[data-action="open-codex"]'); await wait(20);
    out.codex = !!document.querySelector('.codex-screen');
    out.metaReturn = app.ui.metaReturn;
    out.closeBtn = !!document.querySelector('[data-action="close-meta"]');
    out.closeClick = click('[data-action="close-meta"]'); await wait(20);
    out.afterClose = app.screen;
    out.backToTitle = !!document.querySelector('.title-screen');
    click('[data-action="open-settings"]'); await wait(20);
    out.settings = !!document.querySelector('.settings-screen');
    const slider = document.querySelector('input[data-setting="master"]');
    out.slider = !!slider;
    if (slider) { slider.value = '0.42'; slider.dispatchEvent(new Event('input', { bubbles: true })); }
    await wait(20);
    out.master = app.settings.master;
    out.sliderValue = slider?.value;
    out.screen = app.screen;
    return out;
  })()`);
  console.log(JSON.stringify(out, null, 2));
  console.log('errors', cdp.errors());
} finally { await cdp.close(); }

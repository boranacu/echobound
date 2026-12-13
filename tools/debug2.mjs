import { Cdp } from './cdp.mjs';
const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: 1280, height: 720 });
try {
  await cdp.waitFor('.title-screen');
  const out = await cdp.eval(`(async () => {
    const app = window.__ECHO__; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (sel) => { const el = document.querySelector(sel); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
    const r = {};
    click('[data-action="open-settings"]'); await wait(20);
    r.screen1 = app.screen; r.metaReturn1 = app.ui.metaReturn;
    const slider = document.querySelector('input[data-setting="master"]');
    r.sliderFound = !!slider; r.before = app.settings.master;
    if (slider) { slider.value = '0.42'; slider.dispatchEvent(new Event('input', { bubbles: true })); }
    await wait(10);
    r.after = app.settings.master;
    r.sliderValue = slider?.value;
    r.closeBtn = !!document.querySelector('[data-action="close-meta"]');
    click('[data-action="close-meta"]'); await wait(20);
    r.screen2 = app.screen; r.metaReturn2 = app.ui.metaReturn;
    r.title = !!document.querySelector('.title-screen');
    return r;
  })()`);
  console.log(JSON.stringify(out, null, 2));
  console.log('errors', cdp.errors());
} finally { await cdp.close(); }

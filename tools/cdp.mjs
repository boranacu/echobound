// Minimal Chrome DevTools Protocol driver for local play-testing and real
// screenshots. Development tool only; the game never loads it.
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = process.env.CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Cdp {
  static async launch({ url = 'http://127.0.0.1:8080/', width = 1280, height = 720 } = {}) {
    const dir = join(process.env.TEMP ?? process.env.TMP ?? '.', `echobound-chrome-${Date.now()}-${Math.floor(Math.random() * 9999)}`);
    mkdirSync(dir, { recursive: true });
    const PORT = 9300 + Math.floor(Math.random() * 500);
    const proc = spawn(CHROME, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, `--window-size=${width},${height}`,
      '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank',
    ], { stdio: 'ignore' });
    let version = null;
    for (let i = 0; i < 120 && !version; i++) {
      try { version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch { await sleep(120); }
    }
    if (!version) throw new Error('Chrome did not start');
    const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    const cdp = new Cdp(ws, proc, dir);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    // Navigate once, but tolerate the target's own about:blank commit racing us.
    let booted = false;
    for (let attempt = 0; attempt < 3 && !booted; attempt++) {
      await cdp.send('Page.navigate', { url });
      for (let i = 0; i < 40; i++) {
        try { if (await cdp.eval('document.readyState === "complete" && !!window.__ECHO__ && (document.querySelector("#screen")?.children.length ?? 0) > 0')) { booted = true; break; } } catch { /* context not ready */ }
        await sleep(150);
      }
    }
    if (!booted) throw new Error('game did not boot');
    return cdp;
  }

  constructor(ws, proc, dir) {
    this.ws = ws; this.proc = proc; this.dir = dir; this.id = 0; this.pending = new Map();
    this.logs = [];
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && this.pending.has(data.id)) { const { resolve, reject } = this.pending.get(data.id); this.pending.delete(data.id); data.error ? reject(new Error(JSON.stringify(data.error))) : resolve(data.result); }
      if (data.method === 'Runtime.consoleAPICalled') this.logs.push({ type: data.params.type, text: data.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
      if (data.method === 'Runtime.exceptionThrown') this.logs.push({ type: 'exception', text: data.params.exceptionDetails.exception?.description ?? data.params.exceptionDetails.text });
      if (data.method === 'Log.entryAdded') this.logs.push({ type: data.params.entry.level, text: data.params.entry.text });
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
    return res.result?.value;
  }
  async click(selector) { return this.eval(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return false; if(typeof el.click==='function') el.click(); else el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); return true;})()`); }
  async text(selector) { return this.eval(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? null`); }
  async waitFor(selector, timeout = 10000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await this.eval(`!!document.querySelector(${JSON.stringify(selector)})`)) return true;
      await sleep(120);
    }
    throw new Error(`Timed out waiting for ${selector}`);
  }
  async shot(path, opts = {}) {
    const res = await this.send('Page.captureScreenshot', { format: opts.format ?? 'png', quality: opts.quality, captureBeyondViewport: !!opts.full, fromSurface: true });
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, Buffer.from(res.data, 'base64'));
    return path;
  }
  async key(key, code = key) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
  }
  async mouse(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  errors() { return this.logs.filter((l) => l.type === 'error' || l.type === 'exception'); }
  async close() {
    try { this.ws.close(); } catch { /* already closed */ }
    try { this.proc.kill(); } catch { /* already gone */ }
    try { spawnSync('taskkill', ['/PID', String(this.proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* no taskkill */ }
    await sleep(400);
    try { if (this.dir) rmSync(this.dir, { recursive: true, force: true }); } catch { /* Chrome may still hold files */ }
  }
}

export { sleep };

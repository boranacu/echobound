import { Cdp, sleep } from './cdp.mjs';
const cdp = await Cdp.launch({ url: 'http://127.0.0.1:8080/', width: 1280, height: 720 });
try {
  await sleep(1200);
  console.log('href', await cdp.eval('location.href'));
  console.log('ready', await cdp.eval('document.readyState'));
  console.log('html', (await cdp.eval('document.documentElement.outerHTML'))?.slice(0, 1200));
  console.log('logs', cdp.logs.slice(0, 20));
} finally { await cdp.close(); }

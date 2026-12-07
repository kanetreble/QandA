// CDP probe driver: node cdp_probe.mjs <wsPort> <url> <width> <height>
// Navigates a fresh tab, emulates the viewport, waits for #probe-result, prints it + console errors.
const [,, port, url, w, h] = process.argv;
const width = +w, height = +h;

const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
const targets = await listRes.json();
let page = targets.find(t => t.type === 'page');
if (!page) {
  const nr = await fetch(`http://127.0.0.1:${port}/json/new?url=about:blank`, {method: 'PUT'});
  page = await nr.json();
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {
  const mid = ++id;
  pending.set(mid, {res, rej});
  ws.send(JSON.stringify({id: mid, method, params}));
});
const errors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const {res, rej} = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push(msg.params.args.map(a => a.value || a.description || '').join(' '));
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  }
};
await new Promise(r => ws.onopen = r);
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: width < 500});
await send('Page.navigate', {url});
// wait for probe result (app.js renders deck, probe runs at 1500ms)
let result = null;
for (let i = 0; i < 40; i++) {
  await new Promise(r => setTimeout(r, 500));
  const r2 = await send('Runtime.evaluate', {
    expression: `(() => { const el = document.getElementById('probe-result'); return el ? el.textContent : null; })()`,
    returnByValue: true
  });
  if (r2.result.value) { result = r2.result.value; break; }
}
console.log(JSON.stringify({url, width, height, probe: result, consoleErrors: errors}, null, 1));
ws.close();
process.exit(0);
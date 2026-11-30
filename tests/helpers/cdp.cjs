// Helper dùng chung cho QA trình duyệt: Chrome headless riêng (profile tạm) + CDP thuần qua WebSocket.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function launchChrome({ port = 9338 } = {}) {
  const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const tmpDir = path.join(root, 'tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const profile = fs.mkdtempSync(path.join(tmpDir, 'chrome-'));
  const browser = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let socket, closed = false;
  const close = async () => {
    if (closed) return; closed = true;
    try { socket?.close(); } catch {}
    browser.kill();
    await wait(300);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  };
  try {
    let target;
    for (let i = 0; i < 80; i++) {
      try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); if (target) break; } catch {}
      await wait(150);
    }
    if (!target) throw new Error('Headless Chrome did not start');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  } catch (error) { await close(); throw error; }
  let serial = 0;
  const pending = new Map(), listeners = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const callbacks = pending.get(message.id); pending.delete(message.id);
      if (callbacks) message.error ? callbacks.reject(new Error(message.error.message || JSON.stringify(message.error))) : callbacks.resolve(message.result);
    } else if (message.method) for (const callback of listeners.get(message.method) || []) callback(message.params);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++serial;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 15000);
    pending.set(id, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const on = (event, callback) => { if (!listeners.has(event)) listeners.set(event, []); listeners.get(event).push(callback); };
  return { send, on, close };
}

async function startServer() {
  const { server } = require(path.join(root, 'server.js'));
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, close: () => new Promise(resolve => { server.close(() => resolve()); server.closeAllConnections?.(); }) };
}

module.exports = { launchChrome, startServer };

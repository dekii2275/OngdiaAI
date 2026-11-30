const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const swPath = path.resolve(__dirname, '../web/service-worker.js');
const swSource = fs.readFileSync(swPath, 'utf8');

function loadSw(cacheKeys = []) {
  const handlers = {};
  const deleted = [];
  const self = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() }
  };
  const caches = {
    keys: () => Promise.resolve(cacheKeys),
    delete: (k) => { deleted.push(k); return Promise.resolve(true); },
    open: () => Promise.resolve({ addAll: () => Promise.resolve() }),
    match: () => Promise.resolve(undefined)
  };
  const mod = { exports: {} };
  vm.runInNewContext(swSource, { self, caches, module: mod, console, Promise, URL });
  return { handlers, deleted, exports: mod.exports };
}

test('strategyFor phân loại đúng', () => {
  const { strategyFor } = loadSw().exports;
  const rows = [
    ['/api/radio/chat', 'POST', '*/*', 'bypass'],
    ['/web/chapter03.html', 'GET', 'text/html', 'network-first'],
    ['/web/', 'GET', 'text/html', 'network-first'],
    ['/web/assets/chapter03/crack_zone.webp', 'GET', 'image/webp', 'stale-while-revalidate'],
    ['/web/js/game.js', 'GET', '*/*', 'stale-while-revalidate']
  ];
  for (const [url, method, accept, want] of rows) {
    assert.equal(strategyFor('http://localhost:3000' + url, method, accept), want, `${method} ${url}`);
  }
});

test('trimCache giữ 150 mục mới nhất', async () => {
  const { trimCache } = loadSw().exports;
  let keys = Array.from({ length: 200 }, (_, i) => 'k' + i);
  const cache = {
    keys: () => Promise.resolve(keys.slice()),
    delete: (k) => { keys = keys.filter((x) => x !== k); return Promise.resolve(true); }
  };
  await trimCache(cache);
  assert.equal(keys.length, 150);
  assert.equal(keys[0], 'k50');
  assert.equal(keys[149], 'k199');
});

test('activate xóa cache phiên bản cũ', async () => {
  const probe = loadSw();
  const { VERSION } = probe.exports;
  assert.match(VERSION, /^\d{4}\.\d{1,2}\.\d+$/, 'VERSION phải có dạng YYYY.M.N');
  const keys = ['ongdia-shell-v1', 'ongdia-chapters-v1', `ongdia-shell-${VERSION}`, 'other-app'];
  const { handlers, deleted } = loadSw(keys);
  let pending;
  handlers.activate({ waitUntil: (p) => { pending = p; } });
  await pending;
  assert.deepEqual(deleted.sort(), ['ongdia-chapters-v1', 'ongdia-shell-v1']);
  assert.ok(!deleted.includes('other-app'));
});

test('Mọi file trong app shell tồn tại trên đĩa', () => {
  const { APP_SHELL_FILES } = loadSw().exports;
  assert.ok(Array.isArray(APP_SHELL_FILES) && APP_SHELL_FILES.length > 0);
  const webDir = path.resolve(__dirname, '../web');
  for (const rel of APP_SHELL_FILES) {
    assert.ok(fs.existsSync(path.resolve(webDir, rel)), `${rel} phải tồn tại trong web/`);
  }
});

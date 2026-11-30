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

// Harness đầy đủ hơn: ghi lại fetch/cache để kiểm tra install và stale-while-revalidate.
function loadSwFull({ addAll, shellHas = true, cachedHit } = {}) {
  const handlers = {};
  const log = { fetches: [], puts: [], addAllArgs: null, opened: [] };
  const makeCache = (name) => ({
    addAll: (reqs) => { log.addAllArgs = reqs; return addAll ? addAll() : Promise.resolve(); },
    match: () => Promise.resolve(name.startsWith('ongdia-shell-') && shellHas ? { cached: true } : undefined),
    put: (req, res) => { log.puts.push({ cache: name, req, res }); return Promise.resolve(); },
    keys: () => Promise.resolve([]),
    delete: () => Promise.resolve(true)
  });
  const self = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() }
  };
  const caches = {
    keys: () => Promise.resolve([]),
    delete: () => Promise.resolve(true),
    open: (name) => { log.opened.push(name); return Promise.resolve(makeCache(name)); },
    match: () => Promise.resolve(cachedHit)
  };
  class Request { constructor(url, init) { this.url = url; this.init = init; } }
  const fetch = (req, init) => {
    log.fetches.push({ req, init });
    return Promise.resolve({ status: 200, type: 'basic', clone() { return { cloned: true }; } });
  };
  const mod = { exports: {} };
  vm.runInNewContext(swSource, { self, caches, fetch, Request, module: mod, console, Promise, URL });
  return { handlers, log, exports: mod.exports };
}

test('install precache dùng cache:reload cho mọi file app shell', async () => {
  const { handlers, log, exports: sw } = loadSwFull();
  let pending;
  handlers.install({ waitUntil: (p) => { pending = p; } });
  await pending;
  assert.equal(log.addAllArgs.length, sw.APP_SHELL_FILES.length);
  assert.ok(log.addAllArgs.every((r) => r.init && r.init.cache === 'reload'));
  assert.deepEqual(log.addAllArgs.map((r) => r.url), sw.APP_SHELL_FILES);
});

test('install thất bại khi addAll bị từ chối (giữ SW cũ)', async () => {
  const { handlers } = loadSwFull({ addAll: () => Promise.reject(new Error('404')) });
  let pending;
  handlers.install({ waitUntil: (p) => { pending = p; } });
  await assert.rejects(pending, /404/);
});

test('stale-while-revalidate: file shell được làm mới bằng no-cache và ghi vào cache shell', async () => {
  const { handlers, log } = loadSwFull({ shellHas: true, cachedHit: { stale: true } });
  const request = { url: 'http://localhost/web/js/game.js', method: 'GET', headers: { get: () => '*/*' } };
  let responded;
  handlers.fetch({ request, respondWith: (p) => { responded = p; } });
  assert.deepEqual(await responded, { stale: true });
  await new Promise((r) => setImmediate(r));
  assert.equal(log.fetches.length, 1);
  assert.equal(log.fetches[0].init.cache, 'no-cache');
  assert.equal(log.puts.length, 1);
  assert.match(log.puts[0].cache, /^ongdia-shell-/, 'caches.match trả cache shell trước nên bản mới phải ở đó');
});

test('stale-while-revalidate: file ngoài app shell ghi vào cache assets', async () => {
  const { handlers, log } = loadSwFull({ shellHas: false });
  const request = { url: 'http://localhost/web/assets/x.webp', method: 'GET', headers: { get: () => 'image/webp' } };
  let responded;
  handlers.fetch({ request, respondWith: (p) => { responded = p; } });
  await responded;
  await new Promise((r) => setImmediate(r));
  assert.equal(log.puts.length, 1);
  assert.match(log.puts[0].cache, /^ongdia-assets-/);
});

test('App shell có trang sau-con-mua và không precache icon manifest', () => {
  const { APP_SHELL_FILES } = loadSw().exports;
  assert.ok(APP_SHELL_FILES.includes('./sau-con-mua.css'));
  const html = fs.readFileSync(path.resolve(__dirname, '../web/sau-con-mua.html'), 'utf8');
  for (const m of html.matchAll(/<script[^>]*\ssrc="(js\/sau-con-mua-[^"]+)"/g)) {
    assert.ok(APP_SHELL_FILES.includes('./' + m[1]), m[1] + ' phải có trong app shell');
  }
  assert.ok(!APP_SHELL_FILES.some((f) => f.includes('assets/icons/')));
});

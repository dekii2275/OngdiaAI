const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { server } = require('../server.js');

let base;
const gameJs = fs.readFileSync(path.join(__dirname, '..', 'web', 'js', 'game.js'));

function get(urlPath, headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request(base + urlPath, { method, headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

test.before(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => new Promise(r => server.close(r)));

test('JS được nén gzip khi client hỗ trợ', async () => {
  const res = await get('/web/js/game.js', { 'accept-encoding': 'gzip' });
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-encoding'], 'gzip');
  assert.match(res.headers.vary, /Accept-Encoding/);
  assert.deepEqual(zlib.gunzipSync(res.body), gameJs);
});

test('Ưu tiên brotli', async () => {
  const res = await get('/web/js/game.js', { 'accept-encoding': 'br, gzip' });
  assert.equal(res.headers['content-encoding'], 'br');
  assert.deepEqual(zlib.brotliDecompressSync(res.body), gameJs);
});

test('Accept-Encoding lạ thì trả file không nén', async () => {
  for (const enc of ['compress', '']) {
    const res = await get('/web/js/game.js', { 'accept-encoding': enc });
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-encoding'], undefined);
    assert.deepEqual(res.body, gameJs);
  }
});

test('ETag trả 304 khi không đổi', async () => {
  const first = await get('/web/js/game.js');
  const etag = first.headers.etag;
  assert.match(etag, /^W\/"\d+-[\d.]+"$/);
  const second = await get('/web/js/game.js', { 'if-none-match': etag });
  assert.equal(second.status, 304);
  assert.equal(second.body.length, 0);
});

test('Không phục vụ thư mục map/', async () => {
  const res = await get('/map/background.png');
  assert.equal(res.status, 404);
});

test('Cache-Control đúng loại file', async () => {
  const html = await get('/web/index.html');
  assert.equal(html.headers['cache-control'], 'no-cache');
  for (const f of ['/web/js/game.js', '/web/styles.css', '/web/manifest.json']) {
    const res = await get(f);
    assert.equal(res.status, 200, f);
    assert.equal(res.headers['cache-control'], 'no-cache', f + ' phải xác thực lại qua ETag');
  }
  const img = await get('/web/assets/chapter03/crack_zone.webp');
  assert.equal(img.status, 200);
  assert.equal(img.headers['cache-control'], 'public, max-age=604800');
});

test('CORS preflight cho API khi có ALLOWED_ORIGIN', async () => {
  process.env.ALLOWED_ORIGIN = 'https://example.test';
  try {
    const res = await get('/api/radio/chat', {}, 'OPTIONS');
    assert.equal(res.status, 204);
    assert.equal(res.headers['access-control-allow-origin'], 'https://example.test');
    assert.equal(res.headers['access-control-allow-methods'], 'POST, OPTIONS');
    assert.equal(res.headers['access-control-allow-headers'], 'Content-Type');
  } finally {
    delete process.env.ALLOWED_ORIGIN;
  }
});

test('Nén được cache: hai lần gọi trả cùng body và dùng lại bộ nhớ đệm', async () => {
  const { serveStatic } = require('../server.js');
  for (const enc of ['gzip', 'br']) {
    const a = await get('/web/js/game.js', { 'accept-encoding': enc });
    const size = serveStatic._cacheSize();
    const b = await get('/web/js/game.js', { 'accept-encoding': enc });
    assert.deepEqual(a.body, b.body);
    assert.equal(serveStatic._cacheSize(), size, 'lần hai không thêm mục cache mới');
    assert.ok(size > 0);
  }
});

test('Đường dẫn chứa %00 trả 400 và server vẫn phục vụ tiếp', async () => {
  const bad = await get('/web/x%00.js');
  assert.equal(bad.status, 400);
  const ok = await get('/web/index.html');
  assert.equal(ok.status, 200);
});

test('Không thoát khỏi web/ bằng %2e%2e', async () => {
  const res = await get('/web/%2e%2e/server.js');
  assert.ok([403, 404].includes(res.status));
  assert.notEqual(res.body.toString().slice(0, 20), "const http = require");
});

test('server.js là văn bản thuần, không chứa byte NUL', () => {
  const buf = fs.readFileSync(path.join(__dirname, '..', 'server.js'));
  assert.equal(buf.includes(0), false);
});

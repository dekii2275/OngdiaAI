const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, '..', 'web');
const JS_DIR = path.join(WEB, 'js');

function loadApi() {
  return require('../web/js/api-config.js');
}

test('url nối base và path đúng', () => {
  const api = loadApi();
  assert.equal(api.base, '', 'base mặc định phải rỗng (cùng origin)');
  assert.equal(api.url('/api/x'), '/api/x');
  assert.equal(api.urlWith('', '/api/x'), '/api/x');
  assert.equal(api.urlWith('https://a.test/', '/api/x'), 'https://a.test/api/x');
  assert.equal(api.urlWith('https://a.test', '/api/x'), 'https://a.test/api/x');
  assert.equal(api.urlWith('https://a.test/', 'api/x'), 'https://a.test/api/x');
});

test('Không còn fetch tới đường dẫn /api tuyệt đối', () => {
  const re = /fetch\(\s*['"`]\/api/;
  const bad = fs.readdirSync(JS_DIR)
    .filter((f) => f.endsWith('.js'))
    .filter((f) => re.test(fs.readFileSync(path.join(JS_DIR, f), 'utf8')));
  assert.deepEqual(bad, [], 'File còn fetch("/api…") tuyệt đối: ' + bad.join(', '));
});

test('6 trang gọi API nạp api-config.js trước mọi script gọi API', () => {
  const pages = ['index', 'chapter02', 'chapter03', 'chapter04', 'chapter05', 'sau-con-mua'];
  for (const p of pages) {
    const html = fs.readFileSync(path.join(WEB, p + '.html'), 'utf8');
    const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(scripts[0], 'js/api-config.js', p + '.html: api-config.js phải là script đầu tiên');
  }
});

test('Service worker precache api-config.js', () => {
  const sw = require('../web/service-worker.js');
  assert.ok(sw.APP_SHELL_FILES.includes('./js/api-config.js'));
  assert.equal(sw.VERSION, '2026.12.3');
});

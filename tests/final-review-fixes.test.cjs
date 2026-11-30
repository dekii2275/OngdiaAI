const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const WEB = path.resolve(__dirname, '../web');
const read = rel => fs.readFileSync(path.join(WEB, rel), 'utf8');

test('chapter02.js không gọi interactNearest từ listener InputAdapter (tránh chạy 2 lần khi bấm E)', () => {
  const src = read('js/chapter02.js');
  const start = src.indexOf('onActionChange(');
  assert.ok(start > 0, 'phải còn listener onActionChange cho D-pad');
  const rest = src.slice(start);
  const end = rest.indexOf('\n    });');
  const body = rest.slice(0, end);
  assert.ok(!/interactNearest/.test(body), 'listener InputAdapter không được gọi interactNearest');
  assert.ok(!/A\.INTERACT/.test(body), 'listener InputAdapter không xử lý A.INTERACT');
});

test('Không file JS nào trong web/js dùng regex lookbehind (Safari < 16.4 lỗi cú pháp)', () => {
  const dir = path.join(WEB, 'js');
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/\(\?<[!=]/.test(src), `${f} chứa regex lookbehind`);
  }
  const sw = read('service-worker.js');
  assert.ok(!/\(\?<[!=]/.test(sw), 'service-worker.js chứa regex lookbehind');
});

test('AssetPath.bg không đổi biến thể -m và giữ query/hash', () => {
  const root = {
    matchMedia: () => ({ matches: true })
  };
  global.window = root;
  delete require.cache[require.resolve('../web/js/asset-path.js')];
  const AssetPath = require('../web/js/asset-path.js');
  assert.equal(AssetPath.bg('a/b.webp'), 'a/b-m.webp');
  assert.equal(AssetPath.bg('a/b-m.webp'), 'a/b-m.webp');
  assert.equal(AssetPath.bg('a/b-m.webp?v=2'), 'a/b-m.webp?v=2');
  assert.equal(AssetPath.bg('a/b.webp?v=2'), 'a/b-m.webp?v=2');
  assert.equal(AssetPath.bg('a/b.webp#x'), 'a/b-m.webp#x');
  assert.equal(AssetPath.bg('a/b.png'), 'a/b.png');
  delete global.window;
});

test('Mỗi chương đặt aria-pressed cho nút #sound và #voice-toggle', () => {
  for (const n of [2, 3, 4, 5]) {
    const src = read(`js/chapter0${n}.js`);
    const html = read(`chapter0${n}.html`);
    assert.match(html, /id="sound"[^>]*aria-label="[^"]+"/, `chapter0${n}.html: #sound có aria-label tĩnh`);
    assert.match(html, /id="voice-toggle"[^>]*aria-label="[^"]+"/, `chapter0${n}.html: #voice-toggle có aria-label tĩnh`);
    assert.match(src, /voiceBtn\.setAttribute\('aria-pressed'/, `chapter0${n}.js thiếu aria-pressed cho #voice-toggle`);
  }
  for (const n of [2, 4]) {
    assert.match(read(`js/chapter0${n}.js`), /setAttribute\('aria-pressed'[^;]*\)/);
  }
  assert.match(read('js/chapter02.js'), /\$\('sound'\)\.setAttribute\('aria-pressed'/);
  assert.match(read('js/chapter04.js'), /soundBtn\.setAttribute\('aria-pressed'/);
});

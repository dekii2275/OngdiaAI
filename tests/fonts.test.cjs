const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const WEB = path.join(__dirname, '..', 'web');
const FONT_DIR = path.join(WEB, 'assets', 'fonts');
const WOFF2 = ['BeVietnamPro-Regular.woff2', 'BeVietnamPro-SemiBold.woff2', 'Lora-Variable.woff2'];
const PAGES = ['index.html', 'chapter02.html', 'chapter03.html', 'chapter04.html', 'chapter05.html', 'sau-con-mua.html'];

test('typography.css chỉ dùng woff2 và font-display: swap', () => {
  const css = fs.readFileSync(path.join(WEB, 'typography.css'), 'utf8');
  assert.doesNotMatch(css, /\.ttf/, 'typography.css không được còn tham chiếu .ttf');
  const faces = css.match(/@font-face\s*\{[^}]*\}/g) || [];
  assert.equal(faces.length, 3);
  for (const face of faces) {
    assert.match(face, /\.woff2'\)\s*format\('woff2'\)/);
    assert.match(face, /font-display:\s*swap/);
  }
  for (const name of WOFF2) assert.ok(css.includes(name), `thiếu ${name} trong CSS`);
});

test('Mỗi file woff2 ≤ 60 KB', () => {
  for (const name of WOFF2) {
    const file = path.join(FONT_DIR, name);
    assert.ok(fs.existsSync(file), `thiếu ${name}`);
    assert.ok(fs.statSync(file).size <= 60 * 1024, `${name} vượt 60 KB`);
  }
  const left = fs.readdirSync(FONT_DIR).filter((f) => f.endsWith('.ttf'));
  assert.deepEqual(left, [], 'web/assets/fonts không được còn .ttf');
});

test('Preload font dùng type font/woff2', () => {
  let total = 0;
  for (const page of PAGES) {
    const html = fs.readFileSync(path.join(WEB, page), 'utf8');
    const links = html.match(/<link[^>]*as="font"[^>]*>/g) || [];
    total += links.length;
    for (const tag of links) {
      assert.match(tag, /type="font\/woff2"/, `${page}: preload font phải là font/woff2`);
      assert.match(tag, /href="assets\/fonts\/[^"]+\.woff2"/);
      assert.match(tag, /crossorigin/);
    }
    assert.doesNotMatch(html, /\.ttf/, `${page} còn tham chiếu .ttf`);
  }
  assert.ok(total >= 1, 'phải có ít nhất một preload font');
});

test('App shell của service worker dùng woff2, không còn .ttf', () => {
  const sw = require('../web/service-worker.js');
  assert.ok(!sw.APP_SHELL_FILES.some((f) => f.endsWith('.ttf')));
  for (const name of WOFF2) assert.ok(sw.APP_SHELL_FILES.includes(`./assets/fonts/${name}`), `thiếu ${name}`);
  assert.notEqual(sw.VERSION, '2026.12.0', 'phải tăng VERSION');
});

test('Font giữ đủ ký tự tiếng Việt', () => {
  const py = [
    'import sys, json',
    'from fontTools.ttLib import TTFont',
    'import unicodedata',
    'need = "ạằẫệốữỹđĐơư"',
    'need += "".join(unicodedata.normalize("NFC", v + m) for v in "aăâeêioôơuưy" for m in ["", "\u0300", "\u0301", "\u0303", "\u0309", "\u0323"])',
    'need += need.upper()',
    'out = {}',
    'for p in sys.argv[1:]:',
    '    cmap = TTFont(p).getBestCmap()',
    '    out[p] = [c for c in need if ord(c) not in cmap]',
    'print(json.dumps(out, ensure_ascii=True))',
  ].join('\n');
  const files = WOFF2.map((n) => path.join(FONT_DIR, n));
  const out = JSON.parse(execFileSync('python', ['-c', py, ...files], { encoding: 'utf8' }));
  for (const [file, missing] of Object.entries(out)) {
    assert.deepEqual(missing, [], `${path.basename(file)} thiếu ký tự`);
  }
});

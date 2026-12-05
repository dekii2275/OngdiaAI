const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const web = path.resolve(__dirname, '../web');
const KB = 1024;
const BUDGET = { portrait: 40 * KB, sprite: 120 * KB, map: 450 * KB, bgMobile: 120 * KB, bgDesktop: 300 * KB };

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out); else out.push(full);
  }
  return out;
}
const rel = file => path.relative(web, file).split(path.sep).join('/');

test('Mọi ảnh được tham chiếu trong web/ là .webp và tồn tại', () => {
  const sources = walk(web).filter(f => /\.(html|css|js)$/.test(f));
  const re = /assets\/[^'"\)\s]+\.(png|webp|jpg)/g;
  let checked = 0;
  for (const file of sources) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(re)) {
      if (match[0].includes('${')) continue;
      if (match[0].startsWith('assets/icons/')) continue; // icon PWA bắt buộc là PNG
      checked++;
      assert.equal(match[1], 'webp', `${rel(file)} còn tham chiếu ảnh không phải webp: ${match[0]}`);
      assert.ok(fs.existsSync(path.join(web, match[0])), `${rel(file)} tham chiếu ảnh không tồn tại: ${match[0]}`);
    }
  }
  assert.ok(checked > 10, 'Phải quét được các tham chiếu ảnh');
});

test('Ảnh nền mỗi cảnh chương 02–05 có đủ bản desktop và -m', () => {
  for (const n of ['02', '03', '04', '05']) {
    const data = require(`../web/js/chapter${n}-data.js`);
    for (const scene of Object.values(data.scenes)) {
      for (const name of [`${scene.art}.webp`, `${scene.art}-m.webp`]) {
        const file = path.join(web, `assets/chapter${n}`, name);
        assert.ok(fs.existsSync(file), `Thiếu ảnh nền chương ${n}: ${name}`);
      }
    }
  }
});

test('Ảnh nằm trong ngân sách dung lượng', () => {
  const images = walk(path.join(web, 'assets')).filter(f => f.endsWith('.webp'));
  assert.ok(images.length > 40, 'Phải có đủ ảnh webp');
  for (const file of images) {
    const p = '/' + rel(file);
    const size = fs.statSync(file).size;
    let group;
    if (p.includes('/portrait')) group = 'portrait';
    else if (p.includes('/characters/')) group = 'sprite';
    else if (p.includes('village-map')) group = 'map';
    else if (p.endsWith('-m.webp')) group = 'bgMobile';
    else group = 'bgDesktop';
    assert.ok(size <= BUDGET[group], `${p} (${group}) nặng ${size} byte, vượt ngân sách ${BUDGET[group]}`);
  }
});

test('Sprite và chân dung giữ kênh alpha', () => {
  const images = walk(path.join(web, 'assets')).filter(f => f.endsWith('.webp') && /\/(characters|portraits)\//.test('/' + rel(f)));
  const { cast } = require('../web/js/characters.js');
  const expected = Object.values(cast).flatMap(character => [...Object.values(character.images), character.portrait]);
  assert.deepEqual(images.map(rel).sort(), expected.sort(), 'Chỉ dùng sprite và chân dung từ bộ nhân vật chung');
  for (const file of images) {
    const buf = fs.readFileSync(file);
    assert.equal(buf.toString('ascii', 12, 16), 'VP8X', `${rel(file)} thiếu header VP8X`);
    assert.ok(buf[20] & 0x10, `${rel(file)} mất kênh alpha`);
  }
});

test('Không còn tham chiếu tới thư mục map/ từ web', () => {
  for (const file of walk(web).filter(f => /\.(html|css|js|json)$/.test(f))) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!text.includes('map/background'), `${rel(file)} còn chứa map/background`);
    assert.ok(!text.includes('../map/'), `${rel(file)} còn chứa ../map/`);
  }
});

test('AssetPath.bg trả về biến thể -m trên màn hình hẹp', () => {
  const AssetPath = require('../web/js/asset-path.js');
  const saved = globalThis.matchMedia;
  try {
    delete globalThis.matchMedia;
    assert.equal(AssetPath.bg('assets/a.webp'), 'assets/a.webp');
    globalThis.matchMedia = () => ({ matches: true });
    assert.equal(AssetPath.bg('assets/a.webp'), 'assets/a-m.webp');
    assert.equal(AssetPath.bg('assets/a-m.webp'), 'assets/a-m.webp');
    globalThis.matchMedia = () => ({ matches: false });
    assert.equal(AssetPath.bg('assets/a.webp'), 'assets/a.webp');
  } finally {
    if (saved === undefined) delete globalThis.matchMedia; else globalThis.matchMedia = saved;
  }
});

test('castFor chỉ trả nhân vật được yêu cầu', () => {
  const { castFor } = require('../web/js/characters.js');
  assert.deepEqual(Object.keys(castFor(['boy', 'girl', 'teacher'])), ['boy', 'girl', 'teacher']);
  assert.deepEqual(castFor(['nope']), {});
});

test('Chương 01 nạp đủ nhân vật có thoại trong story.js', () => {
  const { cast } = require('../web/js/characters.js');
  const story = fs.readFileSync(path.join(web, 'js/story.js'), 'utf8');
  const game = fs.readFileSync(path.join(web, 'js/game.js'), 'utf8');
  const speakers = new Set([...story.matchAll(/\b(?:line|R)\('([^']+)'/g)].map(m => m[1]));
  const keyByName = Object.fromEntries(Object.entries(cast).map(([id, c]) => [c.name, id]));
  const passed = game.match(/castFor\(\[([^\]]*)\]\)/);
  assert.ok(passed, 'game.js chưa dùng castFor cho chương 1');
  const ids = [...passed[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const needed = [...speakers].filter(name => keyByName[name]).map(name => keyByName[name]);
  assert.ok(needed.includes('chief') && needed.includes('worker'), 'không tìm thấy người nói có chân dung');
  for (const id of needed) assert.ok(ids.includes(id), `castFor của game.js thiếu ${id}`);
});

test('Chương 02–05 tải trước ảnh cảnh liền kề', () => {
  for (const n of [2, 3, 4, 5]) {
    const src = fs.readFileSync(path.join(web, `js/chapter0${n}.js`), 'utf8');
    assert.ok(src.includes('AssetPath.prefetch('), `chapter0${n}.js thiếu AssetPath.prefetch(`);
  }
});

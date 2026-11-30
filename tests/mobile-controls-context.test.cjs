const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const jsPath = path.join(root, 'web/js/mobile-controls.js');

function loadControls(coarse) {
  const made = [];
  const el = () => {
    const node = {
      hidden: false, style: {}, children: [], className: '', id: '', parentNode: null,
      classList: { add() {}, remove() {}, contains() { return false; } },
      setAttribute() {}, getAttribute() { return null; }, addEventListener() {},
      appendChild(c) { c.parentNode = node; node.children.push(c); return c; },
      removeChild(c) { node.children.splice(node.children.indexOf(c), 1); c.parentNode = null; return c; },
      querySelectorAll() { return []; }, querySelector() { return null; },
      set innerHTML(v) {}
    };
    made.push(node);
    return node;
  };
  const resets = { count: 0 };
  global.window = {
    InputAdapter: { setActionState() {}, resetAll() { resets.count += 1; } },
    matchMedia: query => ({ matches: query === '(pointer: coarse)' ? coarse : false })
  };
  global.document = { createElement: el, body: el() };
  delete require.cache[require.resolve(jsPath)];
  const MobileControls = require(jsPath);
  MobileControls.mount(global.document.body);
  return { MobileControls, rootEl: global.document.body.children[0], resets };
}

test('Sau mount, bộ điều khiển ẩn ở màn chào', () => {
  const { rootEl } = loadControls(true);
  assert.equal(rootEl.hidden, true);
});

test('Hiện khi explore trên thiết bị cảm ứng', () => {
  const { MobileControls, rootEl } = loadControls(true);
  MobileControls.setContext('explore');
  assert.equal(rootEl.hidden, false);
  MobileControls.setContext('minigame');
  assert.equal(rootEl.hidden, false);
});

test('Ẩn khi explore nếu dùng chuột (pointer: fine)', () => {
  const { MobileControls, rootEl } = loadControls(false);
  MobileControls.setContext('explore');
  assert.equal(rootEl.hidden, true);
  assert.equal(MobileControls.isTouchDevice(), false);
});

test('Ẩn và reset input khi mở hộp thoại', () => {
  const { MobileControls, rootEl, resets } = loadControls(true);
  MobileControls.setContext('explore');
  const before = resets.count;
  MobileControls.setContext('dialogue');
  assert.equal(resets.count - before, 1);
  assert.equal(rootEl.hidden, true);
  for (const ctx of ['title', 'browse', 'modal']) {
    MobileControls.setContext('explore');
    MobileControls.setContext(ctx);
    assert.equal(rootEl.hidden, true, `ngữ cảnh ${ctx} phải ẩn`);
  }
});

test('Không còn bộ nút cảm ứng cũ', () => {
  assert.ok(!read('web/index.html').includes('id="touch-controls"'));
  assert.ok(!read('web/chapter02.html').includes('id="touch"'));
  assert.ok(!read('web/js/game.js').includes('[data-move]'));
});

test('Mọi chương gọi setContext', () => {
  for (const f of ['game.js', 'chapter02.js', 'chapter03.js', 'chapter04.js', 'chapter05.js']) {
    const src = read('web/js/' + f);
    assert.ok(src.includes("MobileControls.setContext('title')"), `${f} thiếu setContext('title')`);
    assert.ok(src.includes("MobileControls.setContext('modal')"), `${f} thiếu setContext('modal')`);
  }
});

test('Mini-game có nút riêng thì ẩn D-pad', () => {
  for (const f of ['chapter02.js', 'chapter03.js', 'chapter04.js', 'chapter05.js']) {
    const src = read('web/js/' + f);
    assert.ok(!src.includes("setContext('minigame')"), `${f} không được gọi setContext('minigame') khi panel đã có nút riêng`);
    assert.ok(src.includes("MobileControls.setContext('modal')"), `${f} phải báo 'modal' khi panel mini-game mở`);
  }
});

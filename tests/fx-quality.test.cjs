const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const jsPath = path.join(root, 'web/js/fx-quality.js');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

function load({ stored, memory, reduced, storageThrows } = {}) {
  global.window = {
    navigator: memory === undefined ? {} : { deviceMemory: memory },
    matchMedia: q => ({ matches: q === '(prefers-reduced-motion: reduce)' ? !!reduced : false }),
    localStorage: {
      getItem(k) {
        if (storageThrows) throw new Error('denied');
        return k === 'ongdia.fx' && stored ? stored : null;
      }
    }
  };
  delete require.cache[require.resolve(jsPath)];
  return require(jsPath);
}

test.afterEach(() => { delete global.window; });

test('level ưu tiên lựa chọn đã lưu', () => {
  assert.equal(load({ stored: 'high', memory: 2, reduced: true }).level(), 'high');
  assert.equal(load({ stored: 'low', memory: 8 }).level(), 'low');
});

test('Máy ≤3GB RAM là low', () => {
  assert.equal(load({ memory: 2 }).level(), 'low');
  assert.equal(load({ memory: 3 }).level(), 'low');
  assert.equal(load({ memory: 4 }).level(), 'high');
});

test('prefers-reduced-motion là low', () => {
  assert.equal(load({ reduced: true }).level(), 'low');
});

test('Lỗi localStorage thì bỏ qua', () => {
  assert.equal(load({ storageThrows: true, memory: 8 }).level(), 'high');
  assert.equal(load({ storageThrows: true, memory: 1 }).level(), 'low');
});

test('rainDensity theo trạng thái', () => {
  const fx = load({ memory: 8 });
  assert.equal(fx.rainDensity(), 1);
  assert.equal(fx.allowShake(), true);
  const low = load({ memory: 2 });
  assert.equal(low.rainDensity(), 0.3);
  assert.equal(low.allowShake(), false);
  fx.setPaused(true);
  assert.equal(fx.rainDensity(), 0);
  fx.setPaused(false);
  assert.equal(fx.rainDensity(), 1);
});

test('Mọi chương dùng FxQuality cho mưa và rung', () => {
  for (const f of ['game', 'chapter02', 'chapter03', 'chapter04', 'chapter05']) {
    const src = read(`web/js/${f}.js`);
    assert.match(src, /FxQuality\.rainDensity\(\)/, `${f}.js phải dùng FxQuality.rainDensity()`);
    assert.match(src, /FxQuality\.setPaused\(/, `${f}.js phải báo FxQuality.setPaused`);
  }
  for (const f of ['chapter03', 'chapter04']) {
    assert.match(read(`web/js/${f}.js`), /FxQuality\.allowShake\(\)/, `${f}.js phải dùng FxQuality.allowShake()`);
  }
});

test('6 trang HTML nạp fx-quality.js và service worker cache nó', () => {
  for (const f of ['index', 'chapter02', 'chapter03', 'chapter04', 'chapter05', 'sau-con-mua']) {
    assert.match(read(`web/${f}.html`), /<script defer src="js\/fx-quality\.js"><\/script>/, `${f}.html thiếu fx-quality.js`);
  }
  assert.match(read('web/service-worker.js'), /'\.\/js\/fx-quality\.js'/);
});

test('rainDensity lặp lại chỉ đọc localStorage một lần cho đến khi refresh()', () => {
  const fx = load({ stored: 'high' });
  let reads = 0;
  const orig = global.window.localStorage.getItem;
  global.window.localStorage.getItem = k => { reads++; return orig(k); };
  for (let i = 0; i < 50; i++) fx.rainDensity();
  assert.equal(reads, 1);
  global.window.localStorage.getItem = k => { reads++; return k === 'ongdia.fx' ? 'low' : null; };
  assert.equal(fx.rainDensity(), 1, 'chưa refresh thì giữ giá trị đã nhớ');
  fx.refresh();
  assert.equal(fx.rainDensity(), 0.3);
  assert.equal(reads, 2);
});

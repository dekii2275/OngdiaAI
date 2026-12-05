const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Phase 2 Task 4: ProceduralStormAmbient có đầy đủ interface start, stop, toggle, setVolume', () => {
  const { ProceduralStormAmbient } = require('../web/js/sau-con-mua-ambient.js');
  const ambient = new ProceduralStormAmbient();
  assert.equal(typeof ambient.start, 'function');
  assert.equal(typeof ambient.stop, 'function');
  assert.equal(typeof ambient.toggle, 'function');
  assert.equal(typeof ambient.setVolume, 'function');
});

test('Sau Cơn Mưa nạp âm thanh môi trường', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../web/sau-con-mua.html'), 'utf8');
  assert.ok(html.includes('sau-con-mua-ambient.js'), 'Thiếu nhúng sau-con-mua-ambient.js trong HTML');
});

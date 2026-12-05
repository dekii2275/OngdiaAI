const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Sau Cơn Mưa dùng sprite chung cho An, Minh và cô Thảo trong phần mở đầu và lúc chơi', () => {
  const root = path.resolve(__dirname, '../web');
  const html = fs.readFileSync(path.join(root, 'sau-con-mua.html'), 'utf8');
  const { cast } = require('../web/js/characters.js');
  for (const { images } of [cast.boy, cast.minh, cast.teacher]) {
    assert.ok(fs.statSync(path.join(root, images.idle)).size > 5000);
    assert.equal(html.split(`src="${images.idle}"`).length - 1, 2, images.idle);
  }
  assert.ok(!html.includes('assets/sau-con-mua/characters/'));
});

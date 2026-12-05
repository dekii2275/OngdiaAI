const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Sau Cơn Mưa lấy chân dung theo nhân vật chuẩn, kể cả khi đổi biểu cảm', () => {
  const root = path.resolve(__dirname, '../web');
  const controller = fs.readFileSync(path.join(root, 'js/sau-con-mua-ui.js'), 'utf8');
  const { cast } = require('../web/js/characters.js');
  assert.match(controller, /speakerAvatar\.src = character\.portrait/);
  assert.match(controller, /speakerAvatar\.dataset\.emotion/);
  for (const { portrait } of [cast.boy, cast.minh, cast.teacher]) {
    assert.ok(fs.statSync(path.join(root, portrait)).size > 2000);
  }
});

test('Phase 2 Task 2: HTML phải có phần tử avatar trong hộp thoại #dialogue-box', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../web/sau-con-mua.html'), 'utf8');
  assert.ok(html.includes('id="speaker-avatar"'), 'Thiếu id="speaker-avatar" trong dialogue box');
});

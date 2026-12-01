const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Task 6: chapter04.html nạp voice-tts.js và có nút điều khiển giọng đọc', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../web/chapter04.html'), 'utf8');
  assert.ok(html.includes('voice-tts.js'), 'Thiếu nạp voice-tts.js trong chapter04.html');
  assert.ok(html.includes('id="voice-toggle"') || html.includes('voice-toggle'), 'Phải có nút điều khiển giọng đọc voice-toggle');
});

test('Task 6: chapter04.js tích hợp VoiceTTS trong luồng thoại', () => {
  const js = fs.readFileSync(path.resolve(__dirname, '../web/js/chapter04.js'), 'utf8');
  assert.ok(js.includes('VoiceTTS.speak'), 'Phải gọi VoiceTTS.speak trong luồng hội thoại');
  assert.ok(js.includes('VoiceTTS.toggle') || js.includes('voice-toggle'), 'Phải hỗ trợ bật/tắt giọng đọc AI');
});

test('Task 6: chapter04.css và chapter04.js tích hợp hiệu ứng dòng suối lũ cuộn xoáy hoặc cầu tre đu đưa', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../web/chapter04.css'), 'utf8');
  assert.ok(
    css.includes('bridge-sway') || css.includes('flood-current') || css.includes('swirl') || css.includes('@keyframes sway'),
    'CSS phải có animation dòng suối lũ hoặc cầu tre đu đưa'
  );

  const js = fs.readFileSync(path.resolve(__dirname, '../web/js/chapter04.js'), 'utf8');
  assert.ok(
    js.includes('triggerBridgeSway') || js.includes('triggerScreenShake') || js.includes('bridge-sway'),
    'JS phải có hiệu ứng rung lắc / chao đảo cầu tre'
  );
});

test('Chương 4 có lựa chọn trò chuyện với Minh và lời nhắn tự chọn', () => {
  const js = fs.readFileSync(path.resolve(__dirname, '../web/js/chapter04.js'), 'utf8');
  assert.ok(js.includes('/api/radio/chat'), 'Phải gọi /api/radio/chat để trò chuyện với Minh');
  assert.ok(js.includes("channel: 'minh'") || js.includes('channel:"minh"'), 'Phải gửi channel minh');
  assert.match(js, /\$\('btn-quick-persuade'\).onclick = \(\) => confirm/);
  assert.match(js, /\$\('btn-ask-thao'\).onclick = \(\) => confirm/);
});

test('Chương 4 chỉ mở lối lên dốc khi đã xử lý cảnh cầu bị hỏng', () => {
  const data = require('../web/js/chapter04-data.js');
  const state = data.restore({ ...data.initial(), scene: 'bamboo_bridge', started: true });
  assert.equal(data.canTravel(state, 'safe_ascent'), false);
  state.solved.push('bamboo_bridge');
  assert.equal(data.canTravel(state, 'safe_ascent'), true);
});

test('Chương 4 có thử thăng bằng một nút trên đường khô và đường đi tiếp', () => {
  const js = fs.readFileSync(path.resolve(__dirname, '../web/js/chapter04.js'), 'utf8');
  assert.match(js, /\$\('bridge-practice'\).onclick = startDetourWalk/);
  assert.match(js, /\$\('bridge-detour'\).onclick = completeDetour/);
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test('Chương 4 mở Chương 5 sau lựa chọn tổng kết cục bộ', () => {
  const js = fs.readFileSync(path.resolve(__dirname, '../web/js/chapter04.js'), 'utf8');
  assert.match(js, /\$\('ch4-recap-right'\).onclick/);
  assert.ok(js.includes('PASS CHƯƠNG 04: CHIẾN SĨ CỨU HỘ ĐỒNG ĐỘI'), 'Phải cấp danh hiệu PASS CHƯƠNG 04: CHIẾN SĨ CỨU HỘ ĐỒNG ĐỘI');
  assert.ok(js.includes('chapter05.html'), 'Phải mở khóa liên kết tới Chương 05');
});

test('Task 6: 4 ảnh nền xóm đồi chia cắt và cầu tre tồn tại trong web/assets/chapter04/', () => {
  const dir = path.resolve(__dirname, '../web/assets/chapter04');
  for (const f of ['village_outskirts.webp', 'isolation_post.webp', 'bamboo_bridge.webp', 'safe_ascent.webp']) {
    const p = path.join(dir, f);
    assert.ok(fs.existsSync(p), `Thiếu ảnh ${f}`);
    assert.ok(fs.statSync(p).size > 10000, `Ảnh ${f} phải là ảnh độ phân giải cao`);
  }
});

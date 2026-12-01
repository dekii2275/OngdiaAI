const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Task 1: web/manifest.json tồn tại và được khai báo đúng chuẩn PWA', () => {
  const manifestPath = path.resolve(__dirname, '../web/manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'manifest.json phải tồn tại');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.name, 'OngdiaAI - Cơn Mưa Lớn');
  assert.equal(manifest.short_name, 'Cơn Mưa Lớn');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons && manifest.icons.length >= 2, 'Phải có tối thiểu 2 cỡ icon');
  for (const icon of manifest.icons) {
    const file = path.resolve(__dirname, '../web', icon.src);
    assert.ok(fs.existsSync(file), 'Icon không tồn tại: ' + icon.src);
    const png = fs.readFileSync(file);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', icon.src + ' phải là PNG thật');
    assert.equal(icon.type, 'image/png', icon.src + ' khai báo type sai');
    assert.equal(icon.sizes, png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), icon.src + ' khai báo sizes không đúng kích thước thật');
  }
  for (const size of ['192x192', '512x512']) assert.ok(manifest.icons.some(i => i.sizes === size && /any/.test(i.purpose || 'any')), 'Thiếu icon ' + size);
});

test('Task 1: Cả 6 file HTML đều liên kết manifest.json', () => {
  const htmlFiles = [
    'web/index.html',
    'web/chapter02.html',
    'web/chapter03.html',
    'web/chapter04.html',
    'web/chapter05.html',
    'web/sau-con-mua.html'
  ];

  for (const rel of htmlFiles) {
    const full = path.resolve(__dirname, '..', rel);
    const content = fs.readFileSync(full, 'utf8');
    assert.ok(content.includes('manifest.json'), `${rel} phải có link manifest.json`);
  }
});

test('Task 2: web/service-worker.js tồn tại và quản lý cache chuẩn quy cách', () => {
  const swPath = path.resolve(__dirname, '../web/service-worker.js');
  assert.ok(fs.existsSync(swPath), 'service-worker.js phải tồn tại');
  const sw = fs.readFileSync(swPath, 'utf8');

  assert.ok(sw.includes('ongdia-shell-'), 'Phải có versioned cache name cho app shell (ongdia-shell-${VERSION})');
  assert.ok(sw.includes('request.method'), 'Phải kiểm tra HTTP method');
  assert.ok(sw.includes('POST'), 'Không được cache các request POST (API)');
  assert.ok(sw.includes('skipWaiting'), 'Phải gọi skipWaiting khi install');
  assert.ok(!sw.includes("'./',"), 'Không chứa root relative path ./ gây lỗi 403');
  assert.ok(sw.includes('./evacuation-map.css'), 'Phải cache evacuation-map.css');
  assert.ok(sw.includes('./js/game.js'), 'Phải cache game.js');
  assert.ok(sw.includes('./js/story.js'), 'Phải cache story.js');
  assert.ok(sw.includes('./js/characters.js'), 'Phải cache characters.js');
  assert.ok(sw.includes('./js/voice-tts.js'), 'Phải cache voice-tts.js');
});

test('Task 3: web/js/offline-fallback.js tồn tại và cung cấp phản hồi sư phạm an toàn', () => {
  const fallbackPath = path.resolve(__dirname, '../web/js/offline-fallback.js');
  assert.ok(fs.existsSync(fallbackPath), 'offline-fallback.js phải tồn tại');
  const fallback = fs.readFileSync(fallbackPath, 'utf8');

  assert.ok(fallback.includes('window.OfflineFallback'), 'Phải xuất window.OfflineFallback');
  assert.ok(fallback.includes('evaluateDebrief'), 'Phải có evaluateDebrief');
  assert.ok(fallback.includes('chatRadio'), 'Phải có chatRadio');
  assert.ok(fallback.includes('evaluateBridge'), 'Phải có evaluateBridge');
  assert.ok(fallback.includes('evaluateIncident'), 'Phải có evaluateIncident');
  assert.ok(fallback.includes('evaluateTriage'), 'Phải có evaluateTriage');
  assert.ok(fallback.includes('DỰ PHÒNG NGOẠI TUYẾN') || fallback.includes('mất mạng'), 'Phải có nhãn phản hồi ngoại tuyến');
});

test('Task 3: OfflineFallback thực thi đầy đủ 6 phương thức heuristic an toàn ngoại tuyến', () => {
  const OfflineFallback = require('../web/js/offline-fallback.js');
  assert.ok(OfflineFallback, 'Phải nạp được OfflineFallback');

  // 1. evaluateDebrief: An toàn vs Tiếc của vs Thuật ngữ kỹ thuật
  const safeDebrief = OfflineFallback.evaluateDebrief('ch01', 'q1', 'Ưu tiên bảo vệ an toàn tính mạng con người là trên hết');
  assert.equal(safeDebrief.passed, true);
  assert.equal(safeDebrief.isOfflineFallback, true);
  assert.ok(safeDebrief.score >= 80);
  assert.ok(safeDebrief.feedback.includes('[Dự phòng ngoại tuyến]'));

  const technicalDebrief = OfflineFallback.evaluateDebrief('ch04', 'q1', 'Bám chắc cọc neo và di chuyển dứt khoát tránh sạt lở lũ quét');
  assert.equal(technicalDebrief.passed, true);
  assert.equal(technicalDebrief.isOfflineFallback, true);
  assert.ok(technicalDebrief.score >= 80);

  const greedyDebrief = OfflineFallback.evaluateDebrief('ch01', 'q1', 'Quay lại lấy đồ và tiếc của');
  assert.equal(greedyDebrief.passed, false);
  assert.equal(greedyDebrief.score, 30);
  assert.equal(greedyDebrief.isOfflineFallback, true);
  assert.ok(greedyDebrief.feedback.includes('[Dự phòng ngoại tuyến]'));

  const shortDebrief = OfflineFallback.evaluateDebrief('ch01', 'q1', 'ngắn');
  assert.equal(shortDebrief.passed, false);
  assert.equal(shortDebrief.score, 45);
  assert.equal(shortDebrief.isOfflineFallback, true);

  // 2. chatRadio: Đủ 3 kênh radio và các nhân vật đặc thù
  const radioMinhAnh = OfflineFallback.chatRadio('minh_anh', 'Alo', {});
  assert.equal(radioMinhAnh.success, true);
  assert.equal(radioMinhAnh.speaker_name, 'Trưởng làng Minh Anh');
  assert.equal(radioMinhAnh.isOfflineFallback, true);

  const radioManh = OfflineFallback.chatRadio('manh', 'Alo', {});
  assert.equal(radioManh.speaker_name, 'Bác Mạnh');

  const radioThao = OfflineFallback.chatRadio('thao', 'Alo', {});
  assert.equal(radioThao.speaker_name, 'Cô Thảo');

  const radioDuyen = OfflineFallback.chatRadio('duyen', 'Alo', {});
  assert.equal(radioDuyen.speaker_name, 'Duyên');
  assert.ok(radioDuyen.reply_text.includes('Duyên') || radioDuyen.reply_text.includes('cô Thảo') || radioDuyen.reply_text.includes('tính mạng'));

  const radioMinh = OfflineFallback.chatRadio('minh', 'Alo', {});
  assert.equal(radioMinh.speaker_name, 'Minh');
  assert.ok(radioMinh.reply_text.includes('bức tranh') || radioMinh.reply_text.includes('bình an'));

  // 3. evaluateBridge
  const bridge = OfflineFallback.evaluateBridge({});
  assert.equal(bridge.success, true);
  assert.equal(bridge.feasibility_score, 85);
  assert.equal(bridge.isOfflineFallback, true);
  assert.ok(bridge.blueprint_report.includes('[Dự phòng ngoại tuyến]'));

  // 4. evaluateIncident
  const incident = OfflineFallback.evaluateIncident({});
  assert.equal(incident.success, true);
  assert.equal(incident.dispatch_code, 'OFFLINE-DISPATCH-EMERGENCY');
  assert.equal(incident.isOfflineFallback, true);
  assert.ok(incident.summary.includes('[Dự phòng ngoại tuyến]'));

  // 5. evaluateTriage
  const triage = OfflineFallback.evaluateTriage('case_1', {});
  assert.equal(triage.success, true);
  assert.equal(triage.case_id, 'case_1');
  assert.equal(triage.passed, true);
  assert.equal(triage.isOfflineFallback, true);
  assert.ok(triage.guidance.includes('[Dự phòng ngoại tuyến]'));

  // 6. classifyNpc
  const npc = OfflineFallback.classifyNpc('Chúng ta cùng đi nào');
  assert.equal(npc.intent, 'cooperate_safety');
  assert.equal(npc.confidence, 0.9);
  assert.equal(npc.isOfflineFallback, true);
});

test('Task 4: game.js và radio-ai.js có cơ chế fallback khi fetch fail', () => {
  const radio = fs.readFileSync(path.resolve(__dirname, '../web/js/radio-ai.js'), 'utf8');
  assert.ok(radio.includes('OfflineFallback') || radio.includes('offline'), 'radio-ai.js phải có nhánh fallback');

  const game = fs.readFileSync(path.resolve(__dirname, '../web/js/game.js'), 'utf8');
  assert.ok(game.includes('OfflineFallback') || game.includes('safe fallback'), 'game.js phải có fallback debrief');
});

test('Task 4: Cả 6 file HTML đều liên kết offline-fallback.js', () => {
  const htmlFiles = [
    'web/index.html',
    'web/chapter02.html',
    'web/chapter03.html',
    'web/chapter04.html',
    'web/chapter05.html',
    'web/sau-con-mua.html'
  ];

  for (const rel of htmlFiles) {
    const full = path.resolve(__dirname, '..', rel);
    const text = fs.readFileSync(full, 'utf8');
    assert.ok(text.includes('offline-fallback.js'), `${rel} phải liên kết js/offline-fallback.js`);
  }
});

test('API callers có timeout và đường tiếp tục khi không nhận được phản hồi', () => {
  const callers = {
    'web/js/game.js': /OfflineFallback/,
    'web/js/radio-ai.js': /OfflineFallback/,
    'web/js/chapter02.js': /OfflineFallback/,
    'web/js/chapter03.js': /let reply = talk\.storyReply/,
    'web/js/chapter04.js': /catch[\s\S]*Em có thể chọn một lời ở trên/,
    'web/js/chapter05.js': /dispatchResult\?\.reportText\s*\|\|\s*`Cả nhóm 5 người/,
  };

  for (const [rel, fallback] of Object.entries(callers)) {
    const code = fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8');
    assert.match(code, fallback, `${rel} cần nhánh tiếp tục khi mất kết nối`);
    assert.ok(code.includes('8000') || code.includes('AbortController'), `${rel} phải có timeout bảo vệ với AbortController`);
  }
});

test('Task 5: web/index.html và toàn bộ 6 file HTML đăng ký Service Worker hợp lệ', () => {
  const htmlFiles = [
    'web/index.html',
    'web/chapter02.html',
    'web/chapter03.html',
    'web/chapter04.html',
    'web/chapter05.html',
    'web/sau-con-mua.html'
  ];

  for (const rel of htmlFiles) {
    const full = path.resolve(__dirname, '..', rel);
    const html = fs.readFileSync(full, 'utf8');
    assert.ok(html.includes("serviceWorker.register('service-worker.js')"), `${rel} phải đăng ký service-worker.js`);
    assert.ok(html.includes('serviceWorker') && html.includes('navigator'), `${rel} phải kiểm tra feature detection serviceWorker in navigator`);
  }
});

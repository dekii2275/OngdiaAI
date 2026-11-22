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

  assert.ok(sw.includes('ongdia-shell-v1'), 'Phải có versioned cache name cho app shell');
  assert.ok(sw.includes('request.method'), 'Phải kiểm tra HTTP method');
  assert.ok(sw.includes('POST'), 'Không được cache các request POST (API)');
  assert.ok(sw.includes('skipWaiting'), 'Phải gọi skipWaiting khi install');
});


'use strict';
// Build cho Vercel: chỉ xuất thư mục web/ sang public/ để phục vụ tĩnh trên CDN,
// đồng thời giữ nguyên cấu hình kích hoạt Serverless Functions trong api/.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'public');

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(path.join(root, 'web'), outDir, { recursive: true });

// Chốt chặn an toàn: đảm bảo thư mục tài nguyên hình ảnh và font luôn có mặt trong gói build.
const requiredAsset = path.join(outDir, 'assets', 'characters', 'ban', 'idle.webp');
if (!fs.existsSync(requiredAsset)) {
  throw new Error('Vercel build failed: missing web/assets/characters/ban/idle.webp (check .vercelignore)');
}

console.log('Vercel build: copied web/ -> public/ (verified assets)');

'use strict';
// Build cho Vercel: chỉ xuất thư mục web/ sang public/ để phục vụ tĩnh trên CDN,
// đồng thời giữ nguyên cấu hình kích hoạt Serverless Functions trong api/.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'public');

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(path.join(root, 'web'), outDir, { recursive: true });

console.log('Vercel build: copied web/ -> public/');

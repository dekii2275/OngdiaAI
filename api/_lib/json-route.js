'use strict';
// Helper dùng chung cho các Vercel Serverless Functions (bắt đầu bằng "_" nên không tạo route).

const MAX_BODY_SIZE = 1024 * 1024; // 1MB

function ensureGeminiEnv() {
  // Hỗ trợ cả GEMINI_API_KEY chuẩn và API_KEY nếu người dùng đặt tên ngắn trên Vercel.
  if (!process.env.GEMINI_API_KEY && process.env.API_KEY) {
    process.env.GEMINI_API_KEY = process.env.API_KEY;
  }
}

function applyCors(req, res) {
  const origin = process.env.ALLOWED_ORIGIN;
  if (!origin) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return true;
  }
  return false;
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = MAX_BODY_SIZE) {
  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    const err = new Error('Payload Too Large');
    err.status = 413;
    return Promise.reject(err);
  }

  // Trên @vercel/node, req.body được định nghĩa sẵn (pre-parsed getter).
  if ('body' in req) {
    let bodyVal;
    try {
      bodyVal = req.body;
    } catch (e) {
      const err = new Error('Invalid JSON');
      err.status = e && e.statusCode === 413 ? 413 : 400;
      return Promise.reject(err);
    }
    if (bodyVal === undefined || bodyVal === null || bodyVal === '') {
      return Promise.resolve({});
    }
    if (Buffer.isBuffer(bodyVal) || typeof bodyVal === 'string') {
      const text = Buffer.isBuffer(bodyVal) ? bodyVal.toString('utf8') : bodyVal;
      if (Buffer.byteLength(text, 'utf8') > maxBytes) {
        const err = new Error('Payload Too Large');
        err.status = 413;
        return Promise.reject(err);
      }
      try {
        return Promise.resolve(JSON.parse(text || '{}'));
      } catch {
        const err = new Error('Invalid JSON');
        err.status = 400;
        return Promise.reject(err);
      }
    }
    if (typeof bodyVal === 'object') {
      const raw = JSON.stringify(bodyVal);
      if (Buffer.byteLength(raw, 'utf8') > maxBytes) {
        const err = new Error('Payload Too Large');
        err.status = 413;
        return Promise.reject(err);
      }
      return Promise.resolve(bodyVal);
    }
    const err = new Error('Invalid JSON');
    err.status = 400;
    return Promise.reject(err);
  }

  // Fallback đọc stream thuần cho môi trường Node http.Server cục bộ.
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        const err = new Error('Payload Too Large');
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        const err = new Error('Invalid JSON');
        err.status = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function jsonRoute(handler) {
  return async function vercelHandler(req, res) {
    ensureGeminiEnv();
    if (applyCors(req, res)) return;
    if (req.method === 'OPTIONS') {
      res.setHeader('Allow', 'POST, OPTIONS');
      res.writeHead(204);
      return res.end();
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST, OPTIONS');
      return sendJson(res, 405, { error: 'method_not_allowed' });
    }
    let data;
    try {
      data = await readJsonBody(req);
    } catch (e) {
      if (e && e.status === 413) return sendJson(res, 413, { error: 'Payload Too Large' });
      return sendJson(res, 400, { error: 'invalid_json' });
    }
    try {
      const result = await handler(data);
      return sendJson(res, 200, result);
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    }
  };
}

module.exports = { jsonRoute, ensureGeminiEnv, applyCors, sendJson, readJsonBody };

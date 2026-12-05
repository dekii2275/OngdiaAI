const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { selectNpcReply } = require('./server/ai-bridge.js');
const { handleRadioChat } = require('./server/radio-ai-handler.js');
const { handleTeacherChat } = require('./server/teacher-chat.js');
const { 
  handleChapterDebrief, 
  handleBridgeBlueprint, 
  handleIncidentDispatch, 
  handleMedicalTriage 
} = require('./server/debrief-ai-handler.js');

const root = __dirname;
const types = { 
  '.html': 'text/html; charset=utf-8', 
  '.js': 'text/javascript; charset=utf-8', 
  '.css': 'text/css; charset=utf-8', 
  '.png': 'image/png', 
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', 
  '.json': 'application/json', 
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2'
};
const compressible = new Set(['.html', '.js', '.css', '.json', '.svg']);
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';

const MAX_BODY_SIZE = 1024 * 1024; // 1MB size limit

function handleJsonPost(req, res, handler) {
  let body = '';
  let exceeded = false;
  req.on('data', chunk => {
    if (exceeded) return;
    body += chunk;
    if (body.length > 1024 * 1024) {
      exceeded = true;
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Payload Too Large' }));
      req.destroy();
    }
  });
  req.on('end', async () => {
    if (exceeded) return;
    try {
      const data = JSON.parse(body || '{}');
      const result = await handler(data);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(result));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: e.message }));
    }
  });
}

const compressCache = new Map();
const COMPRESS_CACHE_MAX = 200;
function compressCached(filePath, etag, encoding, data) {
  const key = `${filePath}|${etag}|${encoding}`;
  let out = compressCache.get(key);
  if (!out) {
    out = encoding === 'br'
      ? zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
      : zlib.gzipSync(data);
    if (compressCache.size >= COMPRESS_CACHE_MAX) compressCache.delete(compressCache.keys().next().value);
    compressCache.set(key, out);
  }
  return out;
}

function serveStatic(req, res, filePath) {
  if (String(filePath).includes('\0')) { res.writeHead(400); return res.end('Bad request'); }
  try { serveStaticUnsafe(req, res, filePath); }
  catch { if (!res.headersSent) res.writeHead(500); res.end('Server error'); }
}
serveStatic._cacheSize = () => compressCache.size;

const REVALIDATE_EXTS = new Set(['.html', '.js', '.css', '.json']);

function serveStaticUnsafe(req, res, filePath) {
  const ext = path.extname(filePath);
  fs.stat(filePath, (statError, stat) => {
    if (statError || !stat.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const etag = `W/"${stat.size}-${stat.mtimeMs}"`;
    const headers = {
      'Content-Type': types[ext] || 'application/octet-stream',
      // Mã nguồn không có hash trong tên: luôn xác thực lại bằng ETag (304 rẻ) để không lẫn HTML mới với JS cũ.
      'Cache-Control': REVALIDATE_EXTS.has(ext) ? 'no-cache' : 'public, max-age=604800',
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Accept-Encoding',
      'ETag': etag
    };
    const inm = req.headers['if-none-match'];
    if (inm && inm.split(',').some(t => t.trim() === etag || t.trim() === '*')) {
      res.writeHead(304, headers);
      return res.end();
    }
    fs.readFile(filePath, (error, data) => {
      if (error) { res.writeHead(404); return res.end('Not found'); }
      try {
      if (compressible.has(ext)) {
        const accepted = String(req.headers['accept-encoding'] || '').toLowerCase()
          .split(',').map(t => t.split(';')[0].trim());
        if (accepted.includes('br')) {
          data = compressCached(filePath, etag, 'br', data); headers['Content-Encoding'] = 'br';
        } else if (accepted.includes('gzip')) {
          data = compressCached(filePath, etag, 'gzip', data); headers['Content-Encoding'] = 'gzip';
        }
      }
      headers['Content-Length'] = data.length;
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : data);
      } catch { if (!res.headersSent) res.writeHead(500); res.end('Server error'); }
    });
  });
}

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Invalid URL'); }

  if (pathname.startsWith('/api/')) {
    const origin = process.env.ALLOWED_ORIGIN;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        });
        return res.end();
      }
    }
  }

  if (pathname === '/api/v1/teacher-chat/messages') return handleTeacherChat(req, res);

  // API Route: Sau Con Mua NPC Reply
  if (req.method === 'POST' && pathname === '/api/sau-con-mua/npc-reply') {
    handleJsonPost(req, res, async (data) => {
      return selectNpcReply({
        requestId: data.request_id || 'req-' + Date.now(),
        stageRevision: Number(data.stage_revision || 0),
        playerText: String(data.player_text || '')
      });
    });
    return;
  }

  // API Route: Emergency Rescue AI Radio Chat
  if (req.method === 'POST' && pathname === '/api/radio/chat') {
    handleJsonPost(req, res, async (data) => {
      return handleRadioChat({
        channel: data.channel || 'minh_anh',
        playerName: data.playerName || 'Bạn',
        message: data.message || '',
        chapter: Number(data.chapter || 3),
        scene: data.scene || ''
      });
    });
    return;
  }

  // API Route: Debrief Evaluate (Khảo hạch pass chương)
  if (req.method === 'POST' && pathname === '/api/debrief/evaluate') {
    handleJsonPost(req, res, async (data) => {
      return handleChapterDebrief({
        chapter: data.chapter,
        question: data.question,
        playerAnswer: data.playerAnswer !== undefined ? data.playerAnswer : data.player_answer
      });
    });
    return;
  }

  // API Route: Tactical Bridge Blueprint (Phác đồ vượt cầu tre)
  if (req.method === 'POST' && pathname === '/api/tactical/bridge-blueprint') {
    handleJsonPost(req, res, async (data) => {
      return handleBridgeBlueprint({
        inspectionData: data.inspectionData,
        inspection: data.inspection
      });
    });
    return;
  }

  // API Route: Tactical Incident Dispatch (Bức điện cứu nạn Huyện)
  if (req.method === 'POST' && pathname === '/api/tactical/incident-dispatch') {
    handleJsonPost(req, res, async (data) => {
      return handleIncidentDispatch({
        hazards: data.hazards
      });
    });
    return;
  }

  // API Route: Medical Triage Solver (Cố vấn y tế 3 ca khủng hoảng)
  if (req.method === 'POST' && pathname === '/api/medical/triage-solver') {
    handleJsonPost(req, res, async (data) => {
      return handleMedicalTriage({
        caseId: data.caseId !== undefined ? data.caseId : data.case_id,
        solutionText: data.solutionText !== undefined ? data.solutionText : data.solution_text
      });
    });
    return;
  }

  if (pathname === '/') { res.writeHead(302, { Location: '/web/index.html' }); return res.end(); }
  if (pathname === '/web/' || pathname === '/web') { pathname = '/web/index.html'; }
  if (pathname.includes('\0')) { res.writeHead(400); return res.end('Bad request'); }
  // Serve the game only, never expose .git or other project files.
  if (!pathname.startsWith('/web/')) {
    res.writeHead(404); return res.end('Not found');
  }
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(path.join(root, 'web') + path.sep) || !Object.hasOwn(types, path.extname(file))) {
    res.writeHead(403); return res.end('Forbidden');
  }
  serveStatic(req, res, file);
});
if (require.main === module) {
  server.listen(port, host, () => {
    const url = `http://localhost:${port}`;
    console.log(`Ongdia Game Server: ${url}\nPress Ctrl+C to stop.`);
    if (process.argv.includes('--open') && process.platform === 'win32') {
      const opener = require('node:child_process').spawn('cmd.exe', ['/c', 'start', '', url], { windowsHide: true, stdio: 'ignore' });
      opener.on('error', () => console.log(`Open this address in your browser: ${url}`));
    }
  });
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { server, handleJsonPost, serveStatic };
}

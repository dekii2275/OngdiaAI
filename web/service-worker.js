/**
 * OngdiaAI - Service Worker
 * Cache phiên bản hóa; chiến lược theo loại tài nguyên; bỏ qua POST/API.
 *
 * QUY TẮC: tăng VERSION mỗi lần phát hành thay đổi trong web/.
 */
const VERSION = '2026.12.17';
const SHELL_CACHE = `ongdia-shell-${VERSION}`;
const ASSETS_CACHE = `ongdia-assets-${VERSION}`;
const MAX_ASSET_ENTRIES = 150;

const APP_SHELL_FILES = [
  './index.html',
  './chapter02.html',
  './chapter03.html',
  './chapter04.html',
  './chapter05.html',
  './sau-con-mua.html',
  './styles.css',
  './chapter02.css',
  './chapter03.css',
  './chapter04.css',
  './chapter05.css',
  './sau-con-mua.css',
  './typography.css',
  './mobile-layout.css',
  './mobile-controls.css',
  './voice-input.css',
  './radio-ai.css',
  './teacher-chat.css',
  './evacuation-map.css',
  './manifest.json',
  './assets/fonts/BeVietnamPro-Regular.woff2',
  './assets/fonts/BeVietnamPro-SemiBold.woff2',
  './assets/fonts/Lora-Variable.woff2',
  './assets/sau-con-mua/cues/cue_crack-m.webp',
  './assets/sau-con-mua/cues/cue_tree-m.webp',
  './assets/sau-con-mua/cues/cue_stream-m.webp',
  './js/api-config.js',
  './js/journey.js',
  './js/audio.js',
  './js/mobile-viewport.js',
  './js/fx-quality.js',
  './js/input-adapter.js',
  './js/mobile-controls.js',
  './js/map-camera.js',
  './js/voice-input.js',
  './js/offline-fallback.js',
  './js/game.js',
  './js/story.js',
  './js/model.js',
  './js/navigation.js',
  './js/characters.js',
  './js/evacuation-map.js',
  './js/asset-path.js',
  './js/chapter02.js',
  './js/chapter02-data.js',
  './js/chapter02-puzzles.js',
  './js/chapter03.js',
  './js/chapter03-data.js',
  './js/chapter03-puzzles.js',
  './js/chapter04.js',
  './js/chapter04-data.js',
  './js/chapter04-puzzles.js',
  './js/chapter05.js',
  './js/chapter05-data.js',
  './js/chapter05-puzzles.js',
  './js/radio-ai.js',
  './js/teacher-chat-guide.js',
  './js/teacher-chat.js',
  './js/sau-con-mua-ambient.js',
  './js/sau-con-mua-loader.js',
  './js/sau-con-mua-engine.js',
  './js/sau-con-mua-telemetry.js',
  './js/sau-con-mua-ui.js'
];

function strategyFor(url, method, accept) {
  // Không bao giờ cache request không phải GET (vd POST) hoặc tuyến API
  let pathname = String(url);
  try { pathname = new URL(url, 'http://localhost').pathname; } catch (e) { /* giữ nguyên */ }
  if (method !== 'GET' || pathname.includes('/api/')) return 'bypass';
  if ((accept || '').includes('text/html') || pathname.endsWith('.html') || pathname.endsWith('/')) {
    return 'network-first';
  }
  return 'stale-while-revalidate';
}

async function trimCache(cache, maxEntries = MAX_ASSET_ENTRIES) {
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;
  for (let i = 0; i < excess; i++) {
    await cache.delete(keys[i]);
  }
}

// Ghi bản làm mới vào đúng cache mà caches.match sẽ trả về trước (file app shell -> cache shell),
// nếu không thì lần tải sau vẫn dùng bản cũ trong cache shell.
async function storeRefresh(request, response) {
  try {
    const shell = await caches.open(SHELL_CACHE);
    if (await shell.match(request)) {
      await shell.put(request, response);
      return;
    }
    const assets = await caches.open(ASSETS_CACHE);
    await assets.put(request, response);
    await trimCache(assets);
  } catch (e) { /* làm mới nền thất bại thì bỏ qua */ }
}

if (typeof self !== 'undefined' && self.addEventListener) {
  self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
      // Không nuốt lỗi: nếu precache hỏng thì install thất bại và SW cũ (đang chạy tốt) được giữ lại.
      // cache:'reload' bỏ qua HTTP cache để không precache JS/CSS cũ.
      caches.open(SHELL_CACHE).then((cache) => cache.addAll(
        APP_SHELL_FILES.map((url) => new Request(url, { cache: 'reload' }))
      ))
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('ongdia-') && key !== SHELL_CACHE && key !== ASSETS_CACHE)
          .map((key) => caches.delete(key))
      )).then(() => self.clients.claim())
    );
  });

  self.addEventListener('fetch', (event) => {
    const request = event.request;
    const accept = (request.headers && request.headers.get('accept')) || '';
    const strategy = strategyFor(request.url, request.method, accept);
    if (strategy === 'bypass') return;

    if (strategy === 'network-first') {
      event.respondWith(
        fetch(request).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        }).catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html')))
      );
      return;
    }

    event.respondWith(
      caches.match(request).then((cached) => {
        const refresh = fetch(request, { cache: 'no-cache' }).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            storeRefresh(request, copy);
          }
          return res;
        });
        if (cached) {
          refresh.catch(() => {});
          return cached;
        }
        return refresh;
      })
    );
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VERSION, APP_SHELL_FILES, strategyFor, trimCache };
}

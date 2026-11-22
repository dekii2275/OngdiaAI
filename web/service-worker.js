/**
 * OngdiaAI - Service Worker
 * Cache App Shell & Tài nguyên tĩnh; Bỏ qua POST API
 */
const SHELL_CACHE = 'ongdia-shell-v1';
const ASSETS_CACHE = 'ongdia-chapters-v1';

const APP_SHELL_FILES = [
  './index.html',
  './chapter02.html',
  './chapter03.html',
  './chapter04.html',
  './chapter05.html',
  './sau-con-mua.html',
  './styles.css',
  './typography.css',
  './mobile-layout.css',
  './mobile-controls.css',
  './voice-input.css',
  './radio-ai.css',
  './evacuation-map.css',
  './manifest.json',
  './assets/fonts/BeVietnamPro-Regular.ttf',
  './assets/fonts/Lora-Variable.ttf',
  './js/journey.js',
  './js/audio.js',
  './js/mobile-viewport.js',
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
  './js/voice-tts.js',
  './js/evacuation-map.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      return cache.addAll(APP_SHELL_FILES);
    }).catch((err) => {
      console.warn('[SW] Cache App Shell warning:', err);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== SHELL_CACHE && key !== ASSETS_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 1. Không bao giờ cache POST request hoặc các tuyến API
  if (event.request.method !== 'GET' || req.url.includes('/api/')) {
    return;
  }

  // 2. Cache-First đối với tài nguyên tĩnh đã lưu
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(req).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        // Cache on-demand cho ảnh và tài nguyên tĩnh
        if (req.url.match(/\.(png|jpg|jpeg|webp|svg|ttf|woff2|css|js|json)$/)) {
          const responseToCache = networkResponse.clone();
          caches.open(ASSETS_CACHE).then((cache) => {
            cache.put(req, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // Fallback khi offline hoàn toàn mà tài nguyên chưa cache
        if (req.headers.get('accept') && req.headers.get('accept').includes('text/html')) {
          return caches.match('./index.html');
        }
      });
    })
  );
});

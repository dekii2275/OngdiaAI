/**
 * OngdiaAI - API Config
 * Địa chỉ gốc của API. Mặc định '' = cùng origin (chạy `node server.js`).
 * Khi deploy tách web (Cloudflare Pages) và API (Render), sửa BASE thành
 * 'https://<api-host>' (không có dấu / cuối) và tăng VERSION trong service-worker.js.
 */
(function(root) {
  'use strict';

  var BASE = '';

  function join(base, path) {
    var b = String(base || '').replace(/\/+$/, '');
    var p = String(path || '');
    if (p && p.charAt(0) !== '/') p = '/' + p;
    return b + p;
  }

  var OngdiaApi = {
    base: BASE,
    url: function(path) { return join(OngdiaApi.base, path); },
    urlWith: join
  };

  root.OngdiaApi = OngdiaApi;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OngdiaApi;
  }
})(typeof window !== 'undefined' ? window : globalThis);

/**
 * OngdiaAI - Asset Path
 * Chọn biến thể ảnh nền theo màn hình (X.webp / X-m.webp) và tải trước ảnh khi rảnh.
 */
(function(root) {
  'use strict';

  var NARROW_QUERY = '(max-width: 900px)';
  var loaded = {};

  function isNarrow() {
    if (typeof root.matchMedia !== 'function') return false;
    try { return !!root.matchMedia(NARROW_QUERY).matches; } catch (e) { return false; }
  }

  function bg(url) {
    if (!isNarrow()) return url;
    var u = String(url);
    if (/-m\.webp(?=$|[?#])/.test(u)) return u;
    return u.replace(/\.webp(?=$|[?#])/, '-m.webp');
  }

  function prefetch(urls) {
    if (typeof root.Image !== 'function') return;
    var list = (urls || []).filter(function(u) { return u && !loaded[u]; });
    if (!list.length) return;
    var run = function() {
      list.forEach(function(u) {
        if (loaded[u]) return;
        loaded[u] = true;
        var img = new root.Image();
        img.src = u;
      });
    };
    if (typeof root.requestIdleCallback === 'function') root.requestIdleCallback(run);
    else setTimeout(run, 1500);
  }

  var AssetPath = { bg: bg, prefetch: prefetch };

  root.AssetPath = AssetPath;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AssetPath;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));

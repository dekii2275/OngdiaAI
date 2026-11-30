/**
 * OngdiaAI - Cờ chất lượng hiệu ứng
 * Quyết định mật độ mưa và rung màn hình theo cấu hình máy; tạm dừng mưa khi có modal.
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'ongdia.fx';
  var paused = false;

  function stored() {
    try {
      var v = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      return v === 'low' || v === 'high' ? v : null;
    } catch (e) { return null; }
  }

  var cached = null;

  function compute() {
    var saved = stored();
    if (saved) return saved;
    var nav = root.navigator;
    if (nav && typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3) return 'low';
    try {
      if (typeof root.matchMedia === 'function' && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
    } catch (e) { /* bỏ qua */ }
    return 'high';
  }

  // Tính một lần rồi nhớ lại: rainDensity() chạy mỗi khung hình mưa, không được đọc localStorage/matchMedia liên tục.
  function level() {
    if (cached === null) cached = compute();
    return cached;
  }

  function refresh() {
    cached = null;
    return level();
  }

  try {
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('storage', function (e) { if (!e || e.key === null || e.key === STORAGE_KEY) refresh(); });
    }
    if (typeof root.matchMedia === 'function') {
      var mq = root.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', refresh);
      else if (mq && typeof mq.addListener === 'function') mq.addListener(refresh);
    }
  } catch (e) { /* bỏ qua */ }

  var FxQuality = {
    level: level,
    refresh: refresh,
    setPaused: function (value) { paused = !!value; },
    rainDensity: function () {
      if (paused) return 0;
      return level() === 'low' ? 0.3 : 1;
    },
    allowShake: function () { return level() === 'high'; }
  };

  root.FxQuality = FxQuality;
  if (typeof module !== 'undefined' && module.exports) module.exports = FxQuality;
})(typeof window !== 'undefined' ? window : globalThis);

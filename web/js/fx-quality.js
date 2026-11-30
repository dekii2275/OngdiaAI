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

  function level() {
    var saved = stored();
    if (saved) return saved;
    var nav = root.navigator;
    if (nav && typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3) return 'low';
    try {
      if (typeof root.matchMedia === 'function' && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
    } catch (e) { /* bỏ qua */ }
    return 'high';
  }

  var FxQuality = {
    level: level,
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

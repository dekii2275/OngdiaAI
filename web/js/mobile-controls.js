/**
 * OngdiaAI - Mobile Controls Component
 * Render D-pad 4 hướng và các nút Hành động, kết nối trực tiếp với InputAdapter.
 */
(function(window, document) {
  'use strict';

  var rootEl = null;
  var currentContext = 'title';

  var MobileControls = {
    mount: function(targetContainer) {
      if (rootEl) return;

      var doc = document || (typeof window !== 'undefined' ? window.document : null);
      if (!doc) return;

      rootEl = doc.createElement('div');
      rootEl.id = 'mobile-controls-root';
      rootEl.className = 'mobile-controls-root';
      rootEl.setAttribute('aria-label', 'Bảng điều khiển cảm ứng di động');

      rootEl.innerHTML =
        '<div class="dpad-container">' +
          '<button class="dpad-btn dpad-up" data-action="move_up" aria-label="Đi lên">↑</button>' +
          '<button class="dpad-btn dpad-left" data-action="move_left" aria-label="Sang trái">←</button>' +
          '<div class="dpad-btn dpad-center" aria-hidden="true"></div>' +
          '<button class="dpad-btn dpad-right" data-action="move_right" aria-label="Sang phải">→</button>' +
          '<button class="dpad-btn dpad-down" data-action="move_down" aria-label="Đi xuống">↓</button>' +
        '</div>' +
        '<div class="action-buttons-container">' +
          '<button class="action-btn action-btn-radio" data-action="action_radio" aria-label="Mở Bộ đàm AI">' +
            '📻<span>BỘ ĐÀM</span>' +
          '</button>' +
          '<button class="action-btn action-btn-interact" data-action="action_interact" aria-label="Tương tác">' +
            '✦<span>CHỌN</span>' +
          '</button>' +
        '</div>';

      (targetContainer || doc.body).appendChild(rootEl);
      this.bindTouchEvents();
      currentContext = 'title';
      rootEl.hidden = true;
    },

    isTouchDevice: function() {
      try {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      } catch (err) { return false; }
    },

    setContext: function(ctx) {
      currentContext = ctx;
      if (!rootEl) return;
      if (this.isTouchDevice() && (ctx === 'explore' || ctx === 'minigame')) this.show();
      else this.hide();
    },

    bindTouchEvents: function() {
      if (!rootEl) return;
      var buttons = rootEl.querySelectorAll('[data-action]');

      for (var i = 0; i < buttons.length; i++) {
        var btn = buttons[i];
        var action = btn.getAttribute('data-action');
        this.attachButtonPointer(btn, action);
      }
    },

    attachButtonPointer: function(buttonElement, actionName) {
      var handleDown = function(e) {
        if (e && e.preventDefault) e.preventDefault();
        buttonElement.classList.add('active');
        if (buttonElement.setPointerCapture && e && e.pointerId !== undefined) {
          try { buttonElement.setPointerCapture(e.pointerId); } catch (err) {}
        }
        var win = typeof window !== 'undefined' ? window : null;
        if (win && win.InputAdapter) {
          win.InputAdapter.setActionState(actionName, true);
        }
      };

      var handleUp = function(e) {
        buttonElement.classList.remove('active');
        if (buttonElement.releasePointerCapture && e && e.pointerId !== undefined) {
          try { buttonElement.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        var win = typeof window !== 'undefined' ? window : null;
        if (win && win.InputAdapter) {
          win.InputAdapter.setActionState(actionName, false);
        }
      };

      buttonElement.addEventListener('pointerdown', handleDown);
      buttonElement.addEventListener('pointerup', handleUp);
      buttonElement.addEventListener('pointercancel', handleUp);
      buttonElement.addEventListener('lostpointercapture', handleUp);
    },

    show: function() {
      if (rootEl) rootEl.hidden = false;
    },

    hide: function() {
      if (rootEl) {
        rootEl.hidden = true;
        var win = typeof window !== 'undefined' ? window : null;
        if (win && win.InputAdapter) win.InputAdapter.resetAll();
      }
    },

    setMode: function(mode) {
      if (!rootEl) return;
      var radioBtn = rootEl.querySelector('.action-btn-radio');
      if (radioBtn) {
        radioBtn.style.display = (mode === 'no_radio') ? 'none' : '';
      }
    },

    destroy: function() {
      if (rootEl) {
        if (rootEl.parentNode) {
          rootEl.parentNode.removeChild(rootEl);
        }
        rootEl = null;
        currentContext = 'title';
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.MobileControls = MobileControls;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MobileControls;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this), typeof document !== 'undefined' ? document : null);

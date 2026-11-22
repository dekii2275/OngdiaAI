/**
 * OngdiaAI - Mobile Viewport & Orientation Manager
 * Quản lý kích thước viewport thực, xử lý bàn phím ảo qua VisualViewport API
 * và hiển thị banner khuyến nghị xoay ngang màn hình (Portrait Banner).
 */
(function(window, document) {
  'use strict';

  var BANNER_DISMISSED_KEY = 'ongdia_orientation_dismissed';

  var MobileViewport = {
    init: function() {
      this.updateViewportHeight();
      this.bindVisualViewport();
      this.checkOrientation();
      this.bindInputs();

      var self = this;
      if (window.addEventListener) {
        window.addEventListener('resize', function() {
          self.updateViewportHeight();
          self.checkOrientation();
        });
        window.addEventListener('orientationchange', function() {
          setTimeout(function() {
            self.updateViewportHeight();
            self.checkOrientation();
          }, 300);
        });
      }
    },

    getViewportHeight: function() {
      if (window.visualViewport) {
        return window.visualViewport.height;
      }
      return window.innerHeight;
    },

    updateViewportHeight: function() {
      var h = this.getViewportHeight();
      if (document && document.documentElement && document.documentElement.style) {
        document.documentElement.style.setProperty('--app-viewport-height', h + 'px');
      }
    },

    bindVisualViewport: function() {
      var self = this;
      if (!window.visualViewport) return;

      window.visualViewport.addEventListener('resize', function() {
        self.updateViewportHeight();
        var activeEl = document.activeElement;
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
          self.adjustForKeyboard(activeEl);
        }
      });
      window.visualViewport.addEventListener('scroll', function() {
        self.updateViewportHeight();
      });
    },

    bindInputs: function() {
      var self = this;
      if (!document || !document.addEventListener) return;
      document.addEventListener('focusin', function(e) {
        var target = e.target;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
          setTimeout(function() {
            self.adjustForKeyboard(target);
          }, 150);
        }
      });
    },

    adjustForKeyboard: function(activeInputElement) {
      if (!activeInputElement) return;

      var modalPanel = activeInputElement.closest && activeInputElement.closest('#panel, .panel, .radio-chassis, .dialogue');
      if (modalPanel) {
        modalPanel.style.maxHeight = 'calc(var(--app-viewport-height, 100dvh) - 30px)';
      }

      try {
        if (activeInputElement.scrollIntoView) {
          activeInputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } catch (err) {
        if (activeInputElement.scrollIntoView) {
          activeInputElement.scrollIntoView(false);
        }
      }
    },

    isPortrait: function() {
      if (window.matchMedia) {
        return window.matchMedia('(orientation: portrait)').matches;
      }
      return window.innerHeight > window.innerWidth;
    },

    checkOrientation: function() {
      if (window.innerWidth <= 840 && this.isPortrait()) {
        try {
          var storage = window.sessionStorage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
          if (!storage || !storage.getItem(BANNER_DISMISSED_KEY)) {
            this.showOrientationReminder();
          }
        } catch (_) {
          this.showOrientationReminder();
        }
      } else {
        if (document && document.getElementById) {
          var banner = document.getElementById('orientation-reminder-banner');
          if (banner) {
            banner.hidden = true;
          }
        }
      }
    },

    showOrientationReminder: function() {
      if (!document || !document.getElementById) return;
      var banner = document.getElementById('orientation-reminder-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'orientation-reminder-banner';
        banner.className = 'orientation-reminder-banner';
        banner.setAttribute('role', 'status');
        banner.innerHTML = '<span class="orientation-icon">↻</span>' +
          '<span class="orientation-text">Xoay ngang màn hình để quan sát bản đồ dễ dàng hơn</span>' +
          '<button id="close-orientation-banner" class="orientation-close-btn" aria-label="Đóng lời nhắc">×</button>';
        if (document.body && document.body.prepend) {
          document.body.prepend(banner);
        }

        var self = this;
        var closeBtn = document.getElementById('close-orientation-banner');
        if (closeBtn) {
          closeBtn.addEventListener('click', function() {
            self.dismissOrientationReminder();
          });
        }
      }
      banner.hidden = false;
    },

    dismissOrientationReminder: function() {
      if (document && document.getElementById) {
        var banner = document.getElementById('orientation-reminder-banner');
        if (banner) {
          banner.hidden = true;
        }
      }
      try {
        var storage = window.sessionStorage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
        if (storage) {
          storage.setItem(BANNER_DISMISSED_KEY, 'true');
        }
      } catch (_) {}
    }
  };

  window.MobileViewport = MobileViewport;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MobileViewport;
  }

  if (document && document.readyState) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() {
        MobileViewport.init();
      });
    } else {
      MobileViewport.init();
    }
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), typeof document !== 'undefined' ? document : undefined);

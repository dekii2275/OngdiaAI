/**
 * OngdiaAI - Mobile Viewport & Orientation Manager
 * Quản lý kích thước viewport thực, xử lý bàn phím ảo qua VisualViewport API
 */
(function(window, document) {
  'use strict';

  var MobileViewport = {
    init: function() {
      this.updateViewportHeight();
      this.bindVisualViewport();
      this.bindInputs();

      var self = this;
      if (window.addEventListener) {
        window.addEventListener('resize', function() {
          self.updateViewportHeight();
        });
        window.addEventListener('orientationchange', function() {
          setTimeout(function() {
            self.updateViewportHeight();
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

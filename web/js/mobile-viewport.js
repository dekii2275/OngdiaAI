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
      this.initChapterLayout();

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

    sceneArea: function(stage) {
      var scene = stage.querySelector('.chapter-scene');
      return scene && scene.clientWidth ? scene : stage;
    },

    initChapterLayout: function() {
      var stage = document.querySelector?.('.shell #stage');
      var spots = stage && stage.querySelector('#spots');
      if (!spots) return;

      var intro = stage.querySelector('#intro');
      var dialogue = stage.querySelector('#dialogue');
      var modal = document.getElementById('modal');
      var scene = document.createElement('div');
      scene.className = 'chapter-scene';
      var markers = document.createElement('div');
      markers.className = 'chapter-markers';
      markers.setAttribute('aria-hidden', 'true');
      var interaction = document.createElement('div');
      interaction.className = 'chapter-interaction';
      var actions = document.createElement('div');
      actions.className = 'chapter-actions';
      actions.setAttribute('role', 'group');
      actions.setAttribute('aria-labelledby', 'chapter-actions-label');
      var title = document.createElement('h3');
      title.id = 'chapter-actions-label';
      title.textContent = 'Việc có thể làm';
      var buttons = document.createElement('div');
      actions.append(title, buttons);
      stage.querySelectorAll('#landscape, .grade, #rain, #spots, #party, #manh-world, #minh-world, #location-toast').forEach(function(layer) {
        scene.append(layer);
      });
      scene.append(markers);
      interaction.append(stage.querySelector('#scene-caption'), stage.querySelector('#mission'), dialogue, actions);
      stage.append(scene, interaction);
      stage.classList.add('chapter-layout');

      function syncView() {
        var talking = !dialogue.hidden;
        stage.dataset.mode = intro.hidden ? (talking ? 'dialogue' : 'play') : 'intro';
        actions.hidden = !intro.hidden || talking || !modal.hidden || spots.hidden;
      }

      function syncActions() {
        var active = buttons.contains(document.activeElement) ? document.activeElement.dataset.actionFor : '';
        var pins = document.createDocumentFragment();
        var list = [];
        var count = 0;
        spots.querySelectorAll('button').forEach(function(original, index) {
          var id = original.dataset.spot || String(index);
          var button = document.createElement('button');
          button.type = 'button';
          button.dataset.actionFor = id;
          button.disabled = original.disabled;
          button.classList.toggle('chapter-action-primary', original.dataset.primary === 'true');
          var label = document.createElement('span');
          var destination = original.querySelector('.arrow-tip strong');
          var text = Array.from(original.childNodes).filter(function(node) { return node.nodeType === 3; }).map(function(node) { return node.textContent; }).join('').trim();
          label.textContent = original.getAttribute('aria-label') || text || original.textContent.trim();
          button.append(label);

          var kind = original.dataset.actionKind;
          var route = !!destination || original.classList.contains('exit');
          var clue = kind === 'clue' || kind === 'npc' || (!kind && !route);
          if (clue) {
            var number = String(++count);
            var marker = document.createElement('span');
            marker.className = 'chapter-marker';
            marker.style.left = original.style.left;
            marker.style.top = original.style.top;
            marker.textContent = number;
            pins.append(marker);
            var badge = document.createElement('span');
            badge.className = 'chapter-action-number';
            badge.textContent = number;
            badge.setAttribute('aria-hidden', 'true');
            button.prepend(badge);
          }
          if (route && original.dataset.locked === 'true') {
            var status = document.createElement('small');
            status.textContent = original.querySelector('.arrow-tip small')?.textContent || 'Cần hoàn thành mục tiêu';
            label.append(status);
          }
          if (original.classList.contains('seen') && !label.textContent.startsWith('✓')) {
            button.classList.add('chapter-action-seen');
            var seen = document.createElement('span');
            seen.className = 'chapter-action-status';
            seen.textContent = clue ? 'Đã xem' : 'Đã xong';
            label.append(seen);
          }
          button.addEventListener('click', function() { original.click(); });
          list.push(button);
        });
        list.sort(function(a, b) {
          return Number(b.classList.contains('chapter-action-primary')) - Number(a.classList.contains('chapter-action-primary'));
        });
        markers.replaceChildren(pins);
        buttons.replaceChildren(...list);
        if (active && !actions.hidden) {
          Array.from(buttons.children).find(function(button) { return button.dataset.actionFor === active; })?.focus({ preventScroll: true });
        }
      }

      var observer = new MutationObserver(syncView);
      [intro, dialogue, spots, modal].forEach(function(element) {
        observer.observe(element, { attributes: true, attributeFilter: ['hidden'] });
      });
      new MutationObserver(syncActions).observe(spots, { childList: true });
      syncView();
      syncActions();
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

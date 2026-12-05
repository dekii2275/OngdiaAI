/**
 * OngdiaAI - Mobile Viewport & Orientation Manager
 * Quản lý kích thước viewport thực, xử lý bàn phím ảo qua VisualViewport API
 */
(function(window, document) {
  'use strict';

  var cameras = new WeakMap();

  function makePortraitCamera(frame, scene, breakpoint, ratio = 16 / 9) {
    var portrait = window.matchMedia(breakpoint);
    var scroll = document.createElement('div');
    scroll.className = 'scene-camera-scroll';
    scene.before(scroll);
    scroll.append(scene);
    scene.classList.add('scene-camera-world');
    frame.classList.add('scene-camera-frame');
    frame.style.setProperty('--camera-ratio', ratio);

    var tools = document.createElement('div');
    tools.className = 'scene-camera-tools';
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', 'Góc nhìn');

    function button(label, text) {
      var control = document.createElement('button');
      control.type = 'button';
      control.setAttribute('aria-label', label);
      control.textContent = text;
      tools.append(control);
      return control;
    }
    var left = button('Nhìn sang trái', '‹');
    var overview = button('Toàn cảnh', 'Toàn cảnh');
    var right = button('Nhìn sang phải', '›');
    overview.setAttribute('aria-pressed', 'false');
    frame.append(tools);

    var center = .5;
    var width = 0;
    var sceneWidth = 0;
    var wide = false;
    var active = false;
    var enabled = () => portrait.matches && active;

    function syncArrows() {
      left.disabled = wide || scroll.scrollLeft <= 1;
      right.disabled = wide || scroll.scrollLeft + width >= sceneWidth - 1;
    }
    function focusAt(x) {
      center = x;
      if (enabled() && !wide) scroll.scrollLeft = center * sceneWidth - width / 2;
      syncArrows();
    }
    function measure() {
      width = scroll.clientWidth;
      sceneWidth = scene.offsetWidth;
      focusAt(center);
    }
    function syncAvailability() {
      frame.toggleAttribute('data-camera-active', enabled());
      measure();
    }
    function pan(direction) {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scroll.scrollBy({ left: direction * width * .75, behavior: reduced ? 'instant' : 'smooth' });
    }
    left.onclick = () => pan(-1);
    right.onclick = () => pan(1);
    overview.onclick = () => {
      wide = !wide;
      frame.toggleAttribute('data-camera-wide', wide);
      overview.setAttribute('aria-pressed', String(wide));
      overview.textContent = wide ? 'Xem gần' : 'Toàn cảnh';
      measure();
    };
    scroll.addEventListener('scroll', () => {
      if (enabled() && !wide && width && sceneWidth) center = (scroll.scrollLeft + width / 2) / sceneWidth;
      syncArrows();
    }, { passive: true });
    var observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(scene);
    portrait.addEventListener('change', syncAvailability);

    var camera = {
      enabled,
      focusAt,
      setActive(value) {
        if (value === active) return;
        active = value;
        syncAvailability();
      },
      follow(x) {
        if (!enabled() || wide || !width) return;
        var offset = x * sceneWidth - scroll.scrollLeft;
        if (offset < width * .22 || offset > width * .78) focusAt(x);
      }
    };
    cameras.set(frame, camera);
    return camera;
  }

  var MobileViewport = {
    init: function() {
      this.updateViewportHeight();
      this.bindVisualViewport();
      this.bindInputs();
      this.initChapterLayout();
      var stage = document.querySelector?.('.chapter-play > .stage');
      var world = stage && stage.querySelector('#world');
      if (world) makePortraitCamera(stage, world, '(max-width: 650px) and (orientation: portrait)', 1.5);

      var canvas = document.getElementById?.('stage-canvas');
      if (canvas) {
        var frame = document.createElement('div');
        canvas.before(frame);
        frame.append(canvas);
        var camera = makePortraitCamera(frame, canvas, '(max-width: 768px) and (orientation: portrait)');
        camera.setActive(true);
        cameras.set(canvas, camera);
      }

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

    sceneCamera: function(element) {
      return cameras.get(element);
    },

    initChapterLayout: function() {
      var stage = document.querySelector?.('.shell #stage');
      var spots = stage && stage.querySelector('#spots');
      if (!spots) return;

      var intro = stage.querySelector('#intro');
      var dialogue = stage.querySelector('#dialogue');
      var modal = document.getElementById('modal');
      var frame = document.createElement('div');
      frame.className = 'chapter-frame';
      var scene = document.createElement('div');
      scene.className = 'chapter-scene';
      var markers = document.createElement('div');
      markers.className = 'chapter-markers';
      var interaction = document.createElement('div');
      interaction.className = 'chapter-interaction';
      var actions = document.createElement('div');
      actions.className = 'chapter-actions';
      actions.setAttribute('role', 'group');
      actions.setAttribute('aria-label', 'Việc có thể làm');
      var primary = document.createElement('div');
      primary.className = 'chapter-primary';
      var more = document.createElement('details');
      more.className = 'chapter-more';
      var toggle = document.createElement('summary');
      toggle.setAttribute('aria-label', 'Các lựa chọn khác');
      toggle.className = 'mobile-more-toggle';
      toggle.innerHTML = '<span class="mobile-more-icon" aria-hidden="true"></span>';
      var buttons = document.createElement('div');
      buttons.className = 'chapter-more-list';
      more.append(toggle, buttons);
      actions.append(primary, more);
      var tools = Array.from(stage.closest('.shell').querySelectorAll('footer nav button'))
        .filter(function(button) { return button.id !== 'btn-radio-footer'; });
      stage.querySelectorAll('#landscape, .grade, #rain, #spots, #party, #manh-world, #minh-world, #minhanh-world, #location-toast').forEach(function(layer) {
        scene.append(layer);
      });
      scene.append(markers);
      frame.append(scene);
      var camera = makePortraitCamera(frame, scene, '(max-width: 760px) and (orientation: portrait)');
      var party = scene.querySelector('#party');
      interaction.append(stage.querySelector('#scene-caption'), stage.querySelector('#mission'), dialogue, actions);
      stage.append(frame, interaction);
      stage.classList.add('chapter-layout');
      var title = stage.querySelector('#scene-name');
      var lastTitle = title.textContent;

      function syncView() {
        var talking = !dialogue.hidden;
        stage.dataset.mode = intro.hidden ? (talking ? 'dialogue' : 'play') : 'intro';
        camera.setActive(intro.hidden);
        actions.hidden = !intro.hidden || talking || !modal.hidden || spots.hidden;
        markers.hidden = actions.hidden;
      }

      function syncActions() {
        if (title.textContent !== lastTitle && intro.hidden) {
          more.open = false;
          lastTitle = title.textContent;
          camera.focusAt((parseFloat(party.style.left) || 50) / 100);
        }
        var active = stage.contains(document.activeElement) ? document.activeElement.dataset.actionFor : '';
        var pins = document.createDocumentFragment();
        var list = [];
        var lead;
        var exit;
        spots.querySelectorAll('button').forEach(function(original, index) {
          var id = original.dataset.spot || String(index);
          var button = document.createElement('button');
          button.type = 'button';
          button.dataset.actionFor = id;
          button.disabled = original.disabled;
          var label = document.createElement('span');
          var destination = original.querySelector('.arrow-tip strong');
          var text = Array.from(original.childNodes).filter(function(node) { return node.nodeType === 3; }).map(function(node) { return node.textContent; }).join('').trim();
          label.textContent = original.getAttribute('aria-label') || text || original.textContent.trim();
          button.append(label);

          var kind = original.dataset.actionKind;
          var clue = kind === 'clue' || kind === 'npc';
          if (clue) {
            var marker = document.createElement('button');
            marker.type = 'button';
            marker.className = 'chapter-marker';
            marker.dataset.pinFor = id;
            marker.setAttribute('aria-label', label.textContent);
            marker.disabled = original.disabled;
            marker.style.left = original.style.left;
            marker.style.top = original.style.top;
            marker.classList.toggle('is-seen', original.classList.contains('seen'));
            marker.innerHTML = '<span aria-hidden="true"></span>';
            marker.onclick = function() { original.click(); };
            pins.append(marker);
          }
          button.addEventListener('click', function() { original.click(); });
          if (!lead && original.dataset.primary === 'true') {
            lead = button;
            lead.classList.add('chapter-action-primary');
          } else {
            list.push(button);
            if (!exit && (kind === 'exit' || kind === 'cross') && original.dataset.locked !== 'true') exit = button;
          }
        });
        if (!lead && list.length) {
          lead = exit || list[0];
          lead.classList.add('chapter-action-primary');
          list.splice(list.indexOf(lead), 1);
        }
        tools.forEach(function(tool) {
          var button = document.createElement('button');
          button.type = 'button';
          button.dataset.actionFor = tool.id;
          button.textContent = tool.getAttribute('aria-label') || Array.from(tool.childNodes)
            .filter(function(node) { return node.nodeType === 3; })
            .map(function(node) { return node.textContent; }).join('').trim() || tool.textContent.trim();
          button.onclick = function() { tool.click(); };
          list.push(button);
        });
        markers.replaceChildren(pins);
        primary.replaceChildren(...(lead ? [lead] : []));
        buttons.replaceChildren(...list);
        more.hidden = !list.length;
        if (active && !actions.hidden) {
          [lead, ...list].find(function(button) { return button?.dataset.actionFor === active; })?.focus({ preventScroll: true });
        }
      }

      var observer = new MutationObserver(syncView);
      [intro, dialogue, spots, modal].forEach(function(element) {
        observer.observe(element, { attributes: true, attributeFilter: ['hidden'] });
      });
      new MutationObserver(syncActions).observe(spots, { childList: true });
      var lastPosition;
      new MutationObserver(() => {
        var position = parseFloat(party.style.left);
        if (!Number.isFinite(position) || position === lastPosition) return;
        lastPosition = position;
        if (intro.hidden) camera.follow(position / 100);
      }).observe(party, { attributes: true, attributeFilter: ['style'] });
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

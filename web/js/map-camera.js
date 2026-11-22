/**
 * OngdiaAI - Map Camera Component
 * Điều hướng kéo pan, thu phóng và chuyển đổi tọa độ màn hình <-> thế giới cho bản đồ lớn.
 */
(function(window) {
  'use strict';

  var DRAG_THRESHOLD = 8; // pixel dịch chuyển tối thiểu để tính là kéo bản đồ

  var MapCamera = {
    create: function(options) {
      options = options || {};
      var viewportEl = options.viewportEl;
      var contentEl = options.contentEl;
      var minZoom = options.minZoom || 0.6;
      var maxZoom = options.maxZoom || 1.8;
      var bounds = options.bounds || { width: 1200, height: 800 };

      var x = 0;
      var y = 0;
      var zoom = 1.0;

      var isPointerDown = false;
      var startX = 0;
      var startY = 0;
      var originX = 0;
      var originY = 0;
      var dragging = false;

      function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
      }

      function applyTransform() {
        if (!contentEl) return;
        contentEl.style.transformOrigin = '0 0';
        contentEl.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(' + zoom + ')';
      }

      function updateBounds() {
        if (!viewportEl) {
          applyTransform();
          return;
        }
        var vw = viewportEl.clientWidth;
        var vh = viewportEl.clientHeight;
        var scaledW = bounds.width * zoom;
        var scaledH = bounds.height * zoom;

        var minX = vw - scaledW;
        var minY = vh - scaledH;

        if (minX > 0) x = (vw - scaledW) / 2;
        else x = clamp(x, minX, 0);

        if (minY > 0) y = (vh - scaledH) / 2;
        else y = clamp(y, minY, 0);

        applyTransform();
      }

      if (viewportEl) {
        viewportEl.style.touchAction = 'none';

        viewportEl.addEventListener('pointerdown', function(e) {
          isPointerDown = true;
          startX = e.clientX;
          startY = e.clientY;
          originX = x;
          originY = y;
          dragging = false;
          if (viewportEl.setPointerCapture) {
            try { viewportEl.setPointerCapture(e.pointerId); } catch (err) {}
          }
        });

        viewportEl.addEventListener('pointermove', function(e) {
          if (!isPointerDown) return;
          var dx = e.clientX - startX;
          var dy = e.clientY - startY;

          if (Math.hypot(dx, dy) > DRAG_THRESHOLD) {
            dragging = true;
          }

          if (dragging) {
            x = originX + dx;
            y = originY + dy;
            updateBounds();
          }
        });

        var finishDrag = function(e) {
          isPointerDown = false;
          if (viewportEl.releasePointerCapture) {
            try { viewportEl.releasePointerCapture(e.pointerId); } catch (err) {}
          }
          setTimeout(function() { dragging = false; }, 50);
        };

        viewportEl.addEventListener('pointerup', finishDrag);
        viewportEl.addEventListener('pointercancel', finishDrag);
      }

      updateBounds();

      return {
        pan: function(dx, dy) {
          x += dx;
          y += dy;
          updateBounds();
        },

        zoom: function(scaleDelta) {
          zoom = clamp(zoom + scaleDelta, minZoom, maxZoom);
          updateBounds();
        },

        reset: function() {
          x = 0;
          y = 0;
          zoom = 1.0;
          updateBounds();
        },

        screenToWorld: function(clientX, clientY) {
          var rect = viewportEl ? viewportEl.getBoundingClientRect() : { left: 0, top: 0 };
          var screenRelX = clientX - rect.left;
          var screenRelY = clientY - rect.top;
          return {
            x: (screenRelX - x) / zoom,
            y: (screenRelY - y) / zoom
          };
        },

        worldToScreen: function(worldX, worldY) {
          var rect = viewportEl ? viewportEl.getBoundingClientRect() : { left: 0, top: 0 };
          return {
            clientX: rect.left + x + worldX * zoom,
            clientY: rect.top + y + worldY * zoom
          };
        },

        isDragging: function() {
          return dragging;
        }
      };
    }
  };

  if (typeof window !== 'undefined') {
    window.MapCamera = MapCamera;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MapCamera;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));

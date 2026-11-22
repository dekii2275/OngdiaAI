/**
 * OngdiaAI - Input Adapter
 * Chuẩn hóa sự kiện bàn phím vật lý và cảm ứng di động thành Action State thống nhất.
 */
(function(root) {
  'use strict';

  var ACTIONS = {
    UP: 'move_up',
    DOWN: 'move_down',
    LEFT: 'move_left',
    RIGHT: 'move_right',
    INTERACT: 'action_interact',
    RADIO: 'action_radio'
  };

  var state = {};
  var listeners = [];

  var KEY_MAP = {
    'KeyW': ACTIONS.UP,
    'ArrowUp': ACTIONS.UP,
    'KeyS': ACTIONS.DOWN,
    'ArrowDown': ACTIONS.DOWN,
    'KeyA': ACTIONS.LEFT,
    'ArrowLeft': ACTIONS.LEFT,
    'KeyD': ACTIONS.RIGHT,
    'ArrowRight': ACTIONS.RIGHT,
    'KeyE': ACTIONS.INTERACT,
    'KeyR': ACTIONS.RADIO
  };

  var InputAdapter = {
    ACTIONS: ACTIONS,

    getActionState: function(action) {
      return !!state[action];
    },

    setActionState: function(action, isActive) {
      isActive = !!isActive;
      if (state[action] !== isActive) {
        state[action] = isActive;
        for (var i = 0; i < listeners.length; i++) {
          try {
            listeners[i](action, isActive, state);
          } catch (e) {
            console.error('InputAdapter listener error:', e);
          }
        }
      }
    },

    onActionChange: function(callback) {
      if (typeof callback === 'function') {
        listeners.push(callback);
      }
    },

    resetAll: function() {
      for (var key in state) {
        if (state[key]) {
          this.setActionState(key, false);
        }
      }
    },

    bindKeyboard: function() {
      var self = this;
      var win = typeof window !== 'undefined' ? window : (root && root.addEventListener ? root : null);
      var doc = typeof document !== 'undefined' ? document : (win && win.document ? win.document : null);

      if (!win || typeof win.addEventListener !== 'function') {
        return;
      }

      win.addEventListener('keydown', function(e) {
        var activeTag = (doc && doc.activeElement) ? doc.activeElement.tagName : '';
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

        var action = KEY_MAP[e.code] || KEY_MAP[e.key];
        if (action) {
          self.setActionState(action, true);
        }
      });

      win.addEventListener('keyup', function(e) {
        var action = KEY_MAP[e.code] || KEY_MAP[e.key];
        if (action) {
          self.setActionState(action, false);
        }
      });

      win.addEventListener('blur', function() {
        self.resetAll();
      });

      if (doc && typeof doc.addEventListener === 'function') {
        doc.addEventListener('visibilitychange', function() {
          if (doc.hidden) {
            self.resetAll();
          }
        });
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.InputAdapter = InputAdapter;
    InputAdapter.bindKeyboard();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = InputAdapter;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Task 1: web/js/input-adapter.js tồn tại và quản lý action state chuẩn xác', () => {
  const filePath = path.resolve(__dirname, '../web/js/input-adapter.js');
  assert.ok(fs.existsSync(filePath), 'input-adapter.js phải tồn tại');
  const content = fs.readFileSync(filePath, 'utf8');
  assert.ok(content.includes('window.InputAdapter'), 'Phải xuất đối tượng window.InputAdapter');
  assert.ok(content.includes('ACTIONS'), 'Phải định nghĩa danh mục ACTIONS');
  assert.ok(content.includes('move_left') && content.includes('move_right'), 'Phải có action di chuyển');
  assert.ok(content.includes('action_interact'), 'Phải có action tương tác');
  assert.ok(content.includes('action_radio'), 'Phải có action bộ đàm');
  assert.ok(content.includes('resetAll'), 'Phải có hàm resetAll');
});

test('Task 1 Functional: InputAdapter state transitions, listeners, and resetAll', () => {
  const filePath = path.resolve(__dirname, '../web/js/input-adapter.js');
  if (!fs.existsSync(filePath)) {
    assert.fail('input-adapter.js chưa được tạo');
  }

  // Clear require cache for isolated testing
  delete require.cache[require.resolve(filePath)];
  const InputAdapter = require(filePath);

  assert.ok(InputAdapter.ACTIONS, 'ACTIONS phải tồn tại');
  assert.equal(InputAdapter.ACTIONS.UP, 'move_up');
  assert.equal(InputAdapter.ACTIONS.DOWN, 'move_down');
  assert.equal(InputAdapter.ACTIONS.LEFT, 'move_left');
  assert.equal(InputAdapter.ACTIONS.RIGHT, 'move_right');
  assert.equal(InputAdapter.ACTIONS.INTERACT, 'action_interact');
  assert.equal(InputAdapter.ACTIONS.RADIO, 'action_radio');

  InputAdapter.resetAll();
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.UP), false);

  const events = [];
  InputAdapter.onActionChange((action, isActive, state) => {
    events.push({ action, isActive, currentUp: state[InputAdapter.ACTIONS.UP] });
  });

  InputAdapter.setActionState(InputAdapter.ACTIONS.UP, true);
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.UP), true);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { action: 'move_up', isActive: true, currentUp: true });

  // Idempotent check: setting same state does not trigger listener again
  InputAdapter.setActionState(InputAdapter.ACTIONS.UP, true);
  assert.equal(events.length, 1);

  InputAdapter.setActionState(InputAdapter.ACTIONS.INTERACT, true);
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), true);
  assert.equal(events.length, 2);

  // Test resetAll
  InputAdapter.resetAll();
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.UP), false);
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), false);
  assert.equal(events.length, 4);
});

test('Task 1 Functional: bindKeyboard ignores inputs and resets on blur/hidden', () => {
  const filePath = path.resolve(__dirname, '../web/js/input-adapter.js');
  if (!fs.existsSync(filePath)) {
    assert.fail('input-adapter.js chưa được tạo');
  }

  // Set up mock window and document environment
  const windowListeners = {};
  const docListeners = {};

  const mockWindow = {
    addEventListener: (type, handler) => {
      windowListeners[type] = windowListeners[type] || [];
      windowListeners[type].push(handler);
    }
  };

  const mockDocument = {
    activeElement: { tagName: 'BODY' },
    hidden: false,
    addEventListener: (type, handler) => {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(handler);
    }
  };

  global.window = mockWindow;
  global.document = mockDocument;

  delete require.cache[require.resolve(filePath)];
  const InputAdapter = require(filePath);
  InputAdapter.resetAll();

  // Test keydown KeyW -> UP
  windowListeners['keydown'].forEach(fn => fn({ code: 'KeyW', key: 'w' }));
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.UP), true);

  // Test keydown KeyE when activeElement is INPUT -> ignored
  mockDocument.activeElement = { tagName: 'INPUT' };
  windowListeners['keydown'].forEach(fn => fn({ code: 'KeyE', key: 'e' }));
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), false);

  // Test keydown KeyE when activeElement is TEXTAREA -> ignored
  mockDocument.activeElement = { tagName: 'TEXTAREA' };
  windowListeners['keydown'].forEach(fn => fn({ code: 'KeyE', key: 'e' }));
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), false);

  // Reset activeElement to BODY and press KeyE -> activated
  mockDocument.activeElement = { tagName: 'BODY' };
  windowListeners['keydown'].forEach(fn => fn({ code: 'KeyE', key: 'e' }));
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), true);

  // Test keyup KeyW -> UP released
  windowListeners['keyup'].forEach(fn => fn({ code: 'KeyW', key: 'w' }));
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.UP), false);
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), true);

  // Test window blur -> all keys reset
  windowListeners['blur'].forEach(fn => fn());
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.INTERACT), false);

  // Press KeyR (RADIO)
  windowListeners['keydown'].forEach(fn => fn({ code: 'KeyR', key: 'r' }));
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.RADIO), true);

  // Test document hidden (visibilitychange) -> all keys reset
  mockDocument.hidden = true;
  docListeners['visibilitychange'].forEach(fn => fn());
  assert.equal(InputAdapter.getActionState(InputAdapter.ACTIONS.RADIO), false);

  // Cleanup globals
  delete global.window;
  delete global.document;
});

test('Task 2: web/js/mobile-controls.js và web/mobile-controls.css cung cấp D-pad và Action buttons', () => {
  const jsPath = path.resolve(__dirname, '../web/js/mobile-controls.js');
  const cssPath = path.resolve(__dirname, '../web/mobile-controls.css');
  assert.ok(fs.existsSync(jsPath), 'mobile-controls.js phải tồn tại');
  assert.ok(fs.existsSync(cssPath), 'mobile-controls.css phải tồn tại');

  const jsContent = fs.readFileSync(jsPath, 'utf8');
  assert.ok(jsContent.includes('window.MobileControls'), 'Phải xuất window.MobileControls');
  assert.ok(jsContent.includes('dpad-btn'), 'Phải tạo các nút D-pad');
  assert.ok(jsContent.includes('setPointerCapture'), 'Phải dùng pointer capture để chống kẹt phím');

  const cssContent = fs.readFileSync(cssPath, 'utf8');
  assert.ok(cssContent.includes('touch-action: none'), 'Controls phải có touch-action: none để chống cuộn màn hình');
  assert.ok(cssContent.includes('.dpad-container'), 'CSS phải có class .dpad-container');
});

test('Task 2 Functional: MobileControls mount, pointer events, show/hide, setMode, and destroy', () => {
  const jsPath = path.resolve(__dirname, '../web/js/mobile-controls.js');
  if (!fs.existsSync(jsPath)) {
    assert.fail('mobile-controls.js chưa được tạo');
  }

  // Set up mock DOM element factory
  function createMockElement(tag) {
    const listeners = {};
    const classes = new Set();
    const attributes = {};
    const children = [];

    const el = {
      tagName: (tag || 'div').toUpperCase(),
      className: '',
      id: '',
      hidden: false,
      style: {},
      parentNode: null,
      children: children,
      classList: {
        add: (cls) => classes.add(cls),
        remove: (cls) => classes.delete(cls),
        contains: (cls) => classes.has(cls)
      },
      setAttribute: (k, v) => { attributes[k] = String(v); },
      getAttribute: (k) => attributes[k] || null,
      hasAttribute: (k) => k in attributes,
      appendChild: (child) => {
        child.parentNode = el;
        children.push(child);
        return child;
      },
      removeChild: (child) => {
        const idx = children.indexOf(child);
        if (idx !== -1) children.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      addEventListener: (type, fn) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      dispatch: (type, eventObj = {}) => {
        if (listeners[type]) {
          listeners[type].forEach(fn => fn({
            preventDefault: () => {},
            pointerId: 1,
            ...eventObj
          }));
        }
      },
      setPointerCapture: (id) => { el._captured = id; },
      releasePointerCapture: (id) => { el._captured = null; },
      querySelector: (sel) => {
        return el.querySelectorAll(sel)[0] || null;
      },
      querySelectorAll: (sel) => {
        const matches = [];
        function walk(node) {
          for (const c of (node.children || [])) {
            if (sel === '[data-action]' && c.getAttribute('data-action')) {
              matches.push(c);
            } else if (sel === '.action-btn-radio' && c.classList.contains('action-btn-radio')) {
              matches.push(c);
            }
            walk(c);
          }
        }
        walk(el);
        return matches;
      }
    };

    // Support innerHTML parser for the specific template in MobileControls
    Object.defineProperty(el, 'innerHTML', {
      set: (html) => {
        children.length = 0;
        // Parse buttons from html
        const btnRegex = /<button class="([^"]+)" data-action="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g;
        let m;
        while ((m = btnRegex.exec(html)) !== null) {
          const btn = createMockElement('button');
          m[1].split(/\s+/).forEach(c => btn.classList.add(c));
          btn.setAttribute('data-action', m[2]);
          btn.parentNode = el;
          children.push(btn);
        }
      }
    });

    return el;
  }

  const mockContainer = createMockElement('div');
  const mockDocument = {
    createElement: (tag) => createMockElement(tag),
    body: createMockElement('body')
  };

  const actionStates = {};
  let resetAllCalled = false;
  const mockInputAdapter = {
    setActionState: (action, val) => {
      actionStates[action] = val;
    },
    resetAll: () => {
      resetAllCalled = true;
      for (const k in actionStates) actionStates[k] = false;
    }
  };

  global.window = {
    InputAdapter: mockInputAdapter
  };
  global.document = mockDocument;

  delete require.cache[require.resolve(jsPath)];
  const MobileControls = require(jsPath);

  // Mount
  MobileControls.mount(mockContainer);

  const upBtn = mockContainer.querySelectorAll('[data-action]').find(b => b.getAttribute('data-action') === 'move_up');
  const radioBtn = mockContainer.querySelectorAll('[data-action]').find(b => b.getAttribute('data-action') === 'action_radio');
  const interactBtn = mockContainer.querySelectorAll('[data-action]').find(b => b.getAttribute('data-action') === 'action_interact');

  assert.ok(upBtn, 'Up button phải được mount');
  assert.ok(radioBtn, 'Radio button phải được mount');
  assert.ok(interactBtn, 'Interact button phải được mount');

  // Test pointerdown upBtn
  upBtn.dispatch('pointerdown', { pointerId: 42 });
  assert.equal(upBtn.classList.contains('active'), true);
  assert.equal(actionStates['move_up'], true);
  assert.equal(upBtn._captured, 42);

  // Test pointerup upBtn
  upBtn.dispatch('pointerup', { pointerId: 42 });
  assert.equal(upBtn.classList.contains('active'), false);
  assert.equal(actionStates['move_up'], false);
  assert.equal(upBtn._captured, null);

  // Test pointercancel interactBtn
  interactBtn.dispatch('pointerdown', { pointerId: 99 });
  assert.equal(actionStates['action_interact'], true);
  interactBtn.dispatch('pointercancel', { pointerId: 99 });
  assert.equal(actionStates['action_interact'], false);

  // Test setMode('no_radio')
  MobileControls.setMode('no_radio');
  assert.equal(radioBtn.style.display, 'none');
  MobileControls.setMode('default');
  assert.equal(radioBtn.style.display, '');

  // Test hide
  MobileControls.hide();
  assert.equal(resetAllCalled, true);

  // Test destroy
  MobileControls.destroy();

  // Cleanup
  delete global.window;
  delete global.document;
});


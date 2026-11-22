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

test('Task 3: web/js/map-camera.js hỗ trợ pan/zoom và quy đổi tọa độ', () => {
  const filePath = path.resolve(__dirname, '../web/js/map-camera.js');
  assert.ok(fs.existsSync(filePath), 'map-camera.js phải tồn tại');
  const content = fs.readFileSync(filePath, 'utf8');
  assert.ok(content.includes('window.MapCamera'), 'Phải xuất window.MapCamera');
  assert.ok(content.includes('screenToWorld'), 'Phải có hàm screenToWorld');
  assert.ok(content.includes('worldToScreen'), 'Phải có hàm worldToScreen');
  assert.ok(content.includes('isDragging'), 'Phải có cờ isDragging để tránh kích hoạt marker khi kéo');
  assert.ok(content.includes('clamp'), 'Phải có thuật toán clamp giới hạn bản đồ');
});

test('Task 3 Functional: MapCamera pan, clamp to bounds, zoom limits, reset, and coordinate transform', () => {
  const filePath = path.resolve(__dirname, '../web/js/map-camera.js');
  if (!fs.existsSync(filePath)) {
    assert.fail('map-camera.js chưa được tạo');
  }

  delete require.cache[require.resolve(filePath)];
  const MapCamera = require(filePath);
  assert.ok(MapCamera && typeof MapCamera.create === 'function', 'MapCamera.create phải là function');

  // Mock DOM elements
  const mockViewport = {
    clientWidth: 400,
    clientHeight: 300,
    style: {},
    getBoundingClientRect: () => ({ left: 50, top: 20, width: 400, height: 300 }),
    addEventListener: () => {},
    setPointerCapture: () => {},
    releasePointerCapture: () => {}
  };

  const mockContent = {
    style: {}
  };

  const camera = MapCamera.create({
    viewportEl: mockViewport,
    contentEl: mockContent,
    minZoom: 0.5,
    maxZoom: 2.0,
    bounds: { width: 1200, height: 800 }
  });

  // Initial transform check
  assert.equal(mockContent.style.transformOrigin, '0 0');
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(1)');

  // Pan within valid bounds (minX = 400 - 1200 = -800, minY = 300 - 800 = -500)
  camera.pan(-100, -50);
  assert.equal(mockContent.style.transform, 'translate(-100px, -50px) scale(1)');

  // Pan beyond negative limit -> should clamp to minX (-800) and minY (-500)
  camera.pan(-1000, -1000);
  assert.equal(mockContent.style.transform, 'translate(-800px, -500px) scale(1)');

  // Pan beyond positive limit -> should clamp to 0, 0
  camera.pan(2000, 2000);
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(1)');

  // Zoom within limits
  camera.zoom(0.5); // zoom 1.5 -> scaledW = 1800, minX = 400 - 1800 = -1400
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(1.5)');

  // Zoom exceeds maxZoom (2.0) -> clamped to 2.0
  camera.zoom(5.0);
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(2)');

  // Zoom below minZoom (0.5) -> clamped to 0.5
  camera.zoom(-5.0);
  // At zoom 0.5: scaledW = 600, minX = 400 - 600 = -200; scaledH = 400, minY = 300 - 400 = -100
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(0.5)');

  // Reset restores x=0, y=0, zoom=1.0
  camera.pan(-100, -100);
  camera.reset();
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(1)');

  // Coordinate transforms at x=0, y=0, zoom=1.0
  // rect.left = 50, rect.top = 20
  const worldPos = camera.screenToWorld(150, 120);
  assert.deepEqual(worldPos, { x: 100, y: 100 });

  const screenPos = camera.worldToScreen(100, 100);
  assert.deepEqual(screenPos, { clientX: 150, clientY: 120 });

  // Coordinate transforms with pan & zoom
  camera.pan(-100, -50);
  camera.zoom(0.5); // zoom = 1.5, x = -100, y = -50
  // screenToWorld: clientX = 200 -> screenRelX = 150. (150 - (-100)) / 1.5 = 250 / 1.5
  const w = camera.screenToWorld(200, 200);
  const s = camera.worldToScreen(w.x, w.y);
  assert.ok(Math.abs(s.clientX - 200) < 0.0001);
  assert.ok(Math.abs(s.clientY - 200) < 0.0001);
});

test('Task 3 Functional: MapCamera pointer events, DRAG_THRESHOLD, and isDragging state', async () => {
  const filePath = path.resolve(__dirname, '../web/js/map-camera.js');
  if (!fs.existsSync(filePath)) {
    assert.fail('map-camera.js chưa được tạo');
  }

  delete require.cache[require.resolve(filePath)];
  const MapCamera = require(filePath);

  const listeners = {};
  let capturedId = null;
  const mockViewport = {
    clientWidth: 400,
    clientHeight: 300,
    style: {},
    addEventListener: (type, fn) => {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    setPointerCapture: (id) => { capturedId = id; },
    releasePointerCapture: (id) => { capturedId = null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 })
  };

  const mockContent = {
    style: {}
  };

  const camera = MapCamera.create({
    viewportEl: mockViewport,
    contentEl: mockContent,
    bounds: { width: 1200, height: 800 }
  });

  assert.equal(camera.isDragging(), false);

  // Pointer down at (50, 50)
  listeners['pointerdown'].forEach(fn => fn({ clientX: 50, clientY: 50, pointerId: 10 }));
  assert.equal(capturedId, 10);
  assert.equal(camera.isDragging(), false);

  // Pointer move within threshold (< 8px, e.g. dx=3, dy=4 -> hypot=5)
  listeners['pointermove'].forEach(fn => fn({ clientX: 53, clientY: 54, pointerId: 10 }));
  assert.equal(camera.isDragging(), false);
  // Transform should not have changed yet because dragging is false
  assert.equal(mockContent.style.transform, 'translate(0px, 0px) scale(1)');

  // Pointer move exceeds threshold (dx=10, dy=10 -> hypot ~14.14 > 8)
  // Note: startX=50, startY=50. dx = -20, dy = -10
  listeners['pointermove'].forEach(fn => fn({ clientX: 30, clientY: 40, pointerId: 10 }));
  assert.equal(camera.isDragging(), true);
  // x = originX + dx = 0 + (-20) = -20, y = -10
  assert.equal(mockContent.style.transform, 'translate(-20px, -10px) scale(1)');

  // Pointer up finishes drag
  listeners['pointerup'].forEach(fn => fn({ clientX: 30, clientY: 40, pointerId: 10 }));
  assert.equal(capturedId, null);

  // Wait 60ms for dragging flag timeout
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(camera.isDragging(), false);
});

test('Task 4: Cả 5 chương đều nạp các module điều khiển và CSS', () => {
  const chapters = [
    'web/index.html',
    'web/chapter02.html',
    'web/chapter03.html',
    'web/chapter04.html',
    'web/chapter05.html'
  ];

  for (const rel of chapters) {
    const full = path.resolve(__dirname, '..', rel);
    const text = fs.readFileSync(full, 'utf8');
    assert.ok(text.includes('mobile-controls.css'), `${rel} phải nạp mobile-controls.css`);
    assert.ok(text.includes('input-adapter.js'), `${rel} phải nạp input-adapter.js`);
    assert.ok(text.includes('mobile-controls.js'), `${rel} phải nạp mobile-controls.js`);
  }
});

test('Task 4: game.js, chapter03.js, chapter04.js, chapter05.js tích hợp MobileControls và InputAdapter', () => {
  const jsFiles = [
    'web/js/game.js',
    'web/js/chapter03.js',
    'web/js/chapter04.js',
    'web/js/chapter05.js'
  ];

  for (const rel of jsFiles) {
    const full = path.resolve(__dirname, '..', rel);
    const text = fs.readFileSync(full, 'utf8');
    assert.ok(text.includes('MobileControls'), `${rel} phải tích hợp MobileControls`);
    assert.ok(text.includes('InputAdapter'), `${rel} phải tích hợp InputAdapter`);
  }
});





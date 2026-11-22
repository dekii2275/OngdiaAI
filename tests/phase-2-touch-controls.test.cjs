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

// tests/phase-1-responsive-shell.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Task 1: web/js/mobile-viewport.js tồn tại và cung cấp MobileViewport API', () => {
  const filePath = path.resolve(__dirname, '../web/js/mobile-viewport.js');
  assert.ok(fs.existsSync(filePath), 'mobile-viewport.js phải tồn tại');
  const content = fs.readFileSync(filePath, 'utf8');
  assert.ok(content.includes('window.MobileViewport'), 'Phải xuất đối tượng window.MobileViewport');
  assert.ok(content.includes('init'), 'Phải có hàm init');
  assert.ok(content.includes('getViewportHeight'), 'Phải có hàm getViewportHeight');
  assert.ok(content.includes('adjustForKeyboard'), 'Phải có hàm adjustForKeyboard');
  assert.ok(content.includes('showOrientationReminder'), 'Phải có hàm showOrientationReminder');
  assert.ok(content.includes('dismissOrientationReminder'), 'Phải có hàm dismissOrientationReminder');
});

test('Task 1: MobileViewport hành vi getViewportHeight, orientation và reminder banner', () => {
  // Giả lập môi trường DOM tối thiểu để kiểm thử logic hàm MobileViewport
  const mockStorage = {};
  const mockSessionStorage = {
    getItem: (key) => mockStorage[key] || null,
    setItem: (key, val) => { mockStorage[key] = String(val); }
  };

  const styleProperties = {};
  const mockDocument = {
    readyState: 'complete',
    documentElement: {
      style: {
        setProperty: (k, v) => { styleProperties[k] = v; },
        getPropertyValue: (k) => styleProperties[k]
      }
    },
    body: {
      children: [],
      prepend: function(el) { this.children.unshift(el); }
    },
    elements: {},
    getElementById: function(id) {
      if (this.elements[id]) return this.elements[id];
      for (const child of this.body.children) {
        if (child.id === id) return child;
      }
      return null;
    },
    createElement: function(tag) {
      const el = {
        tagName: tag.toUpperCase(),
        id: '',
        className: '',
        innerHTML: '',
        hidden: false,
        setAttribute: (k, v) => { el[k] = v; },
        addEventListener: (ev, handler) => { el['on' + ev] = handler; },
        closest: (sel) => null
      };
      return el;
    },
    addEventListener: () => {}
  };

  const mockWindow = {
    visualViewport: {
      height: 520,
      addEventListener: () => {}
    },
    innerHeight: 600,
    innerWidth: 400,
    addEventListener: () => {},
    matchMedia: (query) => ({
      matches: query.includes('portrait')
    })
  };

  // Nạp module mobile-viewport trong sandbox
  const filePath = path.resolve(__dirname, '../web/js/mobile-viewport.js');
  assert.ok(fs.existsSync(filePath), 'mobile-viewport.js phải tồn tại');
  const code = fs.readFileSync(filePath, 'utf8');
  
  const contextFunc = new Function('window', 'document', 'sessionStorage', code);
  contextFunc(mockWindow, mockDocument, mockSessionStorage);

  const mv = mockWindow.MobileViewport;
  assert.ok(mv, 'MobileViewport phải được gắn vào mockWindow');

  // Test getViewportHeight với visualViewport
  assert.equal(mv.getViewportHeight(), 520);
  mv.updateViewportHeight();
  assert.equal(styleProperties['--app-viewport-height'], '520px');

  // Test getViewportHeight fallback innerHeight
  mockWindow.visualViewport = null;
  assert.equal(mv.getViewportHeight(), 600);

  // Test isPortrait
  assert.equal(mv.isPortrait(), true);

  // Test showOrientationReminder
  mv.showOrientationReminder();
  const banner = mockDocument.getElementById('orientation-reminder-banner');
  assert.ok(banner, 'Banner phải được tạo');
  assert.equal(banner.hidden, false);
  assert.ok(banner.innerHTML.includes('Xoay ngang màn hình'));

  // Test dismissOrientationReminder
  mv.dismissOrientationReminder();
  assert.equal(banner.hidden, true);
  assert.equal(mockSessionStorage.getItem('ongdia_orientation_dismissed'), 'true');
});

test('Task 2: web/mobile-layout.css tồn tại và chứa các quy tắc responsive chuẩn', () => {
  const cssPath = path.resolve(__dirname, '../web/mobile-layout.css');
  assert.ok(fs.existsSync(cssPath), 'mobile-layout.css phải tồn tại');
  const content = fs.readFileSync(cssPath, 'utf8');
  assert.ok(content.includes('--app-viewport-height') || content.includes('100dvh'), 'CSS phải hỗ trợ 100dvh hoặc biến viewport động');
  assert.ok(content.includes('safe-area-inset'), 'CSS phải xử lý safe-area-inset');
  assert.ok(content.includes('orientation-reminder-banner'), 'CSS phải có style cho orientation banner');
  assert.ok(content.includes('@media'), 'CSS phải có breakpoint di động');
  assert.ok(content.includes('.radio-modal'), 'CSS phải có style điều chỉnh radio-modal trên di động');
});

test('Task 3: Cả 6 trang HTML đều tích hợp mobile-layout.css và mobile-viewport.js', () => {
  const htmlFiles = [
    'web/index.html',
    'web/chapter02.html',
    'web/chapter03.html',
    'web/chapter04.html',
    'web/chapter05.html',
    'web/sau-con-mua.html'
  ];

  for (const relPath of htmlFiles) {
    const fullPath = path.resolve(__dirname, '..', relPath);
    assert.ok(fs.existsSync(fullPath), `${relPath} phải tồn tại`);
    const content = fs.readFileSync(fullPath, 'utf8');
    assert.ok(content.includes('mobile-layout.css'), `${relPath} phải nạp mobile-layout.css`);
    assert.ok(content.includes('mobile-viewport.js'), `${relPath} phải nạp mobile-viewport.js`);
    assert.ok(content.includes('viewport-fit=cover'), `${relPath} phải cấu hình viewport-fit=cover`);
  }
});

test('Task 4: Kiểm tra khả năng tiếp cận và thuộc tính an toàn của các modal trên di động', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../web/mobile-layout.css'), 'utf8');
  assert.ok(css.includes('overflow-y: auto'), 'Modal phải có thuộc tính scroll dọc');
  assert.ok(css.includes('font-size: 16px'), 'Input/textarea trên mobile phải có font tối thiểu 16px để chống auto-zoom');
});




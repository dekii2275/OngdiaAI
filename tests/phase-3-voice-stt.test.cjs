const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Task 1: web/js/voice-input.js tồn tại và cung cấp VoiceInput API', () => {
  const filePath = path.resolve(__dirname, '../web/js/voice-input.js');
  assert.ok(fs.existsSync(filePath), 'voice-input.js phải tồn tại');
  const content = fs.readFileSync(filePath, 'utf8');
  assert.ok(content.includes('window.VoiceInput'), 'Phải xuất window.VoiceInput');
  assert.ok(content.includes('isSupported'), 'Phải có hàm isSupported');
  assert.ok(content.includes('attach'), 'Phải có hàm attach');
  assert.ok(content.includes('stopAll'), 'Phải có hàm stopAll');
  assert.ok(content.includes('vi-VN'), 'Mặc định ngôn ngữ phải là tiếng Việt vi-VN');
  assert.ok(!content.includes('fetch('), 'Không được tự ý gửi audio lên server bên ngoài');
});

test('Task 1: VoiceInput insertText chèn an toàn đúng vị trí con trỏ và phát sự kiện input', () => {
  const VoiceInput = require('../web/js/voice-input.js');

  // Case 1: Chèn vào ô rỗng
  let dispatched = [];
  const fakeInput1 = {
    value: '',
    selectionStart: 0,
    selectionEnd: 0,
    setSelectionRange(s, e) {
      this.selectionStart = s;
      this.selectionEnd = e;
    },
    dispatchEvent(ev) {
      dispatched.push(ev.type || ev);
    }
  };

  VoiceInput.insertText(fakeInput1, 'Xin chào');
  assert.equal(fakeInput1.value, 'Xin chào');
  assert.equal(fakeInput1.selectionStart, 8);
  assert.ok(dispatched.includes('input'));

  // Case 2: Chèn tiếp vào cuối chuỗi có sẵn (tự thêm dấu cách trước)
  dispatched = [];
  VoiceInput.insertText(fakeInput1, 'Việt Nam');
  assert.equal(fakeInput1.value, 'Xin chào Việt Nam');
  assert.equal(fakeInput1.selectionStart, 17);
  assert.ok(dispatched.includes('input'));

  // Case 3: Chèn vào giữa chuỗi (caret ở giữa)
  dispatched = [];
  const fakeInput2 = {
    value: 'Tôi yêu đất nước',
    selectionStart: 7, // ngay sau "Tôi yêu"
    selectionEnd: 7,
    setSelectionRange(s, e) {
      this.selectionStart = s;
      this.selectionEnd = e;
    },
    dispatchEvent(ev) {
      dispatched.push(ev.type || ev);
    }
  };
  VoiceInput.insertText(fakeInput2, 'quê hương');
  assert.equal(fakeInput2.value, 'Tôi yêu quê hương đất nước');
  assert.ok(dispatched.includes('input'));

  // Case 4: Thay thế phần bôi đen (selection)
  dispatched = [];
  const fakeInput3 = {
    value: 'Xin chào thế giới',
    selectionStart: 9, // "thế giới"
    selectionEnd: 17,
    setSelectionRange(s, e) {
      this.selectionStart = s;
      this.selectionEnd = e;
    },
    dispatchEvent(ev) {
      dispatched.push(ev.type || ev);
    }
  };
  VoiceInput.insertText(fakeInput3, 'bạn nhỏ');
  assert.equal(fakeInput3.value, 'Xin chào bạn nhỏ');
  assert.ok(dispatched.includes('input'));

  // Case 5: Input không có selectionStart / selectionEnd
  const fakeInput4 = {
    value: 'Đang làm bài',
    dispatchEvent() {}
  };
  VoiceInput.insertText(fakeInput4, 'tập');
  assert.equal(fakeInput4.value, 'Đang làm bài tập');
});

test('Task 1: VoiceInput attach và button fallback khi trình duyệt không hỗ trợ Web Speech', () => {
  const VoiceInput = require('../web/js/voice-input.js');

  const fakeBtn = {
    disabled: false,
    title: '',
    classList: {
      classes: new Set(),
      add(cls) { this.classes.add(cls); },
      remove(cls) { this.classes.delete(cls); },
      contains(cls) { return this.classes.has(cls); }
    },
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {}
  };

  const fakeInput = { value: '', dispatchEvent() {} };

  // Môi trường Node.js không có SpeechRecognition -> isSupported() = false
  assert.equal(VoiceInput.isSupported(), false);

  VoiceInput.attach({
    input: fakeInput,
    button: fakeBtn
  });

  assert.equal(fakeBtn.disabled, true);
  assert.ok(fakeBtn.classList.contains('voice-not-supported'));
  assert.ok(fakeBtn.title.includes('Trình duyệt chưa hỗ trợ'));
});

test('Task 1: VoiceInput stopAll an toàn khi không có phiên nghe nào', () => {
  const VoiceInput = require('../web/js/voice-input.js');
  assert.doesNotThrow(() => {
    VoiceInput.stopAll();
  });
});

test('Task 1: VoiceInput vòng đời SpeechRecognition đầy đủ khi có hỗ trợ Web Speech', () => {
  const VoiceInput = require('../web/js/voice-input.js');

  let instanceCount = 0;
  let lastInstance = null;

  class MockSpeechRecognition {
    constructor() {
      this.lang = '';
      this.continuous = false;
      this.interimResults = false;
      this.maxAlternatives = 1;
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      this.started = false;
      this.stopped = false;
      instanceCount++;
      lastInstance = this;
    }
    start() {
      this.started = true;
      if (this.onstart) this.onstart();
    }
    stop() {
      this.stopped = true;
      if (this.onend) this.onend();
    }
  }

  const origWindow = global.window;
  global.window = {
    SpeechRecognition: MockSpeechRecognition,
    VoiceInput: VoiceInput
  };

  try {
    assert.equal(VoiceInput.isSupported(), true);

    const listeners = new Map();
    const fakeBtn = {
      disabled: false,
      title: '',
      classList: {
        classes: new Set(),
        add(cls) { this.classes.add(cls); },
        remove(cls) { this.classes.delete(cls); },
        contains(cls) { return this.classes.has(cls); }
      },
      addEventListener(event, fn) {
        listeners.set(event, fn);
      },
      removeEventListener(event, fn) {
        if (listeners.get(event) === fn) listeners.delete(event);
      },
      attributes: {},
      setAttribute(name, val) { this.attributes[name] = val; }
    };

    const fakeInput = {
      value: '',
      selectionStart: 0,
      selectionEnd: 0,
      setSelectionRange(s, e) {
        this.selectionStart = s;
        this.selectionEnd = e;
      },
      dispatchEvent() {}
    };

    const statuses = [];
    VoiceInput.attach({
      input: fakeInput,
      button: fakeBtn,
      onStatus: (st) => statuses.push(st)
    });

    assert.ok(listeners.has('click'), 'Nút mic phải được gắn sự kiện click');

    // Giả lập người dùng bấm nút mic
    const clickHandler = listeners.get('click');
    clickHandler({ preventDefault() {} });

    assert.ok(lastInstance, 'Instance SpeechRecognition phải được tạo');
    assert.equal(lastInstance.lang, 'vi-VN');
    assert.equal(lastInstance.continuous, false);
    assert.equal(lastInstance.interimResults, true);
    assert.equal(lastInstance.started, true);
    assert.ok(fakeBtn.classList.contains('listening'));
    assert.ok(statuses.includes('listening'));

    // Giả lập nhận kết quả nhận diện
    lastInstance.onresult({
      resultIndex: 0,
      results: [
        Object.assign([{ transcript: 'bình yên' }], { isFinal: true })
      ]
    });
    assert.equal(fakeInput.value, 'bình yên');

    // Bấm nút mic lần nữa để dừng
    clickHandler({ preventDefault() {} });
    assert.equal(lastInstance.stopped, true);
    assert.ok(!fakeBtn.classList.contains('listening'));
    assert.ok(statuses.includes('idle'));

    // Detach
    VoiceInput.detach(fakeInput);
    assert.equal(listeners.has('click'), false, 'Detach phải gỡ bỏ listener');
  } finally {
    global.window = origWindow;
  }
});

test('Task 2: web/voice-input.css tồn tại và chứa style chỉ báo ghi âm', () => {
  const cssPath = path.resolve(__dirname, '../web/voice-input.css');
  assert.ok(fs.existsSync(cssPath), 'voice-input.css phải tồn tại');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.ok(css.includes('.voice-mic-btn'), 'Phải có class .voice-mic-btn');
  assert.ok(css.includes('.listening'), 'Phải có trạng thái .listening');
  assert.ok(css.includes('@keyframes'), 'Phải có hiệu ứng nhấp nháy/sóng âm');
});

test('Task 3: Cả 5 file HTML entrypoints đều nạp voice-input.css và voice-input.js', () => {
  const htmlFiles = [
    '../web/index.html',
    '../web/chapter02.html',
    '../web/chapter03.html',
    '../web/chapter04.html',
    '../web/chapter05.html'
  ];
  for (const relPath of htmlFiles) {
    const content = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');
    assert.ok(content.includes('voice-input.css'), `${relPath} phải nạp voice-input.css`);
    assert.ok(content.includes('js/voice-input.js'), `${relPath} phải nạp js/voice-input.js`);
  }
});

test('Task 3: radio-ai.js và các chapter debriefs tích hợp VoiceInput.attach', () => {
  const radioJs = fs.readFileSync(path.resolve(__dirname, '../web/js/radio-ai.js'), 'utf8');
  assert.ok(radioJs.includes('VoiceInput.attach'), 'radio-ai.js phải gọi VoiceInput.attach vào ô chat');
  assert.ok(radioJs.includes('radio-mic-btn'), 'radio-ai.js phải có id radio-mic-btn');
  assert.ok(radioJs.includes('type="button"'), 'radio-mic-btn phải có type="button"');

  const files = [
    '../web/js/game.js',
    '../web/js/chapter02.js',
    '../web/js/chapter03.js',
    '../web/js/chapter04.js',
    '../web/js/chapter05.js'
  ];
  for (const relPath of files) {
    const code = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');
    assert.match(code, /VoiceInput(?:\.|\?\.)attach/, `${relPath} phải gọi VoiceInput.attach`);
    assert.ok(code.includes('voice-mic-btn') || code.includes('btn-mic-debrief'), `${relPath} phải có nút mic`);
    assert.ok(code.includes('voice-input-wrapper'), `${relPath} phải bao bọc ô nhập và mic trong .voice-input-wrapper`);
  }
});



/**
 * OngdiaAI - Speech-to-Text Voice Input Engine
 * Tích hợp nhận diện giọng nói tiếng Việt (vi-VN) qua Web Speech Recognition API
 * Hỗ trợ chèn transcript an toàn, không auto-submit, có fallback gõ tay.
 */
(function(root) {
  'use strict';

  function _getSpeechRecognition() {
    if (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) {
      return window.SpeechRecognition || window.webkitSpeechRecognition;
    }
    if (typeof global !== 'undefined' && global.window && (global.window.SpeechRecognition || global.window.webkitSpeechRecognition)) {
      return global.window.SpeechRecognition || global.window.webkitSpeechRecognition;
    }
    if (typeof global !== 'undefined' && (global.SpeechRecognition || global.webkitSpeechRecognition)) {
      return global.SpeechRecognition || global.webkitSpeechRecognition;
    }
    return null;
  }

  var activeSession = null;
  var attachedInputs = new Map();

  var VoiceInput = {
    isSupported: function() {
      return !!_getSpeechRecognition();
    },

    attach: function(options) {
      if (!options || !options.input) return;
      var inputEl = options.input;
      var btnEl = options.button;
      var lang = options.lang || 'vi-VN';
      var onStatus = options.onStatus || function() {};
      var onError = options.onError || function() {};

      if (!this.isSupported()) {
        if (btnEl) {
          btnEl.disabled = true;
          btnEl.title = 'Trình duyệt chưa hỗ trợ nhận diện giọng nói. Bạn có thể gõ phím bình thường.';
          if (btnEl.classList && btnEl.classList.add) {
            btnEl.classList.add('voice-not-supported');
          }
        }
        return;
      }

      var self = this;
      var recognition = null;
      var isListening = false;

      function createRecognition() {
        var SpeechRec = _getSpeechRecognition();
        var rec = new SpeechRec();
        rec.lang = lang;
        rec.continuous = false; // Một phiên ngắn theo spec MVP
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onstart = function() {
          isListening = true;
          if (btnEl) {
            if (btnEl.classList && btnEl.classList.add) {
              btnEl.classList.add('listening');
            }
            if (typeof btnEl.setAttribute === 'function') {
              btnEl.setAttribute('aria-label', 'Đang nghe tiếng Việt... Chạm để dừng');
            }
          }
          onStatus('listening');
        };

        rec.onresult = function(event) {
          var interimTranscript = '';
          var finalTranscript = '';

          for (var i = event.resultIndex; i < event.results.length; ++i) {
            var item = event.results[i];
            if (item.isFinal) {
              finalTranscript += item[0].transcript;
            } else {
              interimTranscript += item[0].transcript;
            }
          }

          if (finalTranscript) {
            self.insertText(inputEl, finalTranscript.trim());
          }
        };

        rec.onerror = function(event) {
          isListening = false;
          if (btnEl && btnEl.classList && btnEl.classList.remove) {
            btnEl.classList.remove('listening');
          }
          var err = (event && event.error) ? event.error : (event || 'unknown');
          onError(err);
          onStatus('error', err);
        };

        rec.onend = function() {
          isListening = false;
          if (btnEl) {
            if (btnEl.classList && btnEl.classList.remove) {
              btnEl.classList.remove('listening');
            }
            if (typeof btnEl.setAttribute === 'function') {
              btnEl.setAttribute('aria-label', 'Nhập bằng giọng nói (Micro)');
            }
          }
          activeSession = null;
          onStatus('idle');
        };

        return rec;
      }

      var toggleMic = function(e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();

        if (isListening) {
          if (recognition) recognition.stop();
        } else {
          self.stopAll();
          recognition = createRecognition();
          activeSession = recognition;
          try {
            recognition.start();
          } catch (err) {
            onError(err);
          }
        }
      };

      if (btnEl && typeof btnEl.addEventListener === 'function') {
        btnEl.addEventListener('click', toggleMic);
      }

      attachedInputs.set(inputEl, {
        button: btnEl,
        toggle: toggleMic,
        getRecognition: function() { return recognition; }
      });
    },

    insertText: function(inputElement, textToInsert) {
      if (!inputElement || !textToInsert) return;

      var currentVal = inputElement.value || '';
      var startPos = inputElement.selectionStart;
      var endPos = inputElement.selectionEnd;

      if (typeof startPos === 'number' && typeof endPos === 'number') {
        var before = currentVal.substring(0, startPos);
        var after = currentVal.substring(endPos);
        var spacerBefore = (before.length > 0 && !before.endsWith(' ')) ? ' ' : '';
        var spacerAfter = (after.length > 0 && !after.startsWith(' ')) ? ' ' : '';

        inputElement.value = before + spacerBefore + textToInsert + spacerAfter + after;
        var newPos = startPos + spacerBefore.length + textToInsert.length;
        if (typeof inputElement.setSelectionRange === 'function') {
          inputElement.setSelectionRange(newPos, newPos);
        }
      } else {
        var spacer = (currentVal.length > 0 && !currentVal.endsWith(' ')) ? ' ' : '';
        inputElement.value = currentVal + spacer + textToInsert;
      }

      // Phát sự kiện input để các logic kiểm tra form nhận biết
      if (typeof inputElement.dispatchEvent === 'function') {
        var event;
        if (typeof Event !== 'undefined') {
          event = new Event('input', { bubbles: true });
        } else {
          event = { type: 'input', bubbles: true };
        }
        inputElement.dispatchEvent(event);
      }
    },

    stopAll: function() {
      if (activeSession) {
        try {
          activeSession.stop();
        } catch (e) {}
        activeSession = null;
      }
    },

    detach: function(inputElement) {
      var record = attachedInputs.get(inputElement);
      if (record && record.button && typeof record.button.removeEventListener === 'function') {
        record.button.removeEventListener('click', record.toggle);
      }
      attachedInputs.delete(inputElement);
    }
  };

  if (typeof window !== 'undefined') {
    window.VoiceInput = VoiceInput;
  }
  if (typeof root !== 'undefined') {
    root.VoiceInput = VoiceInput;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = VoiceInput;
  }
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this)));

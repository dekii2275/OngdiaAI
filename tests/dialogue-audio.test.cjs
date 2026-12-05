const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const web = join(__dirname, '../web');

test('game pages keep sound controls and dialogue without loading a speech synthesizer', () => {
  for (const page of ['index', 'chapter02', 'chapter03', 'chapter04', 'chapter05', 'sau-con-mua']) {
    const html = readFileSync(join(web, page + '.html'), 'utf8');
    const scriptName = page === 'index' ? 'game' : page === 'sau-con-mua' ? 'sau-con-mua-ui' : page;
    const script = readFileSync(join(web, 'js', scriptName + '.js'), 'utf8');
    assert.match(html, /id="(?:btn-)?sound"/, page);
    assert.match(html, /id="(?:line|speech-text)"[^>]*aria-live="polite"/, page);
    assert.doesNotMatch(html, /voice-tts|sau-con-mua-speech|voice-toggle|btn-repeat-speech/, page);
    assert.doesNotMatch(script, /VoiceTTS|VietnameseSpeechEngine|speechSynthesis|toggle-voice/, page);
  }
});

test('PWA precaches game audio and microphone input without speech synthesis scripts', () => {
  const { APP_SHELL_FILES } = require('../web/service-worker.js');
  assert.ok(APP_SHELL_FILES.includes('./js/audio.js'));
  assert.ok(APP_SHELL_FILES.includes('./js/voice-input.js'));
  assert.ok(APP_SHELL_FILES.includes('./js/sau-con-mua-ambient.js'));
  assert.doesNotMatch(APP_SHELL_FILES.join('\n'), /voice-tts|sau-con-mua-speech/);
});

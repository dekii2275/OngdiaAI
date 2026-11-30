const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const webDir = path.resolve(__dirname, '../web');

function listCss(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listCss(full));
    else if (entry.name.endsWith('.css')) out.push(full);
  }
  return out;
}

// Chữ trang trí vẽ trong lớp `.props` (aria-hidden) của web/styles.css co giãn theo cảnh,
// không phải chữ UI đọc được nên được miễn sàn 12px. Chỉ miễn đúng các selector này.
const DECORATIVE_PROP_SELECTORS = new Set([
  '.wall-clock span',
  '.wall-poster',
  '.wall-poster.timetable',
]);

test('Không có font-size px nhỏ hơn 12 trong CSS', () => {
  const bad = [];
  for (const file of listCss(webDir)) {
    const css = fs.readFileSync(file, 'utf8');
    for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = rule[1].trim();
      if (DECORATIVE_PROP_SELECTORS.has(selector)) continue;
      for (const m of rule[2].matchAll(/font(?:-size)?:\s*(?:[a-z0-9 ]*\s)?(\d+(?:\.\d+)?)px/g)) {
        if (parseFloat(m[1]) < 12) bad.push(`${path.relative(webDir, file)}:${selector}:${m[1]}`);
      }
    }
  }
  assert.deepEqual(bad, [], `Cỡ chữ dưới 12px: ${bad.join(', ')}`);
});

test('Không có font-size inline nhỏ hơn 12px trong JS (trừ chữ trang trí của props hành lang)', () => {
  // game.js: chú thích "Chậu cây ngã" và dải hành lang nằm trong `.prop` của lớp #props aria-hidden.
  const decorativeLines = { 'game.js': [/hallway-obstacle/, /hallway-runner/] };
  const bad = [];
  for (const name of fs.readdirSync(path.join(webDir, 'js')).filter((n) => n.endsWith('.js'))) {
    const lines = fs.readFileSync(path.join(webDir, 'js', name), 'utf8').split(String.fromCharCode(10));
    lines.forEach((line, i) => {
      if ((decorativeLines[name] || []).some((re) => re.test(line))) return;
      for (const m of line.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
        if (parseFloat(m[1]) < 12) bad.push(`${name}:${i + 1}:${m[1]}`);
      }
    });
  }
  assert.deepEqual(bad, [], `font-size inline dưới 12px: ${bad.join(', ')}`);
});

test('Không còn banner xoay ngang', () => {
  const js = fs.readFileSync(path.join(webDir, 'js/mobile-viewport.js'), 'utf8');
  const css = fs.readFileSync(path.join(webDir, 'mobile-layout.css'), 'utf8');
  assert.ok(!js.includes('orientation-reminder-banner'), 'mobile-viewport.js không được tạo banner xoay ngang');
  assert.ok(!css.includes('.orientation-reminder-banner'), 'mobile-layout.css không được còn style banner xoay ngang');
});

test('Nút header Chương 02–05 có nhãn ẩn được trên màn hẹp', () => {
  for (const n of ['02', '03', '04', '05']) {
    const html = fs.readFileSync(path.join(webDir, `chapter${n}.html`), 'utf8');
    const header = html.match(/<header[\s\S]*?<\/header>/);
    assert.ok(header, `chapter${n}.html phải có <header>`);
    assert.ok(header[0].includes('class="label"'), `chapter${n}.html: nút header phải bọc chữ trong <span class="label">`);
    const css = fs.readFileSync(path.join(webDir, `chapter${n}.css`), 'utf8').replace(/\s+/g, '');
    assert.ok(css.includes('.header-controls.label{display:none'), `chapter${n}.css phải ẩn .label trên màn hẹp`);
  }
});

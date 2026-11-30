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

test('Không có font-size px nhỏ hơn 12 trong CSS', () => {
  const bad = [];
  for (const file of listCss(webDir)) {
    const css = fs.readFileSync(file, 'utf8');
    for (const m of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
      if (parseFloat(m[1]) < 12) bad.push(`${path.relative(webDir, file)}:${m[1]}`);
    }
  }
  assert.deepEqual(bad, [], `Cỡ chữ dưới 12px: ${bad.join(', ')}`);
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

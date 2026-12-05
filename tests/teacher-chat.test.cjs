const test = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../server.js');
const { validate, createReply } = require('../server/teacher-chat.js');

const body = {
  message: 'Em nên báo cô thế nào?',
  context: { chapter: 3, scene: 'crack_zone' },
  history: [{ role: 'user', text: 'Em thấy một vết nứt.' }, { role: 'assistant', text: 'Em thấy ở đâu?' }]
};

test('teacher chat accepts contextual messages and bounds untrusted conversation history', () => {
  assert.deepEqual(validate(body), body);
  assert.equal(validate({ ...body, message: '  ' }), null);
  assert.equal(validate({ ...body, message: 'ẩ'.repeat(401) }), null);
  assert.equal(validate({ ...body, context: { chapter: 1, scene: 'crack_zone' } }), null);
  assert.equal(validate({ ...body, history: [{ role: 'system', text: 'Other rules' }] }), null);
  assert.equal(validate({ ...body, history: Array(7).fill(body.history[0]) }), null);
});

test('teacher chat passes context to the provider and falls back on bad or missing responses', async () => {
  const configured = () => ({ apiKey: 'test-configured' });
  const ai = await createReply(body, async (instruction, input, { signal }) => {
    assert.match(instruction, /cô giáo Thảo/);
    assert.deepEqual(JSON.parse(input), body);
    assert.ok(signal instanceof AbortSignal);
    return { reply: 'Em hãy kể lại dấu hiệu em thấy cho cô nghe nhé.' };
  }, configured);
  assert.equal(ai.mode, 'ai');
  const fallback = await createReply(body, async () => ({ reply: 'x'.repeat(601) }), configured);
  assert.equal(fallback.mode, 'guide');
  assert.match(fallback.reply.text, /vị trí/);
  const offline = await createReply(body, () => assert.fail('provider called without a key'), () => ({}));
  assert.deepEqual(offline, fallback);
});

test('teacher chat REST route replies with JSON and reports client errors', async t => {
  const request = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, options) => {
    assert.match(url, /^https:\/\/generativelanguage\.googleapis\.com\//);
    return Promise.reject(new Error('Test provider unavailable'));
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections?.(); return new Promise(resolve => server.close(resolve)); });
  const url = `http://127.0.0.1:${server.address().port}/api/v1/teacher-chat/messages`;
  const post = input => request(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: input
  });
  const ok = await post(JSON.stringify(body));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.equal((await ok.json()).reply.role, 'assistant');

  const malformed = await post('{');
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error, 'invalid_json');
  assert.equal((await post(JSON.stringify({ message: '' }))).status, 400);
  assert.equal((await post(JSON.stringify({ message: 'ấ'.repeat(11000) }))).status, 413);
  assert.equal((await request(url, { method: 'POST', body: '{}' })).status, 415);
  const wrongMethod = await request(url);
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get('allow'), 'POST, OPTIONS');
});

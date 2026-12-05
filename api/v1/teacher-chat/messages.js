'use strict';
// POST /api/v1/teacher-chat/messages — Cô Thảo trò chuyện gợi ý.
const { validate, createReply } = require('../../../server/teacher-chat.js');
const { guide } = require('../../../web/js/teacher-chat-guide.js');
const { ensureGeminiEnv, applyCors, sendJson, readJsonBody } = require('../../_lib/json-route.js');

const MAX_TEACHER_BODY_BYTES = 20 * 1024;

module.exports = async function teacherChatVercelHandler(req, res) {
  ensureGeminiEnv();
  if (applyCors(req, res)) return;
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.writeHead(204);
    return res.end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendJson(res, 405, { error: 'method_not_allowed' });
  }
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return sendJson(res, 415, { error: 'json_required' });
  }
  let body;
  try {
    body = await readJsonBody(req, MAX_TEACHER_BODY_BYTES);
  } catch (e) {
    if (e && e.status === 413) return sendJson(res, 413, { error: 'payload_too_large' });
    return sendJson(res, 400, { error: 'invalid_json' });
  }
  const payload = validate(body);
  if (!payload) return sendJson(res, 400, { error: 'invalid_message' });

  const response = await createReply(payload).catch(() => ({
    reply: { role: 'assistant', text: guide(payload.message, payload.context, payload.history) },
    mode: 'guide'
  }));
  return sendJson(res, 200, response);
};

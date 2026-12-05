'use strict';
// POST /api/radio/chat — Bộ đàm cứu hộ AI.
const { handleRadioChat } = require('../../server/radio-ai-handler.js');
const { jsonRoute } = require('../_lib/json-route.js');

module.exports = jsonRoute(data => handleRadioChat({
  channel: data.channel || 'minh_anh',
  playerName: data.playerName || 'Bạn',
  message: data.message || '',
  chapter: Number(data.chapter || 3),
  scene: data.scene || ''
}));

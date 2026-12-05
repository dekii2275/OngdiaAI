'use strict';
// POST /api/debrief/evaluate — Khảo hạch qua chương.
const { handleChapterDebrief } = require('../../server/debrief-ai-handler.js');
const { jsonRoute } = require('../_lib/json-route.js');

module.exports = jsonRoute(data => handleChapterDebrief({
  chapter: data.chapter,
  question: data.question,
  playerAnswer: data.playerAnswer !== undefined ? data.playerAnswer : data.player_answer
}));

'use strict';
// POST /api/sau-con-mua/npc-reply — NPC trả lời trong "Sau Cơn Mưa".
const { selectNpcReply } = require('../../server/ai-bridge.js');
const { jsonRoute } = require('../_lib/json-route.js');

module.exports = jsonRoute(data => selectNpcReply({
  requestId: data.request_id || 'req-' + Date.now(),
  stageRevision: Number(data.stage_revision || 0),
  playerText: String(data.player_text || '')
}));

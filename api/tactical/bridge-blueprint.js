'use strict';
// POST /api/tactical/bridge-blueprint — Phác đồ vượt cầu tre.
const { handleBridgeBlueprint } = require('../../server/debrief-ai-handler.js');
const { jsonRoute } = require('../_lib/json-route.js');

module.exports = jsonRoute(data => handleBridgeBlueprint({
  inspectionData: data.inspectionData,
  inspection: data.inspection
}));

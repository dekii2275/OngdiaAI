'use strict';
// POST /api/tactical/incident-dispatch — Bức điện cứu nạn Huyện.
const { handleIncidentDispatch } = require('../../server/debrief-ai-handler.js');
const { jsonRoute } = require('../_lib/json-route.js');

module.exports = jsonRoute(data => handleIncidentDispatch({
  hazards: data.hazards
}));

'use strict';
// POST /api/medical/triage-solver — Cố vấn y tế 3 ca khủng hoảng.
const { handleMedicalTriage } = require('../../server/debrief-ai-handler.js');
const { jsonRoute } = require('../_lib/json-route.js');

module.exports = jsonRoute(data => handleMedicalTriage({
  caseId: data.caseId !== undefined ? data.caseId : data.case_id,
  solutionText: data.solutionText !== undefined ? data.solutionText : data.solution_text
}));

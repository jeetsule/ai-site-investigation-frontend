import apiClient from "./client";

// ── Report generation ─────────────────────────────────────────────────────────

/**
 * Generates a SIR report using OpenAI.
 * GIS portal is resolved internally by the backend from county + state
 * already stored on the SirReport — no gisPortalId needed from the client.
 *
 * @param {Object} payload    - CreateSirRequest body
 * @param {string} [reportId] - SirReportId (Guid)
 * @param {string} mode       - PromptMode: "Strict" | "Demo"
 */
export function generateSir(payload, reportId = undefined, mode = "Demo") {
  return apiClient.post("/api/openai/generate-sir", payload, {
    params: { reportId, mode },
  });
}

/**
 * Queues report generation for a saved report (Hangfire job on SirService).
 * Returns 202 { reportId, jobId, reused }. If a generation is already running
 * for the report, the same job is returned.
 * @param {string} reportId - SirReportId (Guid)
 */
export function queueGeneration(reportId) {
  return apiClient.post(`/api/sir/${reportId}/generate`);
}

/**
 * { status: NotStarted|Queued|Running|Completed|Failed|Cancelled,
 *   stage: EnsuringFacts|WaitingForFacts|Generating, error, retrying, warnings[] }
 * @param {string} reportId - SirReportId (Guid)
 */
export function getGenerationStatus(reportId) {
  return apiClient.get(`/api/sir/${reportId}/generation-status`);
}

// ── Report save ───────────────────────────────────────────────────────────────

export function saveGeneratedSir(payload) {
  return apiClient.post("/api/sir/save-generated", payload);
}

export function saveFindingsDraft(payload) {
  return apiClient.put("/api/sir/save-draft", payload);
}

// ── Overrides ─────────────────────────────────────────────────────────────────

/**
 * PATCH one or more field overrides for a SirReportData record.
 * @param {string} sirReportDataId - Guid
 * @param {Object} payload         - { overrides: [{ fieldKey, overrideValue, originalValue }] }
 */
export function saveOverrides(sirReportDataId, payload) {
  return apiClient.patch(`/api/sir/overrides/${sirReportDataId}`, payload);
}

/**
 * Reverts a single field override — restores AI original value.
 * @param {string} sirReportDataId - Guid
 * @param {string} fieldKey        - e.g. "planningZoning.setbackRequirements"
 */
export function revertOverride(sirReportDataId, fieldKey) {
  return apiClient.delete(`/api/sir/overrides/${sirReportDataId}/${encodeURIComponent(fieldKey)}`);
}

// ── PDF ───────────────────────────────────────────────────────────────────────

export function generatePdf(sirReportId) {
  return apiClient.post(`/api/sirpdf/${sirReportId}/generate-pdf-report?reportId=${sirReportId}`);
}

export function downloadPdf(reportId) {
  return apiClient.get(`/api/sirpdf/${reportId}/download-pdf`, {
    responseType: "blob",
  });
}

// ── Metadata ──────────────────────────────────────────────────────────────────

export function getMetadata(userId) {
  return apiClient.get(`/api/sir/metadata?userId=${userId}`);
}

export function getSirById(sirReportId) {
  return apiClient.get(`/api/sir/${sirReportId}`);
}

/**
 * Archives (or unarchives) a SIR report.
 * @param {string} sirReportId - Guid
 * @param {boolean} isActive   - false to archive, true to restore
 */
export function setSirActive(sirReportId, isActive) {
  return apiClient.patch(`/api/sir/${sirReportId}/active`, null, {
    params: { isActive },
  });
}

export function getAnalytics() {
  return apiClient.get("/api/sir/analytics");
}

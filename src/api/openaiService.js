import apiClient from "./client";

export function generateSir(payload, reportId, mode = "Demo") {
  return apiClient.post("/api/openai/generate-sir", payload, {
    params: {
      reportId,
      mode,
    },
  });
}

export function saveGeneratedSir(payload) {
  return apiClient.post("/api/sir/save-generated", payload);
}

//This function finds the sources
export function locatorLookup(reportid) {
  return apiClient.get(`/api/sir/${reportid}/locator/lookup`);
}

//function to save draft report
export function saveFindingsDraft(payload) {
  return apiClient.put("/api/sir/save-draft", payload);
}

export function generatePdf(sirReportId, report) {
  return apiClient.post(
    `/api/sirpdf/${sirReportId}/generate-pdf-report?reportId=${sirReportId}`,
    report,
  );
}

export function getMetadata(userId) {
  return apiClient.get(`/api/sir/metadata?userId=${userId}`);
}

export function downloadPdf(reportId) {
  return apiClient.get(`/api/sirpdf/${reportId}/download-pdf`, {
    responseType: "blob",
  });
}

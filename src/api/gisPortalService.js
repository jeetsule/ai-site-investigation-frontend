import apiClient from "./client"; // SirService base URL

// ── List ─────────────────────────────────────────────────────────────────────

export function getAllGisPortals() {
  return apiClient.get("/api/gis-portals");
}

export function getGisPortalsByMunicipality(municipalityId) {
  return apiClient.get(`/api/gis-portals/by-municipality/${municipalityId}`);
}

export function getGisPortalById(id) {
  return apiClient.get(`/api/gis-portals/${id}`);
}

// ── Create / Update / Delete ──────────────────────────────────────────────────

export function createGisPortal(payload) {
  return apiClient.post("/api/gis-portals", payload);
}

export function updateGisPortal(id, payload) {
  return apiClient.put(`/api/gis-portals/${id}`, payload);
}

export function deleteGisPortal(id) {
  return apiClient.delete(`/api/gis-portals/${id}`);
}

// ── Toggle active flag ────────────────────────────────────────────────────────

export function setGisPortalActive(id, isActive) {
  return apiClient.patch(`/api/gis-portals/${id}/active`, { isActive });
}

export function getMunicipalities() {
  return apiClient.get("/api/gis-portals/municipalities");
}

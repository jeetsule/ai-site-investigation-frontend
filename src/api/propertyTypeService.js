import apiClient from "./client";

// Property types lookup (SirService) — GET /api/property-types
export function getPropertyTypes() {
  return apiClient.get("/api/property-types");
}

import apiParcelClient from "./parcelclient"; // MunicodeLocator API

/**
 * Cities / towns on file for a county.
 * → { countyMunicipalityId, countyName, cities: [{ municipalityId, name, type,
 *     usesCountyOrdinance, hasOrdinance, ordinanceUrl, verificationSource }] }
 */
export function getCities(county, state) {
  return apiParcelClient.get("/api/Jurisdictions/cities", { params: { county, state } });
}

/**
 * "Add a city", step 1: AI looks up the city's ordinance (30–60 s).
 * → { name, type, found, ordinanceUrl, publisher, confidence, notes, similarExisting[] }
 */
export function lookupCity(payload) {
  return apiParcelClient.post("/api/Jurisdictions/cities/lookup", payload, { timeout: 120000 });
}

/**
 * "Add a city", step 2: PM confirms. Saves the city and its ordinance (PM-confirmed).
 * payload: { county, state, cityName, type, usesCountyOrdinance, ordinanceUrl, publisher, userId }
 */
export function addCity(payload) {
  return apiParcelClient.post("/api/Jurisdictions/cities", payload);
}

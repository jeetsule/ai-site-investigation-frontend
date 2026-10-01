import apiParcelClient from "./parcelclient"; //Municode API client

export function resolveParcel(parcelquery) {
  return apiParcelClient.get(
    "/api/parcel/by-parcel-number?parcelid=" +
      parcelquery.parcelId +
      "&state=" +
      parcelquery.state +
      "&county=" +
      parcelquery.county,
  );
}

//function to bypass Regrid
export function resolveByAddressDirect(payload) {
  return apiParcelClient.post(`/api/parcel/by-address-direct`, payload);
}

//function to get the facts from extract

// propertyType (optional): { propertyTypeId, code, displayName, ordinanceSynonyms, sizeMetric, proposedSize }
// When provided, MunicodeLocator also extracts use-specific facts for that type.
export function extractByReportId(reportId, propertyType = null, forceRefresh = false) {
  return apiParcelClient.post(
    `/api/facts/extract-by-report/${reportId}`,
    propertyType ?? undefined,
    { params: { forceRefresh } },
  );
}

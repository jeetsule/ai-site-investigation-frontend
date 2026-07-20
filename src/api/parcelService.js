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

export function extractByReportId(reportId) {
  return apiParcelClient.post(`/api/facts/extract-by-report/${reportId}`);
}

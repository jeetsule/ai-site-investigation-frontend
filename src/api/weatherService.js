import apiClient from "../api/client";

export function getWeatherForecast() {
  return apiClient.get("/weatherforecast");
}

import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL, // for Vite
  // baseURL: process.env.VUE_APP_API_BASE_URL, // for Vue CLI
  headers: {
    "Content-Type": "application/json",
  },
});

export default apiClient;

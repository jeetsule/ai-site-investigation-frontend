import apiClient from "./client";

export const authenticateUser = async (email, password) => {
  try {
    const response = await apiClient.post("/api/auth/login", {
      email,
      password,
    });

    const data = response.data;
    // ✅ Store user info (for now using localStorage)
    localStorage.setItem("userId", data.userId);
    localStorage.setItem("userEmail", data.email);
    localStorage.setItem("name", data.firstname + " " + data.lastname);

    return response.data;
  } catch (error) {
    console.error("Authentication failed:", error);
    throw error;
  }
};

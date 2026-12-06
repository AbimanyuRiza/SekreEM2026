import axios from "axios";
import { clearAuthSession, getAuthToken } from "@/lib/auth";

const DEFAULT_API_BASE = "https://api-websekre.vercel.app/api";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || DEFAULT_API_BASE
).replace(/\/+$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  withCredentials: false,
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl: string = error?.config?.url ?? "";
    if (status === 401 && !reqUrl.includes("/login")) {
      clearAuthSession();
      if (window.location.pathname !== "/login" && window.location.pathname !== "/") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export async function logoutSession(): Promise<void> {
  const token = getAuthToken();
  try {
    if (token) {
      await apiClient.post("/logout");
    }
  } catch (error) {
    console.warn("[api] Logout remote gagal (token tetap dibersihkan lokal):", error);
  } finally {
    clearAuthSession();
  }
}

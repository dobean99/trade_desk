import axios from "axios";

const TOKEN_KEY = "tradedesk_token";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api"
});

let unauthorizedHandler: (() => void) | null = null;

export function getStoredAccessToken() {
  return window.localStorage.getItem(TOKEN_KEY);
}

export function storeAccessToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredAccessToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

export function registerUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && unauthorizedHandler && !error.config?.url?.includes("/auth/login")) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

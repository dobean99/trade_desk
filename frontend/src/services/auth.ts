import { apiClient, authHeaders } from "./api";

export const authApi = {
  async signup(email: string, password: string) {
    const response = await apiClient.post("/auth/signup", { email, password });
    return response.data;
  },
  async login(email: string, password: string) {
    const response = await apiClient.post("/auth/login", { email, password });
    return response.data as { access_token: string; token_type: string };
  },
  async me(token: string) {
    const response = await apiClient.get("/auth/me", authHeaders(token));
    return response.data as { id: number; email: string; created_at: string };
  }
};


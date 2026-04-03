import { apiClient, authHeaders } from "./api";

export const exportsApi = {
  async exportTradesCsv(token: string, filters: { status?: string; symbol?: string }) {
    const response = await apiClient.get("/exports/trades.csv", {
      ...authHeaders(token),
      params: filters,
      responseType: "blob"
    });
    return response.data as Blob;
  }
};

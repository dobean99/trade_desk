import { apiClient } from "./api";

export type TradeExportFilters = {
  symbol?: string;
  status?: string;
  side?: string;
  start_date?: string;
  end_date?: string;
};

export const exportsApi = {
  async exportTradesCsv(filters: TradeExportFilters) {
    const response = await apiClient.get("/exports/trades.csv", {
      params: filters,
      responseType: "blob"
    });
    return response.data as Blob;
  }
};

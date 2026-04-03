import { apiClient } from "./api";

export type Trade = {
  id: number;
  symbol: string;
  side: "long" | "short";
  status: "open" | "closed";
  entry_date: string;
  exit_date: string | null;
  entry_price: string;
  exit_price: string | null;
  quantity: string;
  fees: string;
  setup: string | null;
  tags: string[];
  notes: string | null;
};

export type TradePayload = {
  symbol: string;
  side: "long" | "short";
  status: "open" | "closed";
  entry_date: string;
  exit_date: string | null;
  entry_price: number;
  exit_price: number | null;
  quantity: number;
  fees: number;
  setup: string;
  tags: string[];
  notes: string;
};

export type TradeListFilters = {
  symbol?: string;
  status?: string;
  side?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
};

export const tradesApi = {
  async listTrades(filters: TradeListFilters) {
    const response = await apiClient.get("/trades", {
      params: filters
    });
    return response.data as { items: Trade[]; total: number; limit: number; offset: number };
  },
  async createTrade(payload: TradePayload) {
    const response = await apiClient.post("/trades", payload);
    return response.data as Trade;
  },
  async getTrade(tradeId: number) {
    const response = await apiClient.get(`/trades/${tradeId}`);
    return response.data as Trade;
  },
  async updateTrade(tradeId: number, payload: TradePayload) {
    const response = await apiClient.put(`/trades/${tradeId}`, payload);
    return response.data as Trade;
  },
  async deleteTrade(tradeId: number) {
    await apiClient.delete(`/trades/${tradeId}`);
  }
};

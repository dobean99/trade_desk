import { apiClient, authHeaders } from "./api";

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

export const tradesApi = {
  async listTrades(token: string, filters: { status?: string; symbol?: string }) {
    const response = await apiClient.get("/trades", {
      ...authHeaders(token),
      params: filters
    });
    return response.data as { items: Trade[]; total: number; limit: number; offset: number };
  },
  async createTrade(token: string, payload: TradePayload) {
    const response = await apiClient.post("/trades", payload, authHeaders(token));
    return response.data as Trade;
  },
  async getTrade(token: string, tradeId: number) {
    const response = await apiClient.get(`/trades/${tradeId}`, authHeaders(token));
    return response.data as Trade;
  },
  async updateTrade(token: string, tradeId: number, payload: TradePayload) {
    const response = await apiClient.put(`/trades/${tradeId}`, payload, authHeaders(token));
    return response.data as Trade;
  },
  async deleteTrade(token: string, tradeId: number) {
    await apiClient.delete(`/trades/${tradeId}`, authHeaders(token));
  }
};

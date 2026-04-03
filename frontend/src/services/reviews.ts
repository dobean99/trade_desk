import { apiClient, authHeaders } from "./api";

export type ReviewBreakdownItem = {
  label: string;
  trades: number;
  net_pnl: string;
  win_rate: number;
};

export type ReviewTradeSnapshot = {
  id: number;
  symbol: string;
  setup: string | null;
  side: "long" | "short";
  net_pnl: string;
};

export type Review = {
  id: number;
  status: "draft" | "completed";
  period_start: string;
  period_end: string;
  summary: string | null;
  what_worked: string | null;
  what_failed: string | null;
  next_focus: string | null;
  total_trades: number;
  open_trades: number;
  closed_trades: number;
  net_pnl: string;
  win_rate: number;
  average_win: string;
  average_loss: string;
  best_setup: ReviewBreakdownItem | null;
  worst_setup: ReviewBreakdownItem | null;
  most_traded_symbol: ReviewBreakdownItem | null;
  largest_loss: ReviewTradeSnapshot | null;
  setup_breakdowns: ReviewBreakdownItem[];
  symbol_breakdowns: ReviewBreakdownItem[];
  side_breakdowns: ReviewBreakdownItem[];
  top_winners: ReviewTradeSnapshot[];
  top_losers: ReviewTradeSnapshot[];
  updated_at: string;
};

export type ReviewUpdatePayload = {
  summary: string;
  what_worked: string;
  what_failed: string;
  next_focus: string;
};

export const reviewsApi = {
  async getCurrentReview(token: string) {
    const response = await apiClient.get("/reviews/current", authHeaders(token));
    return response.data as Review;
  },
  async updateCurrentReview(token: string, payload: ReviewUpdatePayload) {
    const response = await apiClient.put("/reviews/current", payload, authHeaders(token));
    return response.data as Review;
  },
  async completeCurrentReview(token: string) {
    const response = await apiClient.post("/reviews/current/complete", undefined, authHeaders(token));
    return response.data as Review;
  }
};

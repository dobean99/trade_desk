import { apiClient, authHeaders } from "./api";

export type PerformancePoint = {
  date: string;
  value: string;
};

export type DashboardStats = {
  total_trades: number;
  open_trades: number;
  closed_trades: number;
  win_rate: number;
  gross_pnl: string;
  net_pnl: string;
  average_win: string;
  average_loss: string;
  best_trade: string;
  worst_trade: string;
  max_drawdown: string;
  current_streak: number;
  equity_curve: PerformancePoint[];
  drawdown_curve: PerformancePoint[];
};

export type TradingHistoryTrade = {
  id: number;
  symbol: string;
  side: "long" | "short";
  status: "open" | "closed";
  setup: string | null;
  tags: string[];
  entry_date: string;
  exit_date: string | null;
  net_pnl: string;
  quantity: string;
};

export type TradingHistoryDay = {
  date: string;
  trade_count: number;
  closed_trade_count: number;
  net_pnl: string;
  gross_pnl: string;
  trades: TradingHistoryTrade[];
};

export type TradingHistoryStats = {
  month: string;
  period_start: string;
  period_end: string;
  total_trading_days: number;
  profitable_days: number;
  losing_days: number;
  flat_days: number;
  total_trades: number;
  closed_trades: number;
  net_pnl: string;
  average_daily_pnl: string;
  best_day_date: string | null;
  best_day_pnl: string;
  worst_day_date: string | null;
  worst_day_pnl: string;
  busiest_day_date: string | null;
  busiest_day_trades: number;
  days: TradingHistoryDay[];
};

export const dashboardApi = {
  async getStats(token: string) {
    const response = await apiClient.get("/dashboard/stats", authHeaders(token));
    return response.data as DashboardStats;
  },
  async getHistory(token: string, month: string) {
    const response = await apiClient.get("/dashboard/history", {
      ...authHeaders(token),
      params: { month }
    });
    return response.data as TradingHistoryStats;
  }
};

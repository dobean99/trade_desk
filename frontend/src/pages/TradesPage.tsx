import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { exportsApi } from "../services/exports";
import { formatCurrency } from "../services/format";
import { tradesApi, type Trade } from "../services/trades";

type TradeFilterState = {
  symbol: string;
  status: string;
  side: string;
  start_date: string;
  end_date: string;
};

const defaultFilters: TradeFilterState = {
  symbol: "",
  status: "",
  side: "",
  start_date: "",
  end_date: ""
};

const PAGE_SIZE = 10;

export function TradesPage() {
  const { token } = useAuth();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [filters, setFilters] = useState<TradeFilterState>(defaultFilters);
  const [appliedFilters, setAppliedFilters] = useState<TradeFilterState>(defaultFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingTradeId, setDeletingTradeId] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const loadTrades = async (nextFilters = appliedFilters, nextPage = page) => {
    if (!token) return;
    setIsLoading(true);
    setError("");
    try {
      const response = await tradesApi.listTrades({
        ...serializeTradeFilters(nextFilters),
        limit: PAGE_SIZE,
        offset: (nextPage - 1) * PAGE_SIZE
      });
      setTrades(response.items);
      setTotal(response.total);
    } catch {
      setError("Could not load trades right now.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;

    try {
      setIsExporting(true);
      const blob = await exportsApi.exportTradesCsv(serializeTradeFilters(appliedFilters));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `trades-export.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not export trades right now.");
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    void loadTrades(appliedFilters, page);
  }, [token, appliedFilters, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async (tradeId: number) => {
    if (!token) return;
    const confirmed = window.confirm("Delete this trade?");
    if (!confirmed) return;
    try {
      setDeletingTradeId(tradeId);
      await tradesApi.deleteTrade(tradeId);
      if (trades.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadTrades(appliedFilters, page);
      }
    } catch {
      setError("Could not delete this trade.");
    } finally {
      setDeletingTradeId(null);
    }
  };

  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFilters({
      ...filters,
      symbol: filters.symbol.trim().toUpperCase()
    });
  };

  const handleClearFilters = () => {
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setPage(1);
  };

  const normalizedSymbol = appliedFilters.symbol.trim().toUpperCase();
  const closedTrades = trades.filter((trade) => trade.status === "closed");
  const openTrades = trades.length - closedTrades.length;
  const totalNetPnl = closedTrades.reduce((total, trade) => total + getTradeNetPnl(trade), 0);
  const winRate =
    closedTrades.length === 0
      ? 0
      : Math.round((closedTrades.filter((trade) => getTradeNetPnl(trade) > 0).length / closedTrades.length) * 100);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const visibleRangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const visibleRangeEnd = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total);

  return (
    <div className="trades-page">
      <section className="page-card trades-hero">
        <div className="page-row trades-hero-row">
          <div>
            <p className="eyebrow">Journal</p>
            <h1>Trades</h1>
            <p>Review performance, filter setups, and keep every position easy to scan.</p>
          </div>
          <div className="hero-actions">
            <button type="button" className="text-button" onClick={handleExportCsv} disabled={isExporting}>
              {isExporting ? "Exporting..." : "Export CSV"}
            </button>
            <Link className="inline-button" to="/trades/new">
              Add trade
            </Link>
          </div>
        </div>
        <div className="trades-summary">
          <div className="trade-summary-card">
            <span>Visible trades</span>
            <strong>{trades.length}</strong>
          </div>
          <div className="trade-summary-card">
            <span>Open positions</span>
            <strong>{openTrades}</strong>
          </div>
          <div className="trade-summary-card">
            <span>Win rate</span>
            <strong>{winRate}%</strong>
          </div>
          <div className="trade-summary-card">
            <span>Net P&amp;L</span>
            <strong className={totalNetPnl >= 0 ? "profit-text" : "loss-text"}>{formatCurrency(totalNetPnl)}</strong>
          </div>
        </div>
      </section>

      <section className="page-card trades-panel">
        <div className="trades-toolbar">
          <div className="trades-toolbar-head">
            <div>
              <p className="eyebrow">Filters</p>
              <h2>Refine the journal</h2>
            </div>
            <div className="active-filters">
              <span className="filter-pill">{normalizedSymbol || "All symbols"}</span>
              <span className="filter-pill">{appliedFilters.status || "All trade states"}</span>
              <span className="filter-pill">{appliedFilters.side || "All sides"}</span>
            </div>
          </div>
          <div className="filters trades-filters">
            <label className="field-shell">
              <span>Symbol</span>
              <input
                value={filters.symbol}
                onChange={(e) => setFilters({ ...filters, symbol: e.target.value })}
                placeholder="AAPL, TSLA, NVDA"
                aria-label="Filter by symbol"
              />
            </label>
            <label className="field-shell">
              <span>Status</span>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </label>
            <label className="field-shell">
              <span>Side</span>
              <select value={filters.side} onChange={(e) => setFilters({ ...filters, side: e.target.value })} aria-label="Filter by side">
                <option value="">All sides</option>
                <option value="long">Long</option>
                <option value="short">Short</option>
              </select>
            </label>
            <label className="field-shell">
              <span>Start date</span>
              <input
                value={filters.start_date}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                type="date"
                aria-label="Filter by start date"
              />
            </label>
            <label className="field-shell">
              <span>End date</span>
              <input
                value={filters.end_date}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                type="date"
                aria-label="Filter by end date"
              />
            </label>
            <button onClick={handleApplyFilters}>{isLoading ? "Refreshing..." : "Apply filters"}</button>
            <button type="button" className="text-button" onClick={handleClearFilters}>
              Clear
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
        {isLoading ? (
          <div className="trade-list">
            {Array.from({ length: 3 }).map((_, index) => (
              <article className="trade-card trade-card-loading" key={index}>
                <div className="dashboard-skeleton dashboard-skeleton-title" />
                <div className="dashboard-skeleton dashboard-skeleton-copy" />
                <div className="trade-metrics">
                  {Array.from({ length: 4 }).map((__, metricIndex) => (
                    <div key={metricIndex}>
                      <div className="dashboard-skeleton dashboard-skeleton-label" />
                      <div className="dashboard-skeleton dashboard-skeleton-value" />
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : null}
        {!isLoading && trades.length === 0 ? (
          <div className="empty-state">
            <h2>No trades match these filters</h2>
            <p>Try a broader symbol or status filter, or log a new trade to start building your journal.</p>
            <Link className="inline-button" to="/trades/new">
              Log your first trade
            </Link>
          </div>
        ) : null}

        {!isLoading && trades.length > 0 ? (
          <>
            <div className="trades-toolbar">
              <p className="eyebrow">
                Showing {visibleRangeStart}-{visibleRangeEnd} of {total} trades
              </p>
              <div className="hero-actions">
                <button type="button" className="text-button" onClick={() => setPage(page - 1)} disabled={page === 1}>
                  Previous
                </button>
                <span className="filter-pill">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                >
                  Next
                </button>
              </div>
            </div>
            <div className="trade-table trade-list">
              {trades.map((trade) => {
                const netPnl = getTradeNetPnl(trade);

                return (
                  <article className="trade-card" key={trade.id}>
                    <div className="trade-card-main">
                      <div className="trade-card-header">
                        <div>
                          <h2>{trade.symbol}</h2>
                          <p>{formatSetup(trade.setup) || "No setup tagged"}</p>
                          {trade.tags.length ? (
                            <div className="trade-tag-row">
                              {trade.tags.map((tag) => (
                                <span className="filter-pill trade-tag-pill" key={`${trade.id}-${tag}`}>
                                  {formatTag(tag)}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                        <div className="trade-badges">
                          <span className={`trade-badge ${trade.status}`}>{trade.status}</span>
                          <span className={`trade-badge ${trade.side}`}>{trade.side}</span>
                        </div>
                      </div>

                      <div className="trade-metrics">
                        <div>
                          <span>Entry</span>
                          <strong>{formatCurrency(trade.entry_price)}</strong>
                        </div>
                        <div>
                          <span>Exit</span>
                          <strong>{trade.exit_price ? formatCurrency(trade.exit_price) : "-"}</strong>
                        </div>
                        <div>
                          <span>Quantity</span>
                          <strong>{trade.quantity}</strong>
                        </div>
                        <div>
                          <span>Net P&amp;L</span>
                          <strong className={netPnl >= 0 ? "profit-text" : "loss-text"}>{formatCurrency(netPnl)}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="trade-card-side">
                      <div className="trade-meta">
                        <span>Opened {trade.entry_date}</span>
                        <span>{trade.exit_date ? `Closed ${trade.exit_date}` : "Still open"}</span>
                      </div>
                      <div className="actions">
                        <Link className="text-button" to={`/trades/${trade.id}/edit`}>
                          Edit
                        </Link>
                        <button
                          className="danger-button"
                          onClick={() => void handleDelete(trade.id)}
                          disabled={deletingTradeId === trade.id}
                        >
                          {deletingTradeId === trade.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}

function serializeTradeFilters(filters: TradeFilterState) {
  return {
    symbol: filters.symbol || undefined,
    status: filters.status || undefined,
    side: filters.side || undefined,
    start_date: filters.start_date || undefined,
    end_date: filters.end_date || undefined
  };
}

function getTradeNetPnl(trade: Trade) {
  if (!trade.exit_price) return 0;

  const entryPrice = Number(trade.entry_price);
  const exitPrice = Number(trade.exit_price);
  const quantity = Number(trade.quantity);
  const fees = Number(trade.fees);
  const grossPnl = trade.side === "long" ? (exitPrice - entryPrice) * quantity : (entryPrice - exitPrice) * quantity;

  return grossPnl - fees;
}

function formatSetup(value: string | null) {
  if (!value) return "";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatTag(value: string) {
  return value
    .split("_")
    .map((part) => (part === "a" ? "A" : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" ");
}

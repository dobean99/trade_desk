import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StatCard } from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { dashboardApi, type TradingHistoryDay, type TradingHistoryStats } from "../services/dashboard";
import { formatCurrency } from "../services/format";

type CalendarCell =
  | { kind: "empty"; key: string }
  | { kind: "day"; day: TradingHistoryDay | null; date: Date; key: string };

export function HistoryPage() {
  const { token } = useAuth();
  const [month, setMonth] = useState(getCurrentMonthKey());
  const [history, setHistory] = useState<TradingHistoryStats | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;

    setError("");
    setHistory(null);
    void dashboardApi
      .getHistory(token, month)
      .then((response) => {
        setHistory(response);
        setSelectedDate(response.days[response.days.length - 1]?.date ?? null);
      })
      .catch(() => setError("Unable to load the trading history right now."));
  }, [month, token]);

  if (!history) {
    if (error) {
      return <div className="page-card">{error}</div>;
    }

    return (
      <div className="dashboard-page">
        <section className="page-card dashboard-loading-shell">
          <div className="dashboard-skeleton dashboard-skeleton-eyebrow" />
          <div className="dashboard-skeleton dashboard-skeleton-title" />
          <div className="dashboard-skeleton dashboard-skeleton-copy" />
        </section>
        <section className="dashboard-stats-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="stat-card stat-card-loading" key={index}>
              <div className="dashboard-skeleton dashboard-skeleton-label" />
              <div className="dashboard-skeleton dashboard-skeleton-value" />
              <div className="dashboard-skeleton dashboard-skeleton-helper" />
            </div>
          ))}
        </section>
      </div>
    );
  }

  const selectedDay = history.days.find((day) => day.date === selectedDate) ?? null;
  const calendar = buildCalendarCells(history);
  const netTone = Number(history.net_pnl) >= 0 ? "profit" : "loss";

  return (
    <div className="dashboard-page history-page">
      <section className="page-card dashboard-hero history-hero">
        <div className="dashboard-hero-copy">
          <p className="eyebrow">History</p>
          <h1>Calendar and heatmap</h1>
          <p>Scan your month at a glance, spot hot and cold sessions, and drill into any trading day.</p>
        </div>
        <div className="history-month-controls">
          <button type="button" className="text-button" onClick={() => setMonth(shiftMonth(month, -1))}>
            Previous month
          </button>
          <div className="dashboard-chip">{formatMonthLabel(history.month)}</div>
          <button type="button" className="text-button" onClick={() => setMonth(shiftMonth(month, 1))}>
            Next month
          </button>
        </div>
      </section>

      <section className="dashboard-stats-grid">
        <StatCard label="Trading days" value={String(history.total_trading_days)} helper="Active calendar sessions" />
        <StatCard label="Profitable days" value={String(history.profitable_days)} tone="profit" helper="Closed green sessions" />
        <StatCard label="Closed trades" value={String(history.closed_trades)} helper={`of ${history.total_trades} total entries`} />
        <StatCard label="Month net P&L" value={formatCurrency(history.net_pnl)} tone={netTone} helper={formatMonthRange(history)} />
      </section>

      <section className="dashboard-grid">
        <article className="page-card dashboard-insight-panel">
          <div className="dashboard-insight-head">
            <div>
              <p className="eyebrow">Highlights</p>
              <h2>Monthly readout</h2>
            </div>
            <span className="dashboard-chip">{history.days.length} sessions logged</span>
          </div>
          <div className="dashboard-insights">
            <div className="dashboard-insight-card">
              <span>Average day</span>
              <strong className={Number(history.average_daily_pnl) >= 0 ? "profit-text" : "loss-text"}>
                {formatCurrency(history.average_daily_pnl)}
              </strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Best day</span>
              <strong className="profit-text">{formatHistoryDay(history.best_day_date, history.best_day_pnl)}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Worst day</span>
              <strong className="loss-text">{formatHistoryDay(history.worst_day_date, history.worst_day_pnl)}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Busiest day</span>
              <strong>{formatBusiestDay(history.busiest_day_date, history.busiest_day_trades)}</strong>
            </div>
          </div>
        </article>

        <article className="page-card dashboard-notes-card history-readout-card">
          <p className="eyebrow">Heatmap guide</p>
          <h2>What the colors mean</h2>
          <ul className="dashboard-note-list">
            <li>Darker teal means stronger positive net P&amp;L for that day.</li>
            <li>Darker red means the session closed deeper negative.</li>
            <li>Neutral tiles mark flat or still-open activity, while blank tiles had no trades.</li>
            <li>Click any active day to inspect the exact trades that shaped it.</li>
          </ul>
        </article>
      </section>

      <section className="history-grid">
        <article className="page-card history-calendar-card">
          <div className="dashboard-section-head">
            <div>
              <p className="eyebrow">Month view</p>
              <h2>Trading heatmap</h2>
            </div>
            <p>{history.total_trading_days === 0 ? "No activity in this month yet." : "Each tile summarizes the trades entered on that day."}</p>
          </div>
          <div className="history-weekday-row">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="history-calendar-grid">
            {calendar.map((cell) => {
              if (cell.kind === "empty") {
                return <div className="history-day history-day-empty" key={cell.key} />;
              }

              const day = cell.day;
              const isActive = day?.date === selectedDate;
              const classes = ["history-day"];
              if (!day) {
                classes.push("history-day-blank");
              } else {
                classes.push(getHeatToneClass(day, history.days));
              }
              if (isActive) {
                classes.push("history-day-active");
              }

              return (
                <button
                  type="button"
                  className={classes.join(" ")}
                  key={cell.key}
                  onClick={() => setSelectedDate(day?.date ?? null)}
                  disabled={!day}
                >
                  <span className="history-day-number">{cell.date.getDate()}</span>
                  {day ? (
                    <>
                      <strong>{formatCurrency(day.net_pnl)}</strong>
                      <small>{day.trade_count} trade{day.trade_count === 1 ? "" : "s"}</small>
                    </>
                  ) : (
                    <small>No trades</small>
                  )}
                </button>
              );
            })}
          </div>
        </article>

        <article className="page-card history-day-panel">
          <div className="dashboard-section-head">
            <div>
              <p className="eyebrow">Selected day</p>
              <h2>{selectedDay ? formatLongDate(selectedDay.date) : "Pick a day"}</h2>
            </div>
            {selectedDay ? <span className="dashboard-chip">{selectedDay.trade_count} entries</span> : null}
          </div>

          {selectedDay ? (
            <>
              <div className="history-selected-metrics">
                <div className="dashboard-mini-card">
                  <span>Net P&amp;L</span>
                  <strong className={Number(selectedDay.net_pnl) >= 0 ? "profit-text" : "loss-text"}>
                    {formatCurrency(selectedDay.net_pnl)}
                  </strong>
                </div>
                <div className="dashboard-mini-card">
                  <span>Closed trades</span>
                  <strong>{selectedDay.closed_trade_count}</strong>
                </div>
                <div className="dashboard-mini-card">
                  <span>Gross P&amp;L</span>
                  <strong>{formatCurrency(selectedDay.gross_pnl)}</strong>
                </div>
              </div>
              <div className="history-trade-list">
                {selectedDay.trades.map((trade) => (
                  <article className="history-trade-card" key={trade.id}>
                    <div className="history-trade-head">
                      <div>
                        <h3>{trade.symbol}</h3>
                        <p>{formatSetup(trade.setup) || "No setup tagged"}</p>
                      </div>
                      <div className="trade-badges">
                        <span className={`trade-badge ${trade.status}`}>{trade.status}</span>
                        <span className={`trade-badge ${trade.side}`}>{trade.side}</span>
                      </div>
                    </div>
                    {trade.tags.length ? (
                      <div className="trade-tag-row">
                        {trade.tags.map((tag) => (
                          <span className="filter-pill trade-tag-pill" key={`${trade.id}-${tag}`}>
                            {formatTag(tag)}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <div className="history-trade-meta">
                      <span>Qty {trade.quantity}</span>
                      <span>{trade.exit_date ? `Closed ${trade.exit_date}` : "Still open"}</span>
                      <strong className={Number(trade.net_pnl) >= 0 ? "profit-text" : "loss-text"}>
                        {formatCurrency(trade.net_pnl)}
                      </strong>
                    </div>
                    <Link className="text-button" to={`/trades/${trade.id}/edit`}>
                      View trade
                    </Link>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h2>No session selected</h2>
              <p>Choose a heatmap tile to inspect the trades and outcome for that trading day.</p>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}

function getCurrentMonthKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(value: string, amount: number) {
  const [year, month] = value.split("-").map(Number);
  const next = new Date(year, month - 1 + amount, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
}

function formatMonthRange(history: TradingHistoryStats) {
  return `${formatShortDate(history.period_start)} - ${formatShortDate(history.period_end)}`;
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(value));
}

function formatLongDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(
    new Date(value)
  );
}

function formatHistoryDay(date: string | null, pnl: string) {
  if (!date) return "No data";
  return `${formatShortDate(date)} • ${formatCurrency(pnl)}`;
}

function formatBusiestDay(date: string | null, count: number) {
  if (!date) return "No data";
  return `${formatShortDate(date)} • ${count} trades`;
}

function buildCalendarCells(history: TradingHistoryStats): CalendarCell[] {
  const [year, month] = history.month.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const dayMap = new Map(history.days.map((day) => [day.date, day]));
  const cells: CalendarCell[] = [];

  for (let index = 0; index < firstDay.getDay(); index += 1) {
    cells.push({ kind: "empty", key: `empty-${index}` });
  }

  for (let dayNumber = 1; dayNumber <= lastDay.getDate(); dayNumber += 1) {
    const date = new Date(year, month - 1, dayNumber);
    const key = date.toISOString().slice(0, 10);
    cells.push({ kind: "day", day: dayMap.get(key) ?? null, date, key });
  }

  return cells;
}

function getHeatToneClass(day: TradingHistoryDay, allDays: TradingHistoryDay[]) {
  const maxMagnitude = allDays.reduce((max, item) => Math.max(max, Math.abs(Number(item.net_pnl))), 0);
  if (maxMagnitude === 0 || Number(day.net_pnl) === 0) {
    return "history-day-flat";
  }

  const strength = Math.abs(Number(day.net_pnl)) / maxMagnitude;
  const band = strength > 0.66 ? "3" : strength > 0.33 ? "2" : "1";
  return Number(day.net_pnl) > 0 ? `history-day-profit-${band}` : `history-day-loss-${band}`;
}

function formatSetup(value: string | null) {
  if (!value) return "";
  return value
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function formatTag(value: string) {
  return value
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

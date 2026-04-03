import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatCard } from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { dashboardApi, type DashboardStats } from "../services/dashboard";
import { formatCurrency } from "../services/format";
import { notificationsApi } from "../services/notifications";

export function DashboardPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [emailStatus, setEmailStatus] = useState<string>("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    setError("");
    void dashboardApi
      .getStats(token)
      .then(setStats)
      .catch(() => setError("Unable to load dashboard data right now."));
  }, [token]);

  const handleQueueWelcomeEmail = async () => {
    if (!token) return;

    setSendingEmail(true);
    setEmailStatus("");
    try {
      const response = await notificationsApi.queueWelcomeEmail(token);
      setEmailStatus(response.message);
    } catch {
      setEmailStatus("Unable to queue the welcome email right now.");
    } finally {
      setSendingEmail(false);
    }
  };

  if (!stats) {
    if (error) {
      return <div className="page-card">{error}</div>;
    }

    return (
      <div className="dashboard-page">
        <section className="page-card dashboard-hero dashboard-loading-shell">
          <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-eyebrow" />
          <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-title" />
          <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-copy" />
          <div className="dashboard-skeleton dashboard-skeleton-button" />
        </section>
        <section className="dashboard-stats-grid">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="stat-card stat-card-loading" key={index}>
              <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-label" />
              <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-value" />
              <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-helper" />
            </div>
          ))}
        </section>
        <section className="dashboard-grid">
          <article className="page-card dashboard-spotlight dashboard-panel-loading">
            <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-label" />
            <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-spotlight" />
            <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-copy" />
          </article>
          <article className="page-card dashboard-insight-panel dashboard-panel-loading">
            <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-title" />
            <div className="dashboard-insights">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="dashboard-insight-card dashboard-insight-card-loading" key={index}>
                  <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-label" />
                  <div className="dashboard-skeleton dashboard-skeleton-text dashboard-skeleton-value" />
                </div>
              ))}
            </div>
          </article>
        </section>
      </div>
    );
  }

  const chartData = [
    { name: "Gross", value: Number(stats.gross_pnl) },
    { name: "Net", value: Number(stats.net_pnl) },
    { name: "Best", value: Number(stats.best_trade) },
    { name: "Worst", value: Number(stats.worst_trade) }
  ];
  const equityCurveData = stats.equity_curve.map((point) => ({
    date: formatShortDate(point.date),
    value: Number(point.value)
  }));
  const drawdownCurveData = stats.drawdown_curve.map((point) => ({
    date: formatShortDate(point.date),
    value: Number(point.value)
  }));
  const netPnl = Number(stats.net_pnl);
  const grossPnl = Number(stats.gross_pnl);
  const closedRatio = stats.total_trades === 0 ? 0 : Math.round((stats.closed_trades / stats.total_trades) * 100);
  const winRateTone = stats.win_rate >= 50 ? "profit-text" : "loss-text";
  const pnlTone = netPnl >= 0 ? "profit-text" : "loss-text";
  const winRateCardTone = stats.win_rate >= 50 ? "profit" : "loss";
  const pnlCardTone = netPnl >= 0 ? "profit" : "loss";
  const streakLabel = stats.current_streak > 0 ? `+${stats.current_streak} win streak` : stats.current_streak < 0 ? `${Math.abs(stats.current_streak)} loss streak` : "No streak yet";

  return (
    <div className="dashboard-page">
      <section className="page-card dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="eyebrow">Performance</p>
          <h1>Trading dashboard</h1>
          <p>
            Keep an instant read on profitability, closure rate, and trade quality without digging through the journal.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <button type="button" className="inline-button" onClick={handleQueueWelcomeEmail} disabled={sendingEmail}>
            {sendingEmail ? "Queueing email..." : "Send welcome email"}
          </button>
          {emailStatus ? <p className="status-text">{emailStatus}</p> : null}
        </div>
      </section>

      <section className="dashboard-stats-grid">
        <StatCard label="Total trades" value={String(stats.total_trades)} helper="Tracked positions" />
        <StatCard label="Open trades" value={String(stats.open_trades)} helper="Active exposure" />
        <StatCard label="Win rate" value={`${stats.win_rate}%`} tone={winRateCardTone} helper="Closed trades only" />
        <StatCard label="Net P&L" value={formatCurrency(stats.net_pnl)} tone={pnlCardTone} helper="After fees" />
      </section>

      <section className="dashboard-grid">
        <article className="page-card dashboard-spotlight">
          <span className="dashboard-label">Net P&amp;L</span>
          <strong className={`dashboard-spotlight-value ${pnlTone}`}>{formatCurrency(stats.net_pnl)}</strong>
          <p>
            Gross P&amp;L is {formatCurrency(grossPnl)} across {stats.total_trades} logged trades.
          </p>
          <div className="dashboard-mini-grid">
            <div className="dashboard-mini-card">
              <span>Open</span>
              <strong>{stats.open_trades}</strong>
            </div>
            <div className="dashboard-mini-card">
              <span>Closed</span>
              <strong>{stats.closed_trades}</strong>
            </div>
            <div className="dashboard-mini-card">
              <span>Closure rate</span>
              <strong>{closedRatio}%</strong>
            </div>
            <div className="dashboard-mini-card">
              <span>Max drawdown</span>
              <strong className="loss-text">{formatCurrency(stats.max_drawdown)}</strong>
            </div>
            <div className="dashboard-mini-card">
              <span>Current streak</span>
              <strong>{streakLabel}</strong>
            </div>
          </div>
        </article>

        <article className="page-card dashboard-insight-panel">
          <div className="dashboard-insight-head">
            <h2>Trade quality</h2>
            <span className={`dashboard-chip ${winRateTone}`}>{stats.win_rate}% win rate</span>
          </div>
          <div className="dashboard-insights">
            <div className="dashboard-insight-card">
              <span>Average win</span>
              <strong className="profit-text">{formatCurrency(stats.average_win)}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Average loss</span>
              <strong className="loss-text">{formatCurrency(stats.average_loss)}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Best trade</span>
              <strong className="profit-text">{formatCurrency(stats.best_trade)}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Worst trade</span>
              <strong className="loss-text">{formatCurrency(stats.worst_trade)}</strong>
            </div>
          </div>
        </article>
      </section>

      <section className="dashboard-chart-grid">
        <article className="page-card chart-card dashboard-chart-card">
          <div className="dashboard-section-head">
            <div>
              <p className="eyebrow">Curve</p>
              <h2>Equity progression</h2>
            </div>
            <p>Track how cumulative net P&amp;L evolved across your closed trades.</p>
          </div>
          <div className="dashboard-chart-shell">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={equityCurveData}>
                <defs>
                  <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(100, 116, 139, 0.18)" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#0f766e" fill="url(#equityFill)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="page-card chart-card dashboard-chart-card">
          <div className="dashboard-section-head">
            <div>
              <p className="eyebrow">Snapshot</p>
              <h2>P&amp;L structure</h2>
            </div>
            <p>Compare gross return, realized result, and the shape of your extremes.</p>
          </div>
          <div className="dashboard-chart-shell">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} barCategoryGap={20}>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(100, 116, 139, 0.22)" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(15, 118, 110, 0.08)" }}
                  contentStyle={{
                    borderRadius: 16,
                    border: "1px solid rgba(148, 163, 184, 0.2)",
                    boxShadow: "0 16px 36px rgba(15, 23, 42, 0.12)",
                    background: "rgba(255, 255, 255, 0.96)"
                  }}
                />
                <Bar dataKey="value" fill="#0f766e" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="dashboard-chart-grid">
        <article className="page-card chart-card dashboard-chart-card">
          <div className="dashboard-section-head">
            <div>
              <p className="eyebrow">Risk</p>
              <h2>Drawdown curve</h2>
            </div>
            <p>See how far equity pulled back from its peak after each closed trade.</p>
          </div>
          <div className="dashboard-chart-shell">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={drawdownCurveData}>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(100, 116, 139, 0.18)" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#b91c1c" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="page-card dashboard-notes-card">
          <p className="eyebrow">Readout</p>
          <h2>What this says</h2>
          <ul className="dashboard-note-list">
            <li>
              {netPnl >= 0 ? "Your journal is net profitable." : "Your journal is currently net negative."}
            </li>
            <li>{stats.open_trades > 0 ? "You still have active risk on the books." : "All tracked trades are closed."}</li>
            <li>
              {stats.win_rate >= 50
                ? "Your win rate is supporting the strategy."
                : "Your hit rate is below break-even pressure for many systems."}
            </li>
            <li>
              {Number(stats.max_drawdown) < 0
                ? `Largest drawdown reached ${formatCurrency(stats.max_drawdown)} from peak equity.`
                : "No drawdown recorded yet."}
            </li>
          </ul>
        </article>
      </section>
    </div>
  );
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(value));
}

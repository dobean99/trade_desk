import { FormEvent, useEffect, useRef, useState } from "react";
import { StatCard } from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../services/format";
import { type Review, reviewsApi } from "../services/reviews";

export function ReviewsPage() {
  const { token, user } = useAuth();
  const reviewCaptureRef = useRef<HTMLDivElement | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportQr, setExportQr] = useState("");
  const [notes, setNotes] = useState({
    summary: "",
    what_worked: "",
    what_failed: "",
    next_focus: ""
  });

  useEffect(() => {
    if (!token) return;
    setError("");
    void reviewsApi
      .getCurrentReview(token)
      .then((data) => {
        setReview(data);
        setNotes({
          summary: data.summary || "",
          what_worked: data.what_worked || "",
          what_failed: data.what_failed || "",
          next_focus: data.next_focus || ""
        });
      })
      .catch(() => setError("Could not load your weekly review."));
  }, [token]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setIsSaving(true);
    setError("");
    try {
      const updated = await reviewsApi.updateCurrentReview(token, notes);
      setReview(updated);
    } catch {
      setError("Could not save review notes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!token) return;
    setIsSaving(true);
    setError("");
    try {
      const updated = await reviewsApi.completeCurrentReview(token);
      setReview(updated);
    } catch {
      setError("Could not complete this review.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportImage = async () => {
    if (!reviewCaptureRef.current || !review) return;

    try {
      setIsExporting(true);
      const [{ toPng }, QRCode] = await Promise.all([import("html-to-image"), import("qrcode")]);
      const qrTarget = `${window.location.origin}/reviews`;
      const qrDataUrl = await QRCode.toDataURL(qrTarget, {
        width: 180,
        margin: 1,
        color: {
          dark: "#0f172a",
          light: "#ffffff"
        }
      });

      setExportQr(qrDataUrl);
      await new Promise((resolve) => window.setTimeout(resolve, 80));

      const dataUrl = await toPng(reviewCaptureRef.current, {
        cacheBust: true,
        backgroundColor: "#f4f8fd",
        pixelRatio: 2
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `weekly-review-${review.period_start}.png`;
      link.click();
    } catch {
      setError("Could not export review image.");
    } finally {
      setExportQr("");
      setIsExporting(false);
    }
  };

  if (!review) {
    return (
      <div className="dashboard-page">
        {error ? <div className="page-card">{error}</div> : null}
        <section className="page-card dashboard-loading-shell">
          <div className="dashboard-skeleton dashboard-skeleton-eyebrow" />
          <div className="dashboard-skeleton dashboard-skeleton-title" />
          <div className="dashboard-skeleton dashboard-skeleton-copy" />
        </section>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <section className="page-card dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="eyebrow">Weekly Review</p>
          <h1>Performance review hub</h1>
          <p>
            Review the current week, capture lessons, and turn your journal into a decision-making system.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <div className="dashboard-chip">{review.period_start} to {review.period_end}</div>
          <button type="button" className="text-button" disabled={isExporting} onClick={handleExportImage}>
            {isExporting ? "Exporting..." : "Export image"}
          </button>
          <button type="button" className="inline-button" disabled={isSaving || review.status === "completed"} onClick={handleComplete}>
            {review.status === "completed" ? "Review completed" : isSaving ? "Saving..." : "Complete review"}
          </button>
        </div>
      </section>

      <section className="dashboard-stats-grid">
        <StatCard label="Net P&L" value={formatCurrency(review.net_pnl)} tone={Number(review.net_pnl) >= 0 ? "profit" : "loss"} helper="Current week" />
        <StatCard label="Win rate" value={`${review.win_rate}%`} tone={review.win_rate >= 50 ? "profit" : "loss"} helper="Closed trades" />
        <StatCard label="Trades" value={String(review.total_trades)} helper={`${review.open_trades} open / ${review.closed_trades} closed`} />
        <StatCard label="Average win" value={formatCurrency(review.average_win)} tone="profit" helper="Winner quality" />
      </section>

      <section className="dashboard-grid">
        <article className="page-card dashboard-insight-panel">
          <div className="dashboard-insight-head">
            <h2>Highlights</h2>
            <span className="dashboard-chip">{review.status}</span>
          </div>
          <div className="dashboard-insights">
            <div className="dashboard-insight-card">
              <span>Best setup</span>
              <strong>{review.best_setup?.label || "No closed setups yet"}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Weakest setup</span>
              <strong>{review.worst_setup?.label || "No weak setup yet"}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Most traded symbol</span>
              <strong>{review.most_traded_symbol?.label || "No dominant symbol"}</strong>
            </div>
            <div className="dashboard-insight-card">
              <span>Largest loss</span>
              <strong className="loss-text">
                {review.largest_loss ? `${review.largest_loss.symbol} ${formatCurrency(review.largest_loss.net_pnl)}` : "No realized loss"}
              </strong>
            </div>
          </div>
        </article>

        <article className="page-card dashboard-notes-card">
          <p className="eyebrow">Breakdowns</p>
          <h2>Where the week came from</h2>
          <div className="review-breakdown-grid">
            <BreakdownList title="Setups" items={review.setup_breakdowns} />
            <BreakdownList title="Symbols" items={review.symbol_breakdowns} />
            <BreakdownList title="Sides" items={review.side_breakdowns} />
          </div>
        </article>
      </section>

      <section className="dashboard-chart-grid">
        <article className="page-card dashboard-notes-card">
          <p className="eyebrow">Top Winners</p>
          <h2>Trades that carried the week</h2>
          <SnapshotList items={review.top_winners} emptyLabel="No winners in this review period yet." />
        </article>
        <article className="page-card dashboard-notes-card">
          <p className="eyebrow">Top Losers</p>
          <h2>Trades to learn from</h2>
          <SnapshotList items={review.top_losers} emptyLabel="No realized losers in this review period." />
        </article>
      </section>

      <form className="trade-form-layout" onSubmit={handleSave}>
        {error ? <p className="error-text">{error}</p> : null}
        <section className="page-card trade-form-card">
          <div className="trade-form-section-head">
            <div>
              <p className="eyebrow">Journal</p>
              <h2>Write the review</h2>
            </div>
            <p>Capture the story behind the numbers while the week is still fresh.</p>
          </div>
          <div className="trade-form-grid">
            <label className="field-shell field-shell-full">
              <span>Summary</span>
              <textarea rows={4} value={notes.summary} onChange={(e) => setNotes({ ...notes, summary: e.target.value })} />
            </label>
            <label className="field-shell field-shell-full">
              <span>What worked</span>
              <textarea rows={4} value={notes.what_worked} onChange={(e) => setNotes({ ...notes, what_worked: e.target.value })} />
            </label>
            <label className="field-shell field-shell-full">
              <span>What failed</span>
              <textarea rows={4} value={notes.what_failed} onChange={(e) => setNotes({ ...notes, what_failed: e.target.value })} />
            </label>
            <label className="field-shell field-shell-full">
              <span>Next focus</span>
              <textarea rows={4} value={notes.next_focus} onChange={(e) => setNotes({ ...notes, next_focus: e.target.value })} />
            </label>
          </div>
        </section>
        <section className="page-card trade-form-actions-card">
          <div className="trade-form-actions">
            <button type="submit" className="inline-button" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save review notes"}
            </button>
          </div>
        </section>
      </form>

      <div className="review-export-canvas" aria-hidden="true">
        <section className="review-export-card" ref={reviewCaptureRef}>
          <div className="review-export-header">
            <div>
              <p className="review-export-brand">TradeDesk</p>
              <h1>Weekly Trading Review</h1>
              <p className="review-export-period">{formatReviewPeriod(review.period_start, review.period_end)}</p>
            </div>
            <span className="review-export-status">{review.status}</span>
          </div>

          <div className="review-export-identity">
            <div className="review-export-name-block">
              <p className="review-export-label">Trader</p>
              <strong>{user?.email || "TradeDesk Member"}</strong>
              <span>Review snapshot generated from your journal</span>
            </div>
            <div className="review-export-qr-block">
              <div className="review-export-qr-frame">
                {exportQr ? <img src={exportQr} alt="" /> : <div className="review-export-qr-placeholder" />}
              </div>
              <span>Scan to open the review</span>
            </div>
          </div>

          <div className="review-export-kpis">
            <ExportMetricCard label="Net P&L" value={formatCurrency(review.net_pnl)} tone={Number(review.net_pnl) >= 0 ? "profit" : "loss"} />
            <ExportMetricCard label="Win Rate" value={`${review.win_rate}%`} tone={review.win_rate >= 50 ? "profit" : "loss"} />
            <ExportMetricCard label="Total Trades" value={String(review.total_trades)} />
            <ExportMetricCard label="Average Win" value={formatCurrency(review.average_win)} tone="profit" />
            <ExportMetricCard label="Average Loss" value={formatCurrency(review.average_loss)} tone="loss" />
          </div>

          <div className="review-export-grid">
            <div className="review-export-panel">
              <p className="review-export-label">Highlights</p>
              <div className="review-export-callouts">
                <div>
                  <span>Best setup</span>
                  <strong>{review.best_setup?.label || "No closed setups yet"}</strong>
                </div>
                <div>
                  <span>Largest loss</span>
                  <strong>{review.largest_loss ? `${review.largest_loss.symbol} ${formatCurrency(review.largest_loss.net_pnl)}` : "No realized loss"}</strong>
                </div>
                <div>
                  <span>Next focus</span>
                  <strong>{notes.next_focus || "Write your next focus in the review notes."}</strong>
                </div>
              </div>
            </div>

            <div className="review-export-panel">
              <p className="review-export-label">Performance Drivers</p>
              <div className="review-export-mini-grid">
                <div>
                  <span>Most traded symbol</span>
                  <strong>{review.most_traded_symbol?.label || "No dominant symbol"}</strong>
                </div>
                <div>
                  <span>Best setup P&L</span>
                  <strong className={review.best_setup && Number(review.best_setup.net_pnl) >= 0 ? "profit-text" : "loss-text"}>
                    {review.best_setup ? formatCurrency(review.best_setup.net_pnl) : "$0.00"}
                  </strong>
                </div>
                <div>
                  <span>Weakest setup</span>
                  <strong>{review.worst_setup?.label || "No weak setup yet"}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="review-export-grid review-export-grid-notes">
            <ExportNoteBlock title="Summary" body={notes.summary || "Add a one-line summary for the week."} />
            <ExportNoteBlock title="What worked" body={notes.what_worked || "Document the execution habits that helped."} />
            <ExportNoteBlock title="What failed" body={notes.what_failed || "Capture the biggest mistake pattern."} />
            <ExportNoteBlock title="Next focus" body={notes.next_focus || "Define one concrete priority for the next week."} />
          </div>

          <div className="review-export-footer">
            <span>Generated by TradeDesk</span>
            <span>{new Date(review.updated_at).toLocaleString()}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function BreakdownList({ title, items }: { title: string; items: Review["setup_breakdowns"] }) {
  return (
    <div className="review-breakdown-card">
      <h3>{title}</h3>
      {items.length === 0 ? <p>No closed-trade data yet.</p> : null}
      {items.map((item) => (
        <div className="review-breakdown-row" key={`${title}-${item.label}`}>
          <div>
            <strong>{item.label}</strong>
            <span>{item.trades} trades</span>
          </div>
          <div className="review-breakdown-metrics">
            <strong className={Number(item.net_pnl) >= 0 ? "profit-text" : "loss-text"}>{formatCurrency(item.net_pnl)}</strong>
            <span>{item.win_rate}% win rate</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function SnapshotList({ items, emptyLabel }: { items: Review["top_winners"]; emptyLabel: string }) {
  if (items.length === 0) {
    return <p>{emptyLabel}</p>;
  }

  return (
    <div className="review-snapshot-list">
      {items.map((item) => (
        <div className="review-snapshot-row" key={item.id}>
          <div>
            <strong>{item.symbol}</strong>
            <span>{item.setup || "No setup tag"}</span>
          </div>
          <strong className={Number(item.net_pnl) >= 0 ? "profit-text" : "loss-text"}>{formatCurrency(item.net_pnl)}</strong>
        </div>
      ))}
    </div>
  );
}

function ExportMetricCard({
  label,
  value,
  tone = "default"
}: {
  label: string;
  value: string;
  tone?: "default" | "profit" | "loss";
}) {
  return (
    <div className={`review-export-metric review-export-metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ExportNoteBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="review-export-note">
      <p className="review-export-label">{title}</p>
      <p>{body}</p>
    </div>
  );
}

function formatReviewPeriod(start: string, end: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  return `${formatter.format(new Date(start))} - ${formatter.format(new Date(end))}`;
}

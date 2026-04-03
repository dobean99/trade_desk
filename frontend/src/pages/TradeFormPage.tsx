import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { tradesApi, type TradePayload } from "../services/trades";

const setupOptions = [
  { value: "breakout", label: "Breakout" },
  { value: "pullback", label: "Pullback" },
  { value: "reversal", label: "Reversal" },
  { value: "range_break", label: "Range Break" },
  { value: "trend_continuation", label: "Trend Continuation" },
  { value: "mean_reversion", label: "Mean Reversion" },
  { value: "news_reaction", label: "News Reaction" },
  { value: "scalp", label: "Scalp" },
  { value: "swing", label: "Swing" },
  { value: "other", label: "Other" }
] as const;

const tagOptions = [
  { value: "a_plus", label: "A+" },
  { value: "high_volume", label: "High Volume" },
  { value: "news", label: "News" },
  { value: "late_entry", label: "Late Entry" },
  { value: "early_exit", label: "Early Exit" },
  { value: "fomo", label: "FOMO" },
  { value: "revenge", label: "Revenge" },
  { value: "overtrade", label: "Overtrade" },
  { value: "follow_plan", label: "Follow Plan" },
  { value: "counter_trend", label: "Counter Trend" }
] as const;

const emptyForm: TradePayload = {
  symbol: "",
  side: "long",
  status: "open",
  entry_date: "",
  exit_date: null,
  entry_price: 0,
  exit_price: null,
  quantity: 0,
  fees: 0,
  setup: "breakout",
  tags: [],
  notes: ""
};

export function TradeFormPage() {
  const { token } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<TradePayload>(emptyForm);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    if (!token) return;

    setIsLoading(true);
    void tradesApi
      .getTrade(token, Number(id))
      .then((trade) =>
        setForm({
          symbol: trade.symbol,
          side: trade.side,
          status: trade.status,
          entry_date: trade.entry_date,
          exit_date: trade.exit_date,
          entry_price: Number(trade.entry_price),
          exit_price: trade.exit_price ? Number(trade.exit_price) : null,
          quantity: Number(trade.quantity),
          fees: Number(trade.fees),
          setup: trade.setup || "",
          tags: trade.tags || [],
          notes: trade.notes || ""
        })
      )
      .catch(() => setError("Could not load trade details"))
      .finally(() => setIsLoading(false));
  }, [id, token]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setError("");
    setIsSaving(true);

    if (form.status === "closed" && (!form.exit_date || !form.exit_price)) {
      setError("Closed trades require exit date and exit price");
      setIsSaving(false);
      return;
    }

    try {
      if (id) {
        await tradesApi.updateTrade(token, Number(id), form);
      } else {
        await tradesApi.createTrade(token, form);
      }
      navigate("/trades");
    } catch {
      setError("Could not save trade");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="trade-form-page">
        <section className="page-card dashboard-loading-shell">
          <div className="dashboard-skeleton dashboard-skeleton-eyebrow" />
          <div className="dashboard-skeleton dashboard-skeleton-title" />
          <div className="dashboard-skeleton dashboard-skeleton-copy" />
        </section>
      </div>
    );
  }

  return (
    <div className="trade-form-page">
      <section className="page-card trade-form-hero">
        <div className="page-row trades-hero-row">
          <div>
            <p className="eyebrow">{id ? "Edit Trade" : "New Trade"}</p>
            <h1>{id ? "Refine this journal entry" : "Log a new trade"}</h1>
            <p>Capture the setup, risk, execution, and outcome in a format that is easy to review later.</p>
          </div>
          <Link className="text-button" to="/trades">
            Back to trades
          </Link>
        </div>
        <div className="dashboard-stats-grid">
          <div className="stat-card">
            <span>Status</span>
            <strong>{form.status}</strong>
            <small>{form.status === "closed" ? "Ready for review" : "Trade still active"}</small>
          </div>
          <div className="stat-card">
            <span>Side</span>
            <strong>{form.side}</strong>
            <small>{form.side === "long" ? "Directional upside" : "Directional downside"}</small>
          </div>
          <div className="stat-card">
            <span>Entry value</span>
            <strong>{form.entry_price || 0}</strong>
            <small>Price per unit</small>
          </div>
          <div className="stat-card">
            <span>Quantity</span>
            <strong>{form.quantity || 0}</strong>
            <small>Position size</small>
          </div>
        </div>
      </section>

      <form className="trade-form-layout" onSubmit={handleSubmit}>
        <section className="page-card trade-form-card">
          <div className="trade-form-section-head">
            <div>
              <p className="eyebrow">Basics</p>
              <h2>Position details</h2>
            </div>
            <p>Start with the essentials that define the trade.</p>
          </div>
          <div className="trade-form-grid">
            <label className="field-shell">
              <span>Symbol</span>
              <input
                value={form.symbol}
                onChange={(e) => setForm({ ...form, symbol: e.target.value.toUpperCase() })}
                placeholder="AAPL"
                required
              />
            </label>
            <label className="field-shell">
              <span>Side</span>
              <select value={form.side} onChange={(e) => setForm({ ...form, side: e.target.value as "long" | "short" })}>
                <option value="long">Long</option>
                <option value="short">Short</option>
              </select>
            </label>
            <label className="field-shell">
              <span>Status</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "open" | "closed",
                    exit_date: e.target.value === "open" ? null : form.exit_date,
                    exit_price: e.target.value === "open" ? null : form.exit_price
                  })
                }
              >
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </label>
            <label className="field-shell">
              <span>Setup</span>
              <select value={form.setup} onChange={(e) => setForm({ ...form, setup: e.target.value })}>
                {setupOptions.map((option) => (
                  <option value={option.value} key={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-shell field-shell-full">
              <span>Tags</span>
              <div className="tag-picker">
                {tagOptions.map((tag) => {
                  const isActive = form.tags.includes(tag.value);
                  return (
                    <button
                      type="button"
                      key={tag.value}
                      className={`tag-chip ${isActive ? "tag-chip-active" : ""}`}
                      onClick={() =>
                        setForm({
                          ...form,
                          tags: isActive ? form.tags.filter((value) => value !== tag.value) : [...form.tags, tag.value]
                        })
                      }
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </label>
          </div>
        </section>

        <section className="page-card trade-form-card">
          <div className="trade-form-section-head">
            <div>
              <p className="eyebrow">Execution</p>
              <h2>Entry and risk</h2>
            </div>
            <p>Record the dates, size, and transaction costs clearly.</p>
          </div>
          <div className="trade-form-grid">
            <label className="field-shell">
              <span>Entry date</span>
              <input
                value={form.entry_date}
                onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
                type="date"
                required
              />
            </label>
            <label className="field-shell">
              <span>Entry price</span>
              <input
                value={form.entry_price || ""}
                onChange={(e) => setForm({ ...form, entry_price: Number(e.target.value) })}
                type="number"
                step="0.0001"
                placeholder="0.00"
                required
              />
            </label>
            <label className="field-shell">
              <span>Quantity</span>
              <input
                value={form.quantity || ""}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                type="number"
                step="0.0001"
                placeholder="0"
                required
              />
            </label>
            <label className="field-shell">
              <span>Fees</span>
              <input
                value={form.fees || ""}
                onChange={(e) => setForm({ ...form, fees: Number(e.target.value) })}
                type="number"
                step="0.0001"
                placeholder="0.00"
              />
            </label>
          </div>
        </section>

        {form.status === "closed" ? (
          <section className="page-card trade-form-card">
            <div className="trade-form-section-head">
              <div>
                <p className="eyebrow">Exit</p>
                <h2>Realized outcome</h2>
              </div>
              <p>Closed trades should include the final price and date.</p>
            </div>
            <div className="trade-form-grid">
              <label className="field-shell">
                <span>Exit date</span>
                <input
                  value={form.exit_date || ""}
                  onChange={(e) => setForm({ ...form, exit_date: e.target.value })}
                  type="date"
                  required
                />
              </label>
              <label className="field-shell">
                <span>Exit price</span>
                <input
                  value={form.exit_price || ""}
                  onChange={(e) => setForm({ ...form, exit_price: Number(e.target.value) })}
                  type="number"
                  step="0.0001"
                  placeholder="0.00"
                  required
                />
              </label>
            </div>
          </section>
        ) : null}

        <section className="page-card trade-form-card">
          <div className="trade-form-section-head">
            <div>
              <p className="eyebrow">Journal</p>
              <h2>Context and notes</h2>
            </div>
            <p>Document why the trade was taken and what you learned.</p>
          </div>
          <div className="trade-form-grid trade-form-grid-full">
            <label className="field-shell field-shell-full">
              <span>Notes</span>
              <textarea
                value={form.notes || ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Market context, execution quality, emotional state, lessons learned..."
                rows={6}
              />
            </label>
          </div>
        </section>

        <section className="page-card trade-form-actions-card">
          {error ? <p className="error-text">{error}</p> : null}
          <div className="trade-form-actions">
            <Link className="text-button" to="/trades">
              Cancel
            </Link>
            <button type="submit" className="inline-button" disabled={isSaving}>
              {isSaving ? "Saving..." : id ? "Update trade" : "Save trade"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { TradesPage } from "./TradesPage";

const { listTrades, exportTradesCsv, deleteTrade } = vi.hoisted(() => ({
  listTrades: vi.fn(),
  exportTradesCsv: vi.fn(),
  deleteTrade: vi.fn()
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    token: "token"
  })
}));

vi.mock("../services/trades", () => ({
  tradesApi: {
    listTrades,
    deleteTrade
  }
}));

vi.mock("../services/exports", () => ({
  exportsApi: {
    exportTradesCsv
  }
}));

beforeEach(() => {
  listTrades.mockReset();
  exportTradesCsv.mockReset();
  deleteTrade.mockReset();
});

test("applies server-side trade filters and pagination", async () => {
  const trade = {
    id: 1,
    symbol: "TSLA",
    side: "short" as const,
    status: "closed" as const,
    entry_date: "2026-03-10",
    exit_date: "2026-03-11",
    entry_price: "100",
    exit_price: "90",
    quantity: "5",
    fees: "1",
    setup: "breakout",
    tags: [],
    notes: null
  };

  listTrades
    .mockResolvedValueOnce({
      items: [trade],
      total: 11,
      limit: 10,
      offset: 0
    })
    .mockResolvedValueOnce({
      items: [trade],
      total: 11,
      limit: 10,
      offset: 0
    })
    .mockResolvedValueOnce({
      items: [trade],
      total: 11,
      limit: 10,
      offset: 10
    });

  render(
    <MemoryRouter>
      <TradesPage />
    </MemoryRouter>
  );

  await waitFor(() => expect(listTrades).toHaveBeenCalledWith({ limit: 10, offset: 0 }));

  fireEvent.change(screen.getByLabelText("Filter by symbol"), { target: { value: "tsla" } });
  fireEvent.change(screen.getByLabelText("Filter by status"), { target: { value: "closed" } });
  fireEvent.change(screen.getByLabelText("Filter by side"), { target: { value: "short" } });
  fireEvent.change(screen.getByLabelText("Filter by start date"), { target: { value: "2026-03-01" } });
  fireEvent.change(screen.getByLabelText("Filter by end date"), { target: { value: "2026-03-31" } });
  fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));

  await waitFor(() =>
    expect(listTrades).toHaveBeenCalledWith({
      symbol: "TSLA",
      status: "closed",
      side: "short",
      start_date: "2026-03-01",
      end_date: "2026-03-31",
      limit: 10,
      offset: 0
    })
  );

  fireEvent.click(screen.getByRole("button", { name: "Next" }));

  await waitFor(() =>
    expect(listTrades).toHaveBeenCalledWith({
      symbol: "TSLA",
      status: "closed",
      side: "short",
      start_date: "2026-03-01",
      end_date: "2026-03-31",
      limit: 10,
      offset: 10
    })
  );
});

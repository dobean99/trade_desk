import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { DashboardPage } from "./pages/DashboardPage";
import { HistoryPage } from "./pages/HistoryPage";
import { LoginPage } from "./pages/LoginPage";
import { ReviewsPage } from "./pages/ReviewsPage";
import { SignupPage } from "./pages/SignupPage";
import { TradeFormPage } from "./pages/TradeFormPage";
import { TradesPage } from "./pages/TradesPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/trades" element={<TradesPage />} />
        <Route path="/trades/new" element={<TradeFormPage />} />
        <Route path="/trades/:id/edit" element={<TradeFormPage />} />
      </Route>
    </Routes>
  );
}

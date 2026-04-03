import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  return (
    <div className="shell">
      {menuOpen ? <button type="button" className="sidebar-backdrop" onClick={() => setMenuOpen(false)} /> : null}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`} id="app-sidebar">
        <Link className="brand" to="/dashboard">
          TradeDesk
        </Link>
        <nav className="nav">
          <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>
            Dashboard
          </NavLink>
          <NavLink to="/history" onClick={() => setMenuOpen(false)}>
            History
          </NavLink>
          <NavLink to="/trades" onClick={() => setMenuOpen(false)}>
            Trades
          </NavLink>
          <NavLink to="/reviews" onClick={() => setMenuOpen(false)}>
            Reviews
          </NavLink>
          <NavLink to="/trades/new" onClick={() => setMenuOpen(false)}>
            New Trade
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <p>{user?.email}</p>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </aside>
      <main className="content">
        <header className="app-topbar">
          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className="menu-toggle-bar" />
            <span className="menu-toggle-bar" />
            <span className="menu-toggle-bar" />
          </button>
          <div className="app-topbar-meta">
            <p className="app-topbar-label">Workspace</p>
            <strong>TradeDesk</strong>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

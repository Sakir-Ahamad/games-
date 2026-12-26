import React, { useState } from "react";
import {
  GraduationCap,
  Home,
  Layers,
  CalendarDays,
  ClipboardList,
  Users,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "./StatusBadge.jsx";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "grades", label: "Grades 1–13", icon: Layers },
  { id: "directory", label: "Directory", icon: Users },
  { id: "events", label: "Events & Sports", icon: CalendarDays },
  { id: "forms", label: "Forms", icon: ClipboardList },
];

export default function Navbar({ activePage, onNavigate, onOpenLogin }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = user
    ? [...NAV_ITEMS, { id: "dashboard", label: "Dashboard", icon: LayoutDashboard }]
    : NAV_ITEMS;

  const handleNav = (id) => {
    onNavigate(id);
    setMenuOpen(false);
  };

  return (
    <header className="navbar-wrap">
      <div className="navbar-accent" />
      <div className="container">
        <div className="navbar">
          <button type="button" className="brand-btn" onClick={() => handleNav("home")}>
            <span className="brand-crest" aria-hidden="true">
              <GraduationCap size={23} />
            </span>
            <span>
              <span className="brand-name">A/ Balaluwewa Muslim Maha Vidhyalayam</span>
              <span className="brand-sub">Est. Heritage Portal • Grades 1–13</span>
            </span>
          </button>

          <nav className="nav-links" aria-label="Primary navigation">
            {items.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`nav-link ${activePage === id ? "active" : ""}`}
                onClick={() => handleNav(id)}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="nav-right">
            <StatusBadge value={user ? user.role : "guest"} />

            {user ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  logout();
                  handleNav("home");
                }}
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenLogin}>
                <LogIn size={14} />
                <span>Login</span>
              </button>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((p) => !p)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer">
          <div className="mobile-drawer-links">
            {items.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`nav-link ${activePage === id ? "active" : ""}`}
                style={{ justifyContent: "flex-start" }}
                onClick={() => handleNav(id)}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

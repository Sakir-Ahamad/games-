import React, { useState } from "react";
import {
  Home,
  Info,
  Briefcase,
  Mail,
  LogOut,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

const BASE_NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "about", label: "About Us", icon: Info },
  { id: "services", label: "Services", icon: Briefcase },
  { id: "contact", label: "Contact Us", icon: Mail },
];

const ADMIN_NAV_ITEM = {
  id: "admin",
  label: "Admin Dashboard",
  icon: ShieldCheck,
};

export default function Navbar({ activePage, onNavigate, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdmin = user?.role === "admin";
  const navItems = isAdmin ? [...BASE_NAV_ITEMS, ADMIN_NAV_ITEM] : BASE_NAV_ITEMS;
  const displayName = user?.displayName || user?.name || user?.username || "Member";

  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSelect = (pageId) => {
    onNavigate(pageId);
    setMenuOpen(false);
  };

  return (
    <header className="navbar-wrap">
      <nav className="navbar" aria-label="Primary navigation">
        <button
          type="button"
          className="nav-brand"
          onClick={() => handleSelect("home")}
        >
          <span className="brand-mark brand-mark-sm" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <span style={{ textAlign: "left" }}>
            <span className="brand-title" style={{ display: "block", fontSize: "1.08rem" }}>
              Aetheris
            </span>
            <span className="brand-sub" style={{ display: "block" }}>
              Workspace
            </span>
          </span>
        </button>

        <div className="nav-links" role="menubar">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              className={`nav-link ${activePage === id ? "active" : ""}`}
              onClick={() => handleSelect(id)}
              aria-current={activePage === id ? "page" : undefined}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="nav-actions">
          <div className="user-pill" title={user?.email || displayName}>
            <span className="user-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="user-name">{displayName}</span>
            {isAdmin && <span className="role-chip-mini">Admin</span>}
          </div>

          <button type="button" className="logout-btn" onClick={onLogout}>
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {menuOpen && (
        <div className="mobile-drawer" role="menu">
          <div className="mobile-drawer-links">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="menuitem"
                className={`nav-link ${activePage === id ? "active" : ""}`}
                onClick={() => handleSelect(id)}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="mobile-drawer-footer">
            <div className="user-pill">
              <span className="user-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="user-name">{displayName}</span>
              {isAdmin && <span className="role-chip-mini">Admin</span>}
            </div>

            <button type="button" className="logout-btn" onClick={onLogout}>
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

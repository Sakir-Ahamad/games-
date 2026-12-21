import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Users,
  Activity,
  UserCheck,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Monitor,
  Clock,
} from "lucide-react";
import { api } from "../api.js";

function parseDevice(ua = "") {
  if (!ua || ua === "Unknown") return "Unknown Device";
  if (/curl|postman|insomnia|node|python|fetch/i.test(ua)) {
    return "API Client";
  }

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  let os = "";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iOS/i.test(ua)) os = "iOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return os ? `${browser} • ${os}` : browser;
}

function formatTimestamp(iso) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const FILTERS = ["All", "Success", "Failed", "Admin", "Member"];

export default function AdminDashboardPage({ onAuthError }) {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalLogins: 0,
    successfulLogins: 0,
    failedLogins: 0,
    uniqueUsers: 0,
    adminLogins: 0,
    memberLogins: 0,
    activeSessions: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadAuditData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const data = await api.getAdminLogs();
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        if (data.stats) setStats(data.stats);
        setLastUpdated(new Date());
      } catch (err) {
        if (err.status === 401 && onAuthError) {
          onAuthError();
          return;
        }
        setError(err.message || "Unable to load login audit logs.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onAuthError]
  );

  useEffect(() => {
    loadAuditData(false);
  }, [loadAuditData]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filter === "Success" && entry.status !== "success") return false;
      if (filter === "Failed" && entry.status !== "failed") return false;
      if (filter === "Admin" && entry.role !== "admin") return false;
      if (filter === "Member" && entry.role !== "member") return false;

      if (!q) return true;
      const device = parseDevice(entry.userAgent).toLowerCase();
      return (
        (entry.identifier || "").toLowerCase().includes(q) ||
        (entry.ip || "").toLowerCase().includes(q) ||
        (entry.role || "").toLowerCase().includes(q) ||
        (entry.status || "").toLowerCase().includes(q) ||
        device.includes(q)
      );
    });
  }, [logs, filter, search]);

  const statCards = [
    {
      label: "Total Login Events",
      value: stats.totalLogins,
      sub: `${stats.successfulLogins} success • ${stats.failedLogins} failed`,
      icon: Activity,
      tile: "tile-cyan",
    },
    {
      label: "Unique Users",
      value: stats.uniqueUsers,
      sub: `${stats.activeSessions} active session${stats.activeSessions === 1 ? "" : "s"}`,
      icon: Users,
      tile: "tile-indigo",
    },
    {
      label: "Admin Attempts",
      value: stats.adminLogins,
      sub: "Privileged role events",
      icon: ShieldCheck,
      tile: "tile-violet",
    },
    {
      label: "Member Logins",
      value: stats.memberLogins,
      sub: "Standard user events",
      icon: UserCheck,
      tile: "tile-emerald",
    },
  ];

  return (
    <div className="page-transition anim-home">
      <section className="glass-panel page-hero page-hero-admin">
        <div className="page-hero-inner">
          <div className="page-hero-copy">
            <div className="welcome-chip-row">
              <span className="eyebrow eyebrow-violet">
                <ShieldCheck size={14} />
                Protected Admin View
              </span>
              {lastUpdated && (
                <span className="admin-updated-text">
                  <Clock size={13} />
                  Updated {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </div>

            <h1 className="page-hero-title gradient-text">Admin Dashboard</h1>
            <p className="page-hero-desc">
              Monitor login activity across the portal with persistent server-side audit
              logs, role breakdowns, and client device details.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => loadAuditData(true)}
                disabled={refreshing || loading}
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "icon-spin" : ""}
                  aria-hidden="true"
                />
                <span>{refreshing ? "Refreshing..." : "Refresh Logs"}</span>
              </button>
            </div>
          </div>

          <div className="hero-floating-badge hero-badge-violet" aria-hidden="true">
            <ShieldCheck size={64} strokeWidth={1.6} />
          </div>
        </div>
      </section>

      <section className="section-grid-4" aria-label="Login statistics">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`glass-card card-pad stagger-item stagger-${idx + 1}`}
            >
              <div
                className={`icon-tile ${card.tile}`}
                style={{ width: 42, height: 42, marginBottom: 14 }}
              >
                <Icon size={20} />
              </div>
              <div className="stat-value">{card.value}</div>
              <div className="stat-label" style={{ fontWeight: 600, color: "#e2e8f0" }}>
                {card.label}
              </div>
              <div className="stat-sub">{card.sub}</div>
            </div>
          );
        })}
      </section>

      <section className="glass-panel admin-table-panel">
        <div className="admin-toolbar">
          <div>
            <h2 className="card-title" style={{ fontSize: "1.3rem", marginBottom: 3 }}>
              Login Audit Log
            </h2>
            <p className="card-text" style={{ fontSize: "0.86rem" }}>
              Showing {filteredLogs.length} of {logs.length} recorded event
              {logs.length === 1 ? "" : "s"}. Passwords are never stored.
            </p>
          </div>

          <div className="admin-controls">
            <div className="input-wrap admin-search-wrap">
              <Search size={16} className="input-icon" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user, IP, device..."
                className="glass-input admin-search-input"
                aria-label="Search login logs"
              />
            </div>
          </div>
        </div>

        <div className="filter-bar" role="tablist" aria-label="Filter audit logs">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={filter === item}
              className={`filter-pill ${filter === item ? "active" : ""}`}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="admin-empty-state">
            <div className="spinner spinner-lg" aria-hidden="true" />
            <p className="card-text">Loading login audit logs...</p>
          </div>
        ) : error ? (
          <div className="alert-banner alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="admin-empty-state">
            <p className="card-text">No login events match your current filter.</p>
          </div>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>User / Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                  <th>IP Address</th>
                  <th>Device</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((entry) => {
                  const isAdmin = entry.role === "admin";
                  const isSuccess = entry.status === "success";
                  return (
                    <tr key={entry.id}>
                      <td>
                        <div className="audit-user-cell">
                          <span className="audit-user-name">{entry.identifier}</span>
                          {entry.reason && (
                            <span className="audit-reason">{entry.reason}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge-pill ${
                            isAdmin ? "badge-role-admin" : "badge-role-member"
                          }`}
                        >
                          {entry.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge-pill ${
                            isSuccess ? "badge-status-ok" : "badge-status-fail"
                          }`}
                        >
                          {isSuccess ? (
                            <CheckCircle2 size={13} aria-hidden="true" />
                          ) : (
                            <XCircle size={13} aria-hidden="true" />
                          )}
                          {entry.status}
                        </span>
                      </td>
                      <td className="audit-muted">{formatTimestamp(entry.timestamp)}</td>
                      <td>
                        <code className="audit-ip">{entry.ip}</code>
                      </td>
                      <td>
                        <span
                          className="audit-device"
                          title={entry.userAgent || "Unknown"}
                        >
                          <Monitor size={14} aria-hidden="true" />
                          {parseDevice(entry.userAgent)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

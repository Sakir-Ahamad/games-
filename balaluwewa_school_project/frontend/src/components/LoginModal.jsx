import React, { useState } from "react";
import { X, Eye, EyeOff, LogIn, AlertCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_TABS = [
  { id: "principal", label: "Principal", demoUser: "principal", demoPass: "principal123", note: "Full control & analytics" },
  { id: "teacher", label: "Teacher", demoUser: "teacher.nazeer", demoPass: "teacher123", note: "Attendance & marks entry" },
  { id: "student", label: "Student", demoUser: "stu.aamina", demoPass: "student123", note: "Own profile & results" },
  { id: "parent", label: "Parent", demoUser: "parent.rameez", demoPass: "parent123", note: "Child read-only view" },
];

export default function LoginModal({ open, onClose, onSuccess }) {
  const { login } = useAuth();
  const [role, setRole] = useState("principal");
  const [username, setUsername] = useState("principal");
  const [password, setPassword] = useState("principal123");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const selectRole = (item) => {
    setRole(item.id);
    setUsername(item.demoUser);
    setPassword(item.demoPass);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }
    setLoading(true);
    try {
      const loggedIn = await login(username.trim(), password, role);
      onSuccess(loggedIn);
      onClose();
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loginModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="badge badge-gold" style={{ marginBottom: 8 }}>
              <ShieldCheck size={12} /> Role-Based JWT Sign In
            </span>
            <h2 id="loginModalTitle" style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem" }}>
              Portal Login
            </h2>
            <p style={{ fontSize: "0.84rem", opacity: 0.85, marginTop: 2 }}>
              A/ Balaluwewa Muslim Maha Vidhyalayam
            </p>
          </div>
          <button type="button" className="icon-close-light" onClick={onClose} aria-label="Close login">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "22px 26px 26px" }}>
          <div className="tabs" style={{ width: "100%", justifyContent: "space-between", marginBottom: 18 }}>
            {ROLE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${role === t.id ? "active" : ""}`}
                style={{ flex: 1, textAlign: "center" }}
                onClick={() => selectRole(t)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            <div>
              <label className="field-label" htmlFor="loginUser">Username</label>
              <input
                id="loginUser"
                className="input"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="loginPass">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  id="loginPass"
                  className="input"
                  style={{ paddingRight: 42 }}
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--slate-500)",
                  }}
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 4 }} disabled={loading}>
              <LogIn size={16} />
              <span>{loading ? "Signing in..." : `Sign in as ${ROLE_TABS.find((r) => r.id === role)?.label}`}</span>
            </button>
          </form>

          <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--slate-200)" }}>
            <div style={{ fontSize: "0.76rem", fontWeight: 700, textTransform: "uppercase", color: "var(--slate-500)" }}>
              Demo Accounts (Click to Auto-Fill)
            </div>
            <div className="demo-cred-grid">
              {ROLE_TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="demo-cred-btn"
                  onClick={() => selectRole(item)}
                >
                  <div style={{ fontWeight: 700, color: "var(--emerald-900)" }}>{item.label}</div>
                  <div style={{ color: "var(--slate-600)", fontFamily: "monospace", fontSize: "0.73rem" }}>
                    {item.demoUser} / {item.demoPass}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

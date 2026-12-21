import React, { useState } from "react";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { api } from "../api.js";

export default function LoginPage({ onLoginSuccess }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const triggerShake = () => {
    setShake(false);
    requestAnimationFrame(() => {
      setShake(true);
      setTimeout(() => setShake(false), 450);
    });
  };

  const validate = () => {
    const errors = {};
    const trimmedId = identifier.trim();

    if (!trimmedId) {
      errors.identifier = "Please enter your username or email.";
    }

    if (!password.trim()) {
      errors.password = "Please enter your password.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!validate()) {
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      const data = await api.login(identifier.trim(), password);
      onLoginSuccess(data);
    } catch (err) {
      setApiError(err.message || "Unable to sign in. Please check your entries.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-wrapper">
        <section className={`glass-panel login-card ${shake ? "shake" : ""}`}>
          <div className="login-brand">
            <div className="brand-mark" aria-hidden="true">
              <Sparkles size={22} />
            </div>
            <div>
              <div className="brand-title">Aetheris</div>
              <div className="brand-sub">Glassmorphism Web Portal</div>
            </div>
          </div>

          <h1 className="login-heading">Welcome back</h1>
          <p className="login-subtitle">
            Enter your username or email and password to continue.
          </p>

          {apiError && (
            <div className="alert-banner alert-error" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{apiError}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label htmlFor="login-identifier" className="field-label">
                Username or Email
              </label>
              <div className="input-wrap">
                <User size={18} className="input-icon" aria-hidden="true" />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username or email"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: "" }));
                    }
                    if (apiError) setApiError("");
                  }}
                  className={`glass-input ${fieldErrors.identifier ? "has-error" : ""}`}
                  aria-invalid={Boolean(fieldErrors.identifier)}
                />
              </div>
              {fieldErrors.identifier && (
                <span className="field-error" role="alert">
                  <AlertCircle size={13} />
                  {fieldErrors.identifier}
                </span>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="login-password" className="field-label">
                Password
              </label>
              <div className="input-wrap">
                <Lock size={18} className="input-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                    if (apiError) setApiError("");
                  }}
                  className={`glass-input glass-input-pw ${
                    fieldErrors.password ? "has-error" : ""
                  }`}
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <button
                  type="button"
                  className="pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error" role="alert">
                  <AlertCircle size={13} />
                  {fieldErrors.password}
                </span>
              )}
            </div>

            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  <span>Login</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

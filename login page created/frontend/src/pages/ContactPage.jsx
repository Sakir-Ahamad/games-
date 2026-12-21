import React, { useState } from "react";
import {
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { api } from "../api.js";

const CONTACT_DETAILS = [
  {
    icon: Mail,
    title: "Email Us",
    value: "hello@aetheris.example",
    note: "We reply within one business day.",
    tile: "tile-emerald",
  },
  {
    icon: MapPin,
    title: "Studio Location",
    value: "San Francisco, CA • Remote Worldwide",
    note: "Collaborating across time zones.",
    tile: "tile-cyan",
  },
  {
    icon: Clock,
    title: "Working Hours",
    value: "Mon – Fri, 9:00 AM – 6:00 PM",
    note: "Weekend support for critical inquiries.",
    tile: "tile-indigo",
  },
];

export default function ContactPage({ user, onAuthError }) {
  const [form, setForm] = useState({
    name: user?.displayName || user?.name || "",
    email: user?.email || "",
    subject: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: "" }));
    }
    if (apiError) setApiError("");
  };

  const validate = () => {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (form.subject.trim().length < 3) {
      errors.subject = "Please add a short subject.";
    }
    if (form.message.trim().length < 10) {
      errors.message = "Message must be at least 10 characters long.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await api.submitContact({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSubmitted(res);
      setForm((prev) => ({ ...prev, subject: "", message: "" }));
    } catch (err) {
      if (err.status === 401 && onAuthError) {
        onAuthError();
        return;
      }
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setApiError(err.message || "Could not send your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-transition anim-contact">
      <section className="glass-panel page-hero page-hero-contact">
        <div className="page-hero-inner">
          <div className="page-hero-copy">
            <span className="eyebrow eyebrow-emerald">Let&apos;s Connect</span>
            <h1 className="page-hero-title gradient-text">Welcome to Contact Us</h1>
            <p className="page-hero-desc">
              Have a project idea, question, or feedback? Reach out using the form below
              and our Express API will log your request and issue an instant reference ID.
            </p>
          </div>

          <div className="hero-floating-badge hero-badge-emerald" aria-hidden="true">
            <MessageSquare size={62} strokeWidth={1.6} />
          </div>
        </div>
      </section>

      <section className="contact-grid">
        <div className="contact-info-stack">
          {CONTACT_DETAILS.map((info, idx) => {
            const Icon = info.icon;
            return (
              <div
                key={info.title}
                className={`glass-card contact-info-row stagger-item stagger-${idx + 1}`}
              >
                <div className={`icon-tile ${info.tile}`}>
                  <Icon size={21} />
                </div>
                <div>
                  <h2 className="card-title" style={{ fontSize: "1.05rem", marginBottom: 4 }}>
                    {info.title}
                  </h2>
                  <p style={{ fontSize: "0.94rem", color: "#e2e8f0", marginBottom: 3 }}>
                    {info.value}
                  </p>
                  <p className="card-text" style={{ fontSize: "0.84rem" }}>
                    {info.note}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="glass-panel contact-form-card stagger-item stagger-2">
          {submitted ? (
            <div className="contact-success-box">
              <div className="welcome-emblem" style={{ width: 68, height: 68, marginBottom: 18 }}>
                <CheckCircle2 size={32} />
              </div>
              <h2 className="card-title" style={{ fontSize: "1.5rem" }}>
                Message Sent Successfully
              </h2>
              <p className="card-text" style={{ maxWidth: 420, margin: "8px auto 0" }}>
                {submitted.message}
              </p>
              <div className="ticket-pill">Reference ID: {submitted.ticketId}</div>
              <div>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setSubmitted(null)}
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="card-title" style={{ fontSize: "1.4rem", marginBottom: 6 }}>
                Send a Message
              </h2>
              <p className="card-text" style={{ marginBottom: 22 }}>
                All fields are validated on both the frontend and backend.
              </p>

              {apiError && (
                <div className="alert-banner alert-error" role="alert">
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{apiError}</span>
                </div>
              )}

              <form className="login-form" onSubmit={handleSubmit} noValidate>
                <div className="form-row-2">
                  <div className="field-group">
                    <label htmlFor="contact-name" className="field-label">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      placeholder="Your name"
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      className={`glass-input glass-input-plain ${
                        fieldErrors.name ? "has-error" : ""
                      }`}
                    />
                    {fieldErrors.name && (
                      <span className="field-error" role="alert">
                        <AlertCircle size={13} />
                        {fieldErrors.name}
                      </span>
                    )}
                  </div>

                  <div className="field-group">
                    <label htmlFor="contact-email" className="field-label">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      className={`glass-input glass-input-plain ${
                        fieldErrors.email ? "has-error" : ""
                      }`}
                    />
                    {fieldErrors.email && (
                      <span className="field-error" role="alert">
                        <AlertCircle size={13} />
                        {fieldErrors.email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="contact-subject" className="field-label">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    placeholder="How can we help?"
                    value={form.subject}
                    onChange={(e) => updateField("subject", e.target.value)}
                    className={`glass-input glass-input-plain ${
                      fieldErrors.subject ? "has-error" : ""
                    }`}
                  />
                  {fieldErrors.subject && (
                    <span className="field-error" role="alert">
                      <AlertCircle size={13} />
                      {fieldErrors.subject}
                    </span>
                  )}
                </div>

                <div className="field-group">
                  <label htmlFor="contact-message" className="field-label">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    placeholder="Write your message here (at least 10 characters)..."
                    value={form.message}
                    onChange={(e) => updateField("message", e.target.value)}
                    className={`glass-textarea ${
                      fieldErrors.message ? "has-error" : ""
                    }`}
                  />
                  {fieldErrors.message && (
                    <span className="field-error" role="alert">
                      <AlertCircle size={13} />
                      {fieldErrors.message}
                    </span>
                  )}
                </div>

                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, MapPin, Plus, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

export default function EventsPage({ notify }) {
  const { user } = useAuth();
  const isPrincipal = user?.role === "principal";

  const [category, setCategory] = useState("all");
  const [events, setEvents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "function",
    eventDate: "2027-02-15",
    venue: "",
    description: "",
    featured: true,
  });

  const load = useCallback(async () => {
    const res = await api.getEvents(category);
    setEvents(res.events || []);
  }, [category]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.createEvent(form);
      setForm({ title: "", category: "function", eventDate: "2027-02-15", venue: "", description: "", featured: true });
      setShowForm(false);
      await load();
      notify("Event / announcement published.");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteEvent(id);
      await load();
      notify("Event removed.");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow eyebrow-gold">School Calendar</span>
          <h1 className="page-title">Events, Special Functions &amp; Sports Meet</h1>
          <p className="page-subtitle">
            Stay up to date with annual celebrations, inter-house athletics, and official
            announcements from A/ Balaluwewa Muslim Maha Vidhyalayam.
          </p>
        </div>

        {isPrincipal && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm((p) => !p)}>
            <Plus size={16} /> {showForm ? "Cancel" : "Publish Event"}
          </button>
        )}
      </div>

      {showForm && isPrincipal && (
        <form onSubmit={handleAdd} className="card card-pad" style={{ marginBottom: 24, display: "grid", gap: 14 }}>
          <h2 style={{ fontSize: "1.1rem", color: "var(--navy-900)" }}>Publish New Event / Announcement</h2>
          <div className="grid-2">
            <div>
              <label className="field-label">Title</label>
              <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Science Exhibition 2027" />
            </div>
            <div>
              <label className="field-label">Category</label>
              <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="function">Special Function</option>
                <option value="sports">Sports Meet</option>
                <option value="announcement">Announcement</option>
              </select>
            </div>
            <div>
              <label className="field-label">Date</label>
              <input className="input" type="date" required value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Venue</label>
              <input className="input" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Main School Ground / Hall" />
            </div>
          </div>
          <div>
            <label className="field-label">Description</label>
            <textarea className="textarea" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Event details..." />
          </div>
          <div>
            <button type="submit" className="btn btn-primary">Save &amp; Publish</button>
          </div>
        </form>
      )}

      <div className="tabs" style={{ marginBottom: 22 }}>
        {[
          { id: "all", label: "All" },
          { id: "function", label: "Special Functions" },
          { id: "sports", label: "Sports Meet" },
          { id: "announcement", label: "Announcements" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-btn ${category === t.id ? "active" : ""}`}
            onClick={() => setCategory(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid-2">
        {events.map((ev) => (
          <article key={ev.id} className="card card-pad card-hover">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <StatusBadge value={ev.category} />
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "0.82rem", color: "var(--slate-500)", display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Calendar size={14} /> {ev.eventDate}
                </span>
                {isPrincipal && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ padding: "4px 8px" }}
                    onClick={() => handleDelete(ev.id)}
                    aria-label="Delete event"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
            <h2 style={{ fontSize: "1.14rem", fontWeight: 700, color: "var(--navy-900)", marginBottom: 6 }}>
              {ev.title}
            </h2>
            <p style={{ fontSize: "0.9rem", color: "var(--slate-600)", marginBottom: 14 }}>
              {ev.description}
            </p>
            <div style={{ fontSize: "0.82rem", color: "var(--emerald-900)", fontWeight: 600, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <MapPin size={14} /> {ev.venue || "Main Campus"}
              </span>
              <span style={{ color: "var(--slate-500)", fontWeight: 500 }}>By {ev.createdBy || "School Office"}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

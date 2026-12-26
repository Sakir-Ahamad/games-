import React, { useEffect, useState } from "react";
import {
  Calendar,
  MapPin,
  Trophy,
  Sparkles,
  Megaphone,
  ArrowRight,
  BookOpen,
  Users,
  FlaskConical,
  Building2,
} from "lucide-react";
import { api } from "../api.js";
import StatusBadge from "../components/StatusBadge.jsx";

const GALLERY = [
  {
    title: "Main Campus & Courtyard",
    subtitle: "Learning environment for Grades 1–13",
    cls: "gv-campus",
    icon: Building2,
  },
  {
    title: "Annual Sports Meet Ground",
    subtitle: "Emerald, Sapphire, Ruby & Gold Houses",
    cls: "gv-sports",
    icon: Trophy,
  },
  {
    title: "Science & ICT Laboratories",
    subtitle: "Practical O/L & A/L discovery labs",
    cls: "gv-lab",
    icon: FlaskConical,
  },
  {
    title: "Library & Study Hall",
    subtitle: "Resources for Scholarship to A/L",
    cls: "gv-library",
    icon: BookOpen,
  },
];

export default function HomePage({ onNavigate, onOpenLogin }) {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.getAnalytics().then(setStats).catch(() => {});
    api.getEvents().then((d) => setEvents(d.events || [])).catch(() => {});
  }, []);

  const specialFunctions = events.filter((e) => e.category === "function").slice(0, 2);
  const sportsEvents = events.filter((e) => e.category === "sports").slice(0, 2);
  const announcements = events.filter((e) => e.category === "announcement").slice(0, 3);

  return (
    <div className="container page-section">
      {/* Hero Banner */}
      <section className="hero-banner">
        <div className="hero-grid">
          <div>
            <span className="badge badge-gold">
              <Sparkles size={13} /> Official School Portal &amp; MIS
            </span>
            <h1 className="hero-title">A/ Balaluwewa Muslim Maha Vidhyalayam</h1>
            <p className="hero-desc">
              Nurturing knowledge, character, and excellence from Grade 1 to Grade 13.
              Explore class teachers, academic directories, annual sports meets, special
              school functions, and role-based dashboards in one trusted portal.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn-gold" onClick={onOpenLogin}>
                <span>Portal Login</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: "rgba(255,255,255,0.14)", color: "#fff", border: "1px solid rgba(255,255,255,0.28)" }}
                onClick={() => onNavigate("grades")}
              >
                Explore Grades 1–13
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: "transparent", color: "#fff", border: "1px solid rgba(255,255,255,0.24)" }}
                onClick={() => onNavigate("directory")}
              >
                <Users size={15} /> Student &amp; Teacher Directory
              </button>
            </div>
          </div>

          <div className="hero-stats-panel">
            <div className="hero-stat-item">
              <div className="hero-stat-val">{stats?.totalGrades ?? 13}</div>
              <div className="hero-stat-label">Grades (1 to 13)</div>
            </div>
            <div className="hero-stat-item">
              <div className="hero-stat-val">{stats?.totalStudents ?? 16}</div>
              <div className="hero-stat-label">Enrolled Students</div>
            </div>
            <div className="hero-stat-item">
              <div className="hero-stat-val">{stats?.totalTeachers ?? 14}</div>
              <div className="hero-stat-label">Dedicated Teachers</div>
            </div>
            <div className="hero-stat-item">
              <div className="hero-stat-val">{stats ? `${stats.attendanceRate}%` : "—"}</div>
              <div className="hero-stat-label">Attendance Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Special Functions & Annual Sports Meet */}
      <section style={{ marginBottom: 38 }}>
        <div className="section-header">
          <div>
            <span className="eyebrow eyebrow-gold">Campus Highlights</span>
            <h2 className="page-title">Special Functions &amp; Annual Sports Meet</h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate("events")}>
            View All Events <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid-2">
          {[...specialFunctions, ...sportsEvents].map((ev) => (
            <article key={ev.id} className="card card-pad card-hover">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <StatusBadge value={ev.category} />
                <span style={{ fontSize: "0.82rem", color: "var(--slate-500)", display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Calendar size={14} /> {ev.eventDate}
                </span>
              </div>
              <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "var(--navy-900)", marginBottom: 6 }}>
                {ev.title}
              </h3>
              <p style={{ fontSize: "0.9rem", color: "var(--slate-600)", marginBottom: 12 }}>
                {ev.description}
              </p>
              <div style={{ fontSize: "0.82rem", color: "var(--emerald-900)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <MapPin size={14} /> {ev.venue || "Main Campus"}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Announcements */}
      <section style={{ marginBottom: 38 }}>
        <div className="section-header">
          <div>
            <span className="eyebrow">Notice Board</span>
            <h2 className="page-title">Latest School Announcements</h2>
          </div>
        </div>
        <div className="grid-3">
          {announcements.map((a) => (
            <article key={a.id} className="card card-pad card-hover" style={{ borderLeft: "4px solid var(--gold-500)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, color: "var(--gold-600)", fontWeight: 700, fontSize: "0.8rem" }}>
                <Megaphone size={15} /> {a.eventDate}
              </div>
              <h3 style={{ fontSize: "1.02rem", fontWeight: 700, color: "var(--navy-900)", marginBottom: 6 }}>
                {a.title}
              </h3>
              <p style={{ fontSize: "0.88rem", color: "var(--slate-600)" }}>{a.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* School Gallery */}
      <section>
        <div className="section-header">
          <div>
            <span className="eyebrow">Campus Life</span>
            <h2 className="page-title">School Gallery</h2>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("forms")}>
            Add Student / Teacher Forms <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid-4">
          {GALLERY.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="gallery-card card-hover">
                <div className={`gallery-visual ${item.cls}`}>
                  <Icon size={32} style={{ opacity: 0.9, marginBottom: 12 }} />
                  <h3 style={{ fontSize: "1rem", fontWeight: 700, lineHeight: 1.25 }}>{item.title}</h3>
                </div>
                <div style={{ padding: "14px 16px", fontSize: "0.84rem", color: "var(--slate-600)" }}>
                  {item.subtitle}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

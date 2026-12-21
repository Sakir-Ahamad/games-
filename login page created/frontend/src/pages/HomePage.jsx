import React from "react";
import {
  Sparkles,
  ArrowRight,
  Info,
  Briefcase,
  Mail,
  ShieldCheck,
  Zap,
  Layers,
  Play,
} from "lucide-react";

export default function HomePage({ user, onNavigate, onReplayWelcome }) {
  const quickLinks = [
    {
      id: "about",
      title: "About Us",
      desc: "Learn about our story, design philosophy, mission, and engineering milestones.",
      icon: Info,
      tileClass: "tile-indigo",
    },
    {
      id: "services",
      title: "Our Services",
      desc: "Browse full-stack development, glassmorphic UI, security, and cloud offerings.",
      icon: Briefcase,
      tileClass: "tile-violet",
    },
    {
      id: "contact",
      title: "Contact Us",
      desc: "Send us a message through the Express-backed contact form and receive a ticket ID.",
      icon: Mail,
      tileClass: "tile-emerald",
    },
  ];

  const stats = [
    { value: "99.9%", label: "API Uptime Target", icon: ShieldCheck, tile: "tile-cyan" },
    { value: "< 50ms", label: "Avg Auth Response", icon: Zap, tile: "tile-amber" },
    { value: "6+", label: "Core Services", icon: Layers, tile: "tile-violet" },
    { value: "100%", label: "Responsive Design", icon: Sparkles, tile: "tile-emerald" },
  ];

  const displayName = user?.displayName || user?.name || user?.username || "Member";

  return (
    <div className="page-transition anim-home">
      <section className="glass-panel page-hero page-hero-home">
        <div className="page-hero-inner">
          <div className="page-hero-copy">
            <div className="welcome-chip-row">
              <span className="eyebrow">
                <span className="status-dot" aria-hidden="true" />
                Signed in as {displayName}
              </span>
            </div>

            <h1 className="page-hero-title gradient-text">
              Welcome to Your Home Page
            </h1>

            <p className="page-hero-desc">
              You have successfully signed in through the Node.js &amp; Express backend.
              Explore each section from the navigation bar to experience smooth, tailored
              welcome transitions inside a responsive dark glassmorphism interface.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onNavigate("services")}
              >
                <span>Explore Services</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                className="btn-ghost"
                onClick={onReplayWelcome}
              >
                <Play size={16} />
                <span>Replay Welcome Animation</span>
              </button>
            </div>
          </div>

          <div className="hero-floating-badge hero-badge-cyan" aria-hidden="true">
            <Sparkles size={64} strokeWidth={1.6} />
          </div>
        </div>
      </section>

      <section className="section-grid-4" aria-label="Workspace highlights">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`glass-card card-pad stagger-item stagger-${idx + 1}`}
            >
              <div className={`icon-tile ${stat.tile}`} style={{ width: 42, height: 42, marginBottom: 14 }}>
                <Icon size={20} />
              </div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          );
        })}
      </section>

      <h2 className="section-heading">Quick Navigation</h2>

      <section className="section-grid-3">
        {quickLinks.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`glass-card card-pad quick-nav-card stagger-item stagger-${idx + 2}`}
              onClick={() => onNavigate(item.id)}
            >
              <div className={`icon-tile ${item.tileClass}`}>
                <Icon size={22} />
              </div>
              <h3 className="card-title">{item.title}</h3>
              <p className="card-text">{item.desc}</p>
              <span className="quick-nav-arrow">
                Visit {item.title}
                <ArrowRight size={16} />
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}

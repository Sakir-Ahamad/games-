import React from "react";
import { Compass, Target, HeartHandshake, Users, Sparkles } from "lucide-react";

const VALUES = [
  {
    title: "Human-Centered Craft",
    text: "Every spacing choice, hover state, and transition is built to feel intuitive on both touchscreens and desktops.",
    icon: HeartHandshake,
    tile: "tile-indigo",
  },
  {
    title: "Session Security",
    text: "Authenticated views use expiring Bearer session tokens and server-side input validation.",
    icon: Compass,
    tile: "tile-cyan",
  },
  {
    title: "Purposeful Motion",
    text: "Subtle animations guide focus between pages and respect reduced-motion accessibility preferences.",
    icon: Sparkles,
    tile: "tile-violet",
  },
];

const MILESTONES = [
  {
    year: "2024",
    title: "Foundation & Vision",
    text: "Started crafting lightweight, modern full-stack starter experiences focused on clarity and speed.",
  },
  {
    year: "2025",
    title: "Design System Evolution",
    text: "Introduced our dark glassmorphism aesthetic with layered translucency and crisp typographic contrast.",
  },
  {
    year: "2026",
    title: "Full-Stack Synergy",
    text: "Paired React 19 and Vite with Express 5 APIs to deliver responsive authentication and seamless navigation.",
  },
];

export default function AboutPage() {
  return (
    <div className="page-transition anim-about">
      <section className="glass-panel page-hero page-hero-about">
        <div className="page-hero-inner">
          <div className="page-hero-copy">
            <span className="eyebrow eyebrow-indigo">Our Story &amp; Culture</span>
            <h1 className="page-hero-title gradient-text">Welcome to About Us</h1>
            <p className="page-hero-desc">
              We are a design-driven engineering studio focused on building sleek,
              dependable web applications that feel effortless from the very first login.
            </p>
          </div>

          <div className="hero-floating-badge hero-badge-indigo" aria-hidden="true">
            <Users size={62} strokeWidth={1.6} />
          </div>
        </div>
      </section>

      <section className="section-grid-2">
        <article className="glass-card card-pad stagger-item stagger-1">
          <div className="icon-tile tile-indigo">
            <Target size={22} />
          </div>
          <h2 className="card-title">Our Mission</h2>
          <p className="card-text">
            To combine clean full-stack architecture with expressive interfaces so teams
            can launch secure, responsive digital products without sacrificing delight or
            maintainability.
          </p>
        </article>

        <article className="glass-card card-pad stagger-item stagger-2">
          <div className="icon-tile tile-cyan">
            <Compass size={22} />
          </div>
          <h2 className="card-title">Our Vision</h2>
          <p className="card-text">
            A web where everyday software feels calm, atmospheric, and trustworthy—powered
            by transparent backend APIs and accessible, fluid frontend experiences.
          </p>
        </article>
      </section>

      <h2 className="section-heading">Core Values</h2>
      <section className="section-grid-3">
        {VALUES.map((val, idx) => {
          const Icon = val.icon;
          return (
            <article
              key={val.title}
              className={`glass-card card-pad stagger-item stagger-${idx + 2}`}
            >
              <div className={`icon-tile ${val.tile}`}>
                <Icon size={22} />
              </div>
              <h3 className="card-title">{val.title}</h3>
              <p className="card-text">{val.text}</p>
            </article>
          );
        })}
      </section>

      <h2 className="section-heading">Journey &amp; Milestones</h2>
      <section className="timeline">
        {MILESTONES.map((step, idx) => (
          <div
            key={step.year}
            className={`glass-card timeline-item stagger-item stagger-${idx + 2}`}
          >
            <div className="timeline-year">{step.year}</div>
            <div>
              <h3 className="card-title" style={{ marginBottom: 4 }}>
                {step.title}
              </h3>
              <p className="card-text">{step.text}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import {
  Globe,
  Sparkles,
  Shield,
  Cloud,
  Zap,
  Smartphone,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import { api } from "../api.js";

const ICON_MAP = {
  globe: Globe,
  sparkles: Sparkles,
  shield: Shield,
  cloud: Cloud,
  zap: Zap,
  smartphone: Smartphone,
};

const CATEGORIES = ["All", "Development", "Design", "Security", "Infrastructure"];

export default function ServicesPage({ onAuthError }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .getServices()
      .then((data) => {
        if (active) setServices(data.services || []);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401 && onAuthError) {
          onAuthError();
          return;
        }
        setError(err.message || "Failed to load services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onAuthError]);

  const filteredServices =
    activeCategory === "All"
      ? services
      : services.filter((item) => item.category === activeCategory);

  return (
    <div className="page-transition anim-services">
      <section className="glass-panel page-hero page-hero-services">
        <div className="page-hero-inner">
          <div className="page-hero-copy">
            <span className="eyebrow eyebrow-violet">Capabilities &amp; Solutions</span>
            <h1 className="page-hero-title gradient-text">Welcome to Our Services</h1>
            <p className="page-hero-desc">
              Explore our curated suite of engineering, UI design, security, and cloud
              services—served live from the protected Express backend endpoint.
            </p>
          </div>

          <div className="hero-floating-badge hero-badge-violet" aria-hidden="true">
            <Briefcase size={62} strokeWidth={1.6} />
          </div>
        </div>
      </section>

      <div className="filter-bar" role="tablist" aria-label="Filter services by category">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={activeCategory === category}
            className={`filter-pill ${activeCategory === category ? "active" : ""}`}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {loading && (
        <div className="glass-panel card-pad" style={{ textAlign: "center", padding: "54px 20px" }}>
          <div className="spinner spinner-lg" aria-hidden="true" />
          <p className="card-text">Loading services from the server...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert-banner alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && (
        <section className="section-grid-3">
          {filteredServices.map((service, idx) => {
            const Icon = ICON_MAP[service.icon] || Sparkles;
            const staggerClass = `stagger-${Math.min(idx + 1, 6)}`;
            return (
              <article
                key={`${activeCategory}-${service.id}`}
                className={`glass-card card-pad stagger-item ${staggerClass}`}
              >
                <div className="service-card-top">
                  <div className={`icon-tile tile-${service.accent || "violet"}`}>
                    <Icon size={22} />
                  </div>
                  <span className="category-badge">{service.category}</span>
                </div>

                <h2 className="card-title">{service.title}</h2>
                <p className="card-text">{service.description}</p>

                <div className="tag-list">
                  {(service.highlights || []).map((tag) => (
                    <span key={tag} className="tag-chip">
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export default function WelcomeOverlay({ user, onComplete }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setLeaving(true), 2050);
    const doneTimer = setTimeout(() => onComplete(), 2500);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setLeaving(true);
    setTimeout(onComplete, 260);
  };

  return (
    <div
      className={`welcome-overlay ${leaving ? "leaving" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="welcome-overlay-card glass-panel">
        <div className="welcome-emblem" aria-hidden="true">
          <span className="welcome-ring" />
          <CheckCircle2 size={38} strokeWidth={2} />
        </div>

        <p className="welcome-overlay-kicker">
          Welcome{user?.displayName || user?.name || user?.username ? ` • ${user?.displayName || user?.name || user?.username}` : ""}
        </p>

        <h1 className="welcome-overlay-title gradient-text">
          Welcome to Your Home Page
        </h1>

        <p className="welcome-overlay-sub">
          Preparing your workspace with smooth glassmorphic navigation...
        </p>

        <div className="welcome-progress-track" aria-hidden="true">
          <div className="welcome-progress-bar" />
        </div>

        <button type="button" className="skip-link" onClick={handleSkip}>
          Enter now →
        </button>
      </div>
    </div>
  );
}

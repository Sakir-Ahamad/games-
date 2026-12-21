import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import AmbientBackground from "./components/AmbientBackground.jsx";
import LoginPage from "./components/LoginPage.jsx";
import WelcomeOverlay from "./components/WelcomeOverlay.jsx";
import Navbar from "./components/Navbar.jsx";
import HomePage from "./pages/HomePage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import ServicesPage from "./pages/ServicesPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import { api, getStoredToken, setStoredToken } from "./api.js";

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [activePage, setActivePage] = useState("home");
  const [toast, setToast] = useState("");

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? "" : current));
    }, 3000);
  }, []);

  // Check existing session token on initial mount
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    api
      .getMe()
      .then((data) => {
        setUser(data.user);
        setActivePage(data.user?.role === "admin" ? "admin" : "home");
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

  const handleLoginSuccess = useCallback((data) => {
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user?.role === "admin") {
      setActivePage("admin");
      setShowWelcome(false);
    } else {
      setActivePage("home");
      setShowWelcome(true);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors during logout cleanup
    }
    setStoredToken(null);
    setUser(null);
    setShowWelcome(false);
    setActivePage("home");
    showToast("You have been logged out safely.");
  }, [showToast]);

  const handleNavigate = useCallback(
    (pageId) => {
      if (pageId === "admin" && user?.role !== "admin") {
        setActivePage("home");
        return;
      }
      setActivePage(pageId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [user]
  );

  const handleWelcomeComplete = useCallback(() => {
    setShowWelcome(false);
  }, []);

  const handleAuthError = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    showToast("Session expired. Please log in again.");
  }, [showToast]);

  const renderPage = () => {
    switch (activePage) {
      case "admin":
        if (user?.role === "admin") {
          return <AdminDashboardPage key="admin" onAuthError={handleAuthError} />;
        }
        return (
          <HomePage
            key="home"
            user={user}
            onNavigate={handleNavigate}
            onReplayWelcome={() => setShowWelcome(true)}
          />
        );
      case "about":
        return <AboutPage key="about" />;
      case "services":
        return <ServicesPage key="services" onAuthError={handleAuthError} />;
      case "contact":
        return <ContactPage key="contact" user={user} onAuthError={handleAuthError} />;
      case "home":
      default:
        return (
          <HomePage
            key="home"
            user={user}
            onNavigate={handleNavigate}
            onReplayWelcome={() => setShowWelcome(true)}
          />
        );
    }
  };

  return (
    <>
      <AmbientBackground />

      <div className="app-shell">
        {checkingSession ? (
          <div className="boot-loader">
            <div>
              <div className="spinner spinner-lg" aria-hidden="true" />
              <p>Restoring your session...</p>
            </div>
          </div>
        ) : !user ? (
          <LoginPage onLoginSuccess={handleLoginSuccess} />
        ) : (
          <>
            <Navbar
              activePage={activePage}
              onNavigate={handleNavigate}
              user={user}
              onLogout={handleLogout}
            />

            <main className="page-container">{renderPage()}</main>

            <footer className="app-footer">
              Aetheris • Full-Stack Dark Glassmorphism App (React.js + Node.js &amp; Express.js)
            </footer>

            {showWelcome && (
              <WelcomeOverlay user={user} onComplete={handleWelcomeComplete} />
            )}
          </>
        )}
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} style={{ color: "#34d399" }} />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

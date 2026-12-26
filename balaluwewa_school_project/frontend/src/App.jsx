import React, { useCallback, useState } from "react";
import Navbar from "./components/Navbar.jsx";
import LoginModal from "./components/LoginModal.jsx";
import ProfileModal from "./components/ProfileModal.jsx";
import Toast from "./components/Toast.jsx";
import HomePage from "./pages/HomePage.jsx";
import DirectoryPage from "./pages/DirectoryPage.jsx";
import GradesManagerPage from "./pages/GradesManagerPage.jsx";
import EventsPage from "./pages/EventsPage.jsx";
import FormsPage from "./pages/FormsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [loginOpen, setLoginOpen] = useState(false);
  const [profileTarget, setProfileTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3400);
  }, []);

  const navigate = useCallback((page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleLoginSuccess = useCallback(
    (user) => {
      notify(`Welcome, ${user.displayName} (${user.role}).`);
      navigate("dashboard");
    },
    [notify, navigate]
  );

  const renderPage = () => {
    switch (activePage) {
      case "grades":
        return (
          <GradesManagerPage
            onOpenProfile={setProfileTarget}
            notify={notify}
            onOpenLogin={() => setLoginOpen(true)}
          />
        );
      case "directory":
        return <DirectoryPage onOpenProfile={setProfileTarget} />;
      case "events":
        return <EventsPage notify={notify} />;
      case "forms":
        return <FormsPage notify={notify} onOpenLogin={() => setLoginOpen(true)} />;
      case "dashboard":
        return (
          <DashboardPage
            onNavigate={navigate}
            onOpenProfile={setProfileTarget}
            notify={notify}
          />
        );
      case "home":
      default:
        return <HomePage onNavigate={navigate} onOpenLogin={() => setLoginOpen(true)} />;
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar
        activePage={activePage}
        onNavigate={navigate}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <main style={{ flex: 1 }}>{renderPage()}</main>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <strong style={{ color: "#fff", fontFamily: "var(--font-serif)" }}>
              A/ Balaluwewa Muslim Maha Vidhyalayam
            </strong>
            <div style={{ fontSize: "0.8rem", marginTop: 2 }}>
              Grades 1–13 • React.js (Vite) • Node.js • Express.js • PostgreSQL
            </div>
          </div>
          <div style={{ fontSize: "0.8rem", opacity: 0.78 }}>
            © 2026 A/ Balaluwewa Muslim Maha Vidhyalayam School Management Portal
          </div>
        </div>
      </footer>

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      <ProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />

      <Toast toast={toast} />
    </div>
  );
}

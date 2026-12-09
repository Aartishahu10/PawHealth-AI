import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getUnreadNotificationCount } from "../services/notificationService";
import type { UserRole } from "../types/auth";
import "../App.css";

const ownerNavItems = [
  ["Dashboard", "▦", "/dashboard"],
  ["My Pets", "🐾", "/pets"],
  ["AI Skin Analysis", "✦", "/ai-analysis"],
  ["Prediction History", "◷", "/predictions"],
  ["Symptom Predictor", "!", "/urgency"],
  ["Vet Finder", "⌖", "/vets"],
  ["Vet Chat", "◌", "/chat"],
  ["Appointments", "▣", "/appointments"],
  ["Vaccinations", "✚", "/vaccinations"],
  ["Medical Records", "▤", "/medical-records"],
  ["Notifications", "♢", "/notifications"],
  ["Settings", "⚙", "/settings"],
];

const doctorNavItems = [
  ["Doctor Workspace", "🩺", "/doctor/dashboard"],
  ["Patient Pets", "🐾", "/pets"],
  ["Appointments", "▣", "/appointments"],
  ["Medical Records", "▤", "/medical-records"],
  ["Vaccinations", "✚", "/vaccinations"],
  ["AI Skin Analysis", "✦", "/ai-analysis"],
  ["Symptom Predictor", "!", "/urgency"],
  ["Predictions", "◷", "/predictions"],
  ["Notifications", "♢", "/notifications"],
  ["Settings", "⚙", "/settings"],
];

const adminNavItems = [
  ["Admin Console", "🛡", "/admin/dashboard"],
  ["All Pets", "🐾", "/pets"],
  ["All Appointments", "▣", "/appointments"],
  ["Medical Records", "▤", "/medical-records"],
  ["Vaccinations", "✚", "/vaccinations"],
  ["Vet Directory", "⌖", "/vets"],
  ["Predictions", "◷", "/predictions"],
  ["Notifications", "♢", "/notifications"],
  ["Settings", "⚙", "/settings"],
];

function navForRole(role?: UserRole) {
  if (role === "admin") return adminNavItems;
  if (role === "doctor") return doctorNavItems;
  return ownerNavItems;
}

function roleLabel(role?: UserRole) {
  if (role === "admin") return "Administrator";
  if (role === "doctor") return "Veterinarian";
  return "Pet parent";
}

interface PetPageLayoutProps {
  children: React.ReactNode;
}

function PetPageLayout({ children }: PetPageLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    getUnreadNotificationCount().then((count) => {
      if (active) setUnreadCount(count);
    });
    return () => {
      active = false;
    };
  }, []);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const navigationItems = navForRole(user?.role);

  return (
    <div className="dashboard-page">
      <aside className={`dashboard-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="dashboard-brand">
          <span className="brand-mark">🐾</span>
          <span>
            PawHealth <strong>AI</strong>
          </span>
        </div>
        <p className="sidebar-heading">{roleLabel(user?.role)}</p>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navigationItems.map(([label, icon, path]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/dashboard" || path === "/doctor/dashboard" || path === "/admin/dashboard"}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sidebar-icon">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-help">
          <span className="help-icon">?</span>
          <div>
            <strong>Need help?</strong>
            <p>Our care team is here.</p>
          </div>
        </div>
      </aside>
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <button
            className="menu-toggle"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </button>
          <div className="header-spacer" />
          <Link to="/notifications" className="notification-button" aria-label="Notifications">
            ♢{unreadCount > 0 && <span className="notification-count-badge">{unreadCount}</span>}
          </Link>
          <div className="profile-summary">
            <div className="profile-avatar">{user?.avatar || user?.initials || "PH"}</div>
            <div>
              <strong>{user?.name ?? "PawHealth User"}</strong>
              <span>{roleLabel(user?.role)}</span>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="header-logout">
            Log out
          </button>
        </header>
        <main className="dashboard-content pet-page-content">{children}</main>
      </div>
    </div>
  );
}

export default PetPageLayout;

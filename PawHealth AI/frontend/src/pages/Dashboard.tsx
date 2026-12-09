import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { useAuth } from "../context/AuthContext";
import { getAppointments } from "../services/appointmentService";
import { getMedicalRecords } from "../services/medicalRecordService";
import { getNotifications } from "../services/notificationService";
import { getPets } from "../services/petService";
import { getPredictions } from "../services/predictionService";
import { downloadPetReportPdf } from "../services/reportService";
import { getVaccinations } from "../services/vaccinationService";
import type { Appointment } from "../types/appointment";
import type { MedicalRecord } from "../types/medicalRecord";
import type { NotificationItem } from "../types/notification";
import type { Pet } from "../types/pet";
import type { Prediction } from "../types/prediction";
import type { Vaccination } from "../types/vaccination";
import "../App.css";

const quickActions = [
  { label: "Add Pet", detail: "Create a new profile", icon: "🐾", path: "/pets/add" },
  { label: "Analyze Skin", detail: "Upload a skin image", icon: "✦", path: "/ai-analysis" },
  { label: "Symptom Predictor", detail: "ML disease & urgency", icon: "!", path: "/urgency" },
  { label: "Find Vet", detail: "Explore nearby care", icon: "⌖", path: "/vets" },
  { label: "Vet Chat", detail: "Ask AI care assistant", icon: "◌", path: "/chat" },
];

function Dashboard() {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    Promise.all([
      getPets(),
      getAppointments(),
      getMedicalRecords(),
      getVaccinations(),
      getPredictions(),
      getNotifications(),
    ])
      .then(([petList, aptList, recList, vaxList, predList, notifRes]) => {
        setPets(petList);
        setAppointments(aptList);
        setRecords(recList);
        setVaccinations(vaxList);
        setPredictions(predList);
        setNotifications(notifRes.notifications);
      })
      .catch(() => {
        // handled smoothly by empty states
      });
  }, []);

  const upcomingApt = appointments.find((a) => a.status === "Upcoming" || a.status === "Confirmed");
  const dueVaccination = vaccinations.find((v) => v.status !== "Completed");
  const latestPrediction = predictions[0];
  const firstName = user?.name?.split(" ")[0] ?? "Pet Parent";
  const todayStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).toUpperCase();

  const healthCards = [
    {
      title: "Medical Records",
      value: `${records.length} record${records.length === 1 ? "" : "s"}`,
      detail: records[0]?.diagnosis ?? "View care history",
      icon: "▤",
      tone: "blue",
      path: "/medical-records",
    },
    {
      title: "AI Skin Analysis",
      value: `${predictions.length} result${predictions.length === 1 ? "" : "s"}`,
      detail: latestPrediction?.condition ?? "Run a skin check",
      icon: "✦",
      tone: "mint",
      path: "/predictions",
    },
    {
      title: "Symptom Predictor",
      value: "ML Triage Ready",
      detail: "Check symptoms & diseases",
      icon: "!",
      tone: "peach",
      path: "/urgency",
    },
    {
      title: "Vaccinations",
      value: dueVaccination ? `${dueVaccination.status} vaccine` : "All up to date",
      detail: dueVaccination ? `${dueVaccination.vaccineName} · ${dueVaccination.nextDueDate}` : "No overdue vaccines",
      icon: "✚",
      tone: "lavender",
      path: "/vaccinations",
    },
    {
      title: "Appointments",
      value: upcomingApt ? `${upcomingApt.date}` : "No upcoming visits",
      detail: upcomingApt ? upcomingApt.vetName : "Book a veterinary visit",
      icon: "▣",
      tone: "blue",
      path: "/appointments",
    },
  ];

  return (
    <PetPageLayout>
      <section className="welcome-section">
        <div>
          <p className="dashboard-eyebrow">{todayStr}</p>
          <h1>
            Welcome back, {firstName} <span>👋</span>
          </h1>
          <p>Stay close to the care your pets need, powered by live records and veterinary AI.</p>
        </div>
        <div className="welcome-pulse">
          <span className="pulse-dot" />
          <div>
            <strong>{pets.some((p) => p.healthStatus !== "Healthy") ? "Check care alerts" : "All systems healthy"}</strong>
            <span>Connected to PawHealth API</span>
          </div>
        </div>
      </section>

      <section className="pet-summary-panel">
        <div className="pet-summary-intro">
          <div className="section-kicker">YOUR PETS</div>
          <h2>Pet health at a glance</h2>
          <p>Download full PDF health reports or manage profiles anytime.</p>
          <Link to="/pets" className="text-link">
            View all pets <span>→</span>
          </Link>
        </div>
        <div className="pet-summary-stat">
          <span className="stat-number">{pets.length}</span>
          <span>Total pets</span>
        </div>
        {pets.slice(0, 2).map((pet) => (
          <div className="pet-profile" key={pet.id}>
            <div className={`pet-avatar ${pet.species === "Cat" ? "cat-avatar" : "dog-avatar"}`}>
              {pet.photo}
            </div>
            <div>
              <strong>{pet.name}</strong>
              <span>
                {pet.breed} · {pet.age} yrs
              </span>
              <em>
                <i /> {pet.healthStatus}
              </em>
              <button
                type="button"
                className="inline-pdf-btn"
                onClick={() => void downloadPetReportPdf(pet.id, pet.name)}
              >
                ⬇ PDF Report
              </button>
            </div>
          </div>
        ))}
        {pets.length === 0 && (
          <div className="pet-profile">
            <div>
              <strong>No pets added yet</strong>
              <Link to="/pets/add" className="text-link">
                + Add your first pet →
              </Link>
            </div>
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">GET STARTED</p>
            <h2>Quick actions</h2>
          </div>
        </div>
        <div className="quick-actions-grid">
          {quickActions.map((action) => (
            <Link to={action.path} className="quick-action" key={action.label}>
              <span className="quick-action-icon">{action.icon}</span>
              <span>
                <strong>{action.label}</strong>
                <small>{action.detail}</small>
              </span>
              <span className="action-arrow">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">CARE OVERVIEW</p>
            <h2>Health snapshot</h2>
          </div>
          <Link to="/pets" className="text-link">
            See details <span>→</span>
          </Link>
        </div>
        <div className="health-card-grid">
          {healthCards.map((card) => (
            <Link to={card.path} className="dashboard-health-card" key={card.title}>
              <div className={`health-card-icon ${card.tone}`}>{card.icon}</div>
              <div>
                <h3>{card.title}</h3>
                <strong>{card.value}</strong>
                <p>{card.detail}</p>
              </div>
              <span className="card-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-section recent-notifications-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">RECENT UPDATES</p>
            <h2>Recent Notifications</h2>
          </div>
          <Link to="/notifications" className="text-link">
            View All <span>→</span>
          </Link>
        </div>
        <div className="dashboard-notification-list">
          {notifications.slice(0, 3).map((n) => (
            <div className="dashboard-notification-item" key={n.id}>
              <span className="dashboard-notification-icon mint">♢</span>
              <div>
                <strong>{n.title}</strong>
                <p>{n.message}</p>
              </div>
              {!n.read && <span className="notification-unread-dot" />}
            </div>
          ))}
          {notifications.length === 0 && <p>No recent notifications.</p>}
        </div>
      </section>
    </PetPageLayout>
  );
}

export default Dashboard;

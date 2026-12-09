import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { useAuth } from "../context/AuthContext";
import {
  cancelAppointment,
  getAppointments,
  updateAppointment,
} from "../services/appointmentService";
import type { Appointment } from "../types/appointment";
import "../App.css";

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [editingId, setEditingId] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");

  async function loadAppointments() {
    setAppointments(await getAppointments());
  }

  useEffect(() => {
    void loadAppointments();
  }, []);

  function beginReschedule(appointment: Appointment) {
    setEditingId(appointment.id);
    setEditDate(appointment.date);
    setEditTime(appointment.time);
  }

  async function saveReschedule(id: string) {
    await updateAppointment(id, { date: editDate, time: editTime });
    setEditingId("");
    await loadAppointments();
  }

  async function handleCancel(appointment: Appointment) {
    if (!window.confirm(`Cancel ${appointment.type.toLowerCase()} for ${appointment.petName}?`)) return;
    await cancelAppointment(appointment.id);
    await loadAppointments();
  }

  async function handleStatus(id: string, status: Appointment["status"]) {
    await updateAppointment(id, { status });
    await loadAppointments();
  }

  const upcoming = appointments.filter(
    (appointment) => appointment.status === "Upcoming" || appointment.status === "Confirmed",
  );
  const past = appointments.filter(
    (appointment) =>
      appointment.status === "Past" ||
      appointment.status === "Completed" ||
      appointment.status === "Cancelled",
  );

  function appointmentCard(appointment: Appointment) {
    const editing = editingId === appointment.id;
    const isStaff = user?.role === "doctor" || user?.role === "admin";
    return (
      <article className="appointment-card" key={appointment.id}>
        <div className="appointment-date-tile">
          <strong>
            {new Date(`${appointment.date}T12:00:00`).getDate().toString().padStart(2, "0")}
          </strong>
          <span>
            {new Date(`${appointment.date}T12:00:00`)
              .toLocaleDateString("en-US", { month: "short" })
              .toUpperCase()}
          </span>
        </div>
        <div className="appointment-card-main">
          <div className="appointment-card-heading">
            <div>
              <p className="section-kicker">{appointment.type}</p>
              <h2>{appointment.reason}</h2>
            </div>
            <span className={`appointment-status appointment-${appointment.status.toLowerCase()}`}>
              {appointment.status}
            </span>
          </div>
          <div className="appointment-detail-grid">
            <span>
              <small>Pet</small>
              <strong>🐾 {appointment.petName}</strong>
            </span>
            <span>
              <small>Veterinarian</small>
              <strong>{appointment.vetName}</strong>
            </span>
            <span>
              <small>Date & time</small>
              <strong>
                {formatDate(appointment.date)} · {appointment.time}
              </strong>
            </span>
            <span>
              <small>Clinic</small>
              <strong>{appointment.clinicName}</strong>
            </span>
          </div>
          <p className="appointment-address">
            ⌖ {appointment.address}
            {appointment.doctorNotes ? ` · Doctor Notes: ${appointment.doctorNotes}` : ""}
          </p>
          {editing && (
            <div className="reschedule-fields">
              <label>
                New date
                <input
                  type="date"
                  value={editDate}
                  onChange={(event) => setEditDate(event.target.value)}
                />
              </label>
              <label>
                New time
                <select value={editTime} onChange={(event) => setEditTime(event.target.value)}>
                  <option>9:00 AM</option>
                  <option>10:30 AM</option>
                  <option>1:00 PM</option>
                  <option>2:00 PM</option>
                  <option>4:30 PM</option>
                </select>
              </label>
              <button
                type="button"
                className="green-button"
                onClick={() => void saveReschedule(appointment.id)}
              >
                Save time
              </button>
            </div>
          )}
          <div className="appointment-actions">
            {isStaff && appointment.status === "Upcoming" && (
              <button
                type="button"
                className="outline-button"
                onClick={() => void handleStatus(appointment.id, "Confirmed")}
              >
                Confirm
              </button>
            )}
            {isStaff && (appointment.status === "Upcoming" || appointment.status === "Confirmed") && (
              <button
                type="button"
                className="green-button"
                onClick={() => void handleStatus(appointment.id, "Completed")}
              >
                Complete
              </button>
            )}
            {(appointment.status === "Upcoming" || appointment.status === "Confirmed") && !editing && (
              <>
                <button
                  type="button"
                  className="quiet-button"
                  onClick={() => beginReschedule(appointment)}
                >
                  Reschedule
                </button>
                <button
                  type="button"
                  className="cancel-appointment"
                  onClick={() => void handleCancel(appointment)}
                >
                  Cancel
                </button>
              </>
            )}
            {editing && (
              <button type="button" className="quiet-button" onClick={() => setEditingId("")}>
                Close
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading appointment-heading">
        <div>
          <p className="dashboard-eyebrow">CARE CALENDAR</p>
          <h1>Appointments</h1>
          <p>Keep upcoming visits and past care records organized in one place.</p>
        </div>
        {user?.role !== "doctor" && (
          <Link to="/appointments/book" className="green-button">
            + Book New Appointment
          </Link>
        )}
      </section>
      <section className="appointment-summary-strip">
        <span>
          <strong>{upcoming.length}</strong> upcoming visits
        </span>
        <span>
          <strong>{past.length}</strong> completed / past visits
        </span>
        <span className="appointment-strip-note">Live appointment sync enabled.</span>
      </section>
      <section className="appointment-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">NEXT UP</p>
            <h2>Upcoming Appointments</h2>
          </div>
          {user?.role !== "doctor" && (
            <Link to="/appointments/book" className="text-link">
              Book another <span>→</span>
            </Link>
          )}
        </div>
        {upcoming.length ? (
          upcoming.map(appointmentCard)
        ) : (
          <div className="empty-pet-state appointment-empty">
            <span>▣</span>
            <h1>No upcoming appointments</h1>
            <p>Book a visit when your pet needs care.</p>
            {user?.role !== "doctor" && (
              <Link to="/appointments/book" className="green-button">
                Book Appointment
              </Link>
            )}
          </div>
        )}
      </section>
      <section className="appointment-section past-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">CARE HISTORY</p>
            <h2>Past & Cancelled Appointments</h2>
          </div>
        </div>
        {past.length ? (
          past.map(appointmentCard)
        ) : (
          <p className="appointment-none">No past appointments yet.</p>
        )}
      </section>
    </PetPageLayout>
  );
}

export default Appointments;

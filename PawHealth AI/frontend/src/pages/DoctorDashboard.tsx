import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { useAuth } from "../context/AuthContext";
import { getAppointments, updateAppointment } from "../services/appointmentService";
import { getMedicalRecords } from "../services/medicalRecordService";
import { getPets } from "../services/petService";
import { downloadPetReportPdf } from "../services/reportService";
import { updateDoctorProfile } from "../services/vetService";
import type { Appointment } from "../types/appointment";
import type { MedicalRecord } from "../types/medicalRecord";
import type { Pet } from "../types/pet";
import "../App.css";

function DoctorDashboard() {
  const { user, refreshUser } = useAuth();
  const docProfile = user?.doctorProfile;
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [specialization, setSpecialization] = useState(docProfile?.specialization ?? "");
  const [nextAvailable, setNextAvailable] = useState(docProfile?.nextAvailable ?? "");
  const [isOpen, setIsOpen] = useState(docProfile?.isOpen ?? true);
  const [statusMsg, setStatusMsg] = useState("");

  async function loadAll() {
    const [aptList, petList, recList] = await Promise.all([
      getAppointments(),
      getPets(),
      getMedicalRecords(),
    ]);
    setAppointments(aptList);
    setPets(petList);
    setRecords(recList);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (docProfile) {
      setSpecialization(docProfile.specialization ?? "");
      setNextAvailable(docProfile.nextAvailable ?? "");
      setIsOpen(docProfile.isOpen);
    }
  }, [docProfile]);

  async function handleStatusChange(aptId: string, status: Appointment["status"]) {
    const notes = noteDrafts[aptId];
    await updateAppointment(aptId, { status, doctorNotes: notes });
    setStatusMsg(`Appointment updated to ${status}`);
    await loadAll();
  }

  async function saveDoctorSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!docProfile) return;
    await updateDoctorProfile(docProfile.id, {
      specialization,
      nextAvailable,
      isOpen,
    });
    await refreshUser();
    setStatusMsg("Clinic profile & availability updated");
    window.setTimeout(() => setStatusMsg(""), 3000);
  }

  const upcomingCount = appointments.filter((a) => a.status === "Upcoming" || a.status === "Confirmed").length;

  return (
    <PetPageLayout>
      <section className="welcome-section">
        <div>
          <p className="dashboard-eyebrow">VETERINARY DOCTOR CONSOLE</p>
          <h1>Welcome, {user?.name}</h1>
          <p>
            {docProfile?.clinicName ?? "Veterinary Clinic"} · {docProfile?.specialization ?? "General Practice"}
          </p>
        </div>
        {statusMsg && <span className="settings-toast">✓ {statusMsg}</span>}
      </section>

      <section className="role-stats-grid">
        <div className="role-stat-card">
          <span>Active Schedule</span>
          <strong>{upcomingCount}</strong>
          <small>Upcoming / confirmed visits</small>
        </div>
        <div className="role-stat-card">
          <span>Total Appointments</span>
          <strong>{appointments.length}</strong>
          <small>Assigned to you</small>
        </div>
        <div className="role-stat-card">
          <span>Registered Pets</span>
          <strong>{pets.length}</strong>
          <small>Accessible patient profiles</small>
        </div>
        <div className="role-stat-card">
          <span>Medical Records</span>
          <strong>{records.length}</strong>
          <small>Clinical histories on file</small>
        </div>
      </section>

      <section className="doctor-workspace-grid">
        <div className="settings-card">
          <div className="settings-card-heading">
            <div>
              <p className="section-kicker">APPOINTMENT SCHEDULE</p>
              <h2>Manage patient visits</h2>
            </div>
            <Link to="/medical-records/add" className="green-button">
              + Add Clinical Record
            </Link>
          </div>
          <div className="doctor-appointment-list">
            {appointments.map((apt) => (
              <article className="doctor-apt-card" key={apt.id}>
                <div className="doctor-apt-top">
                  <div>
                    <strong>
                      🐾 {apt.petName} ({apt.type})
                    </strong>
                    <p>
                      Owner: {apt.ownerName || "Pet Owner"} · {apt.date} at {apt.time}
                    </p>
                    <small>Reason: {apt.reason}</small>
                  </div>
                  <span className={`appointment-status appointment-${apt.status.toLowerCase()}`}>
                    {apt.status}
                  </span>
                </div>
                <textarea
                  rows={2}
                  placeholder="Add clinical or consultation notes..."
                  value={noteDrafts[apt.id] ?? apt.doctorNotes ?? ""}
                  onChange={(event) =>
                    setNoteDrafts((prev) => ({ ...prev, [apt.id]: event.target.value }))
                  }
                />
                <div className="doctor-apt-actions">
                  {apt.status === "Upcoming" && (
                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => void handleStatusChange(apt.id, "Confirmed")}
                    >
                      Confirm Visit
                    </button>
                  )}
                  {(apt.status === "Upcoming" || apt.status === "Confirmed") && (
                    <button
                      type="button"
                      className="green-button"
                      onClick={() => void handleStatusChange(apt.id, "Completed")}
                    >
                      Mark Completed
                    </button>
                  )}
                  {apt.status !== "Cancelled" && apt.status !== "Completed" && (
                    <button
                      type="button"
                      className="cancel-appointment"
                      onClick={() => void handleStatusChange(apt.id, "Cancelled")}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    className="quiet-button"
                    onClick={() => void downloadPetReportPdf(apt.petId, apt.petName)}
                  >
                    ⬇ Patient PDF
                  </button>
                </div>
              </article>
            ))}
            {appointments.length === 0 && <p>No appointments scheduled yet.</p>}
          </div>
        </div>

        <aside className="settings-card">
          <div className="settings-card-heading">
            <div>
              <p className="section-kicker">AVAILABILITY & PROFILE</p>
              <h2>Clinic Settings</h2>
            </div>
          </div>
          <form className="settings-password-form" onSubmit={saveDoctorSettings}>
            <label>
              Specialization
              <input
                value={specialization}
                onChange={(event) => setSpecialization(event.target.value)}
              />
            </label>
            <label>
              Next Available Slot
              <input
                value={nextAvailable}
                onChange={(event) => setNextAvailable(event.target.value)}
              />
            </label>
            <label className="preference-row">
              <span>
                <strong>Clinic Open Status</strong>
                <small>{isOpen ? "Currently accepting visits" : "Currently closed"}</small>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isOpen}
                className={`toggle-switch ${isOpen ? "on" : ""}`}
                onClick={() => setIsOpen((v) => !v)}
              >
                <i />
              </button>
            </label>
            <button type="submit" className="green-button">
              Save Availability
            </button>
          </form>
        </aside>
      </section>
    </PetPageLayout>
  );
}

export default DoctorDashboard;

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import PetPageLayout from "../components/PetPageLayout";
import {
  createAdminDoctor,
  deleteAdminDoctor,
  getAdminOverview,
  getAdminUsers,
  updateAdminDoctor,
  updateAdminUser,
} from "../services/adminService";
import type { ActivityLogItem, AdminOverviewStats } from "../services/adminService";
import { getAppointments } from "../services/appointmentService";
import { getMedicalRecords } from "../services/medicalRecordService";
import { getVets } from "../services/vetService";
import type { Appointment } from "../types/appointment";
import type { AuthUser } from "../types/auth";
import type { MedicalRecord } from "../types/medicalRecord";
import type { VetClinic } from "../types/vet";
import "../App.css";

type AdminTab = "users" | "doctors" | "appointments" | "records" | "logs";

function AdminDashboard() {
  const [tab, setTab] = useState<AdminTab>("users");
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [doctors, setDoctors] = useState<VetClinic[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [toast, setToast] = useState("");

  // Add Doctor Form
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docClinic, setDocClinic] = useState("");
  const [docSpec, setDocSpec] = useState("General Veterinary Medicine");
  const [docPhone, setDocPhone] = useState("");
  const [docAddress, setDocAddress] = useState("");

  async function loadAll() {
    const [overview, userList, docList, aptList, recList] = await Promise.all([
      getAdminOverview(),
      getAdminUsers(),
      getVets(true),
      getAppointments(),
      getMedicalRecords(),
    ]);
    setStats(overview.stats);
    setLogs(overview.recentLogs);
    setUsers(userList);
    setDoctors(docList);
    setAppointments(aptList);
    setRecords(recList);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3000);
  }

  async function toggleUserActive(target: AuthUser) {
    await updateAdminUser(target.id, { isActive: !target.isActive });
    notify(`Updated status for ${target.name}`);
    await loadAll();
  }

  async function toggleDoctorApproval(doc: VetClinic) {
    await updateAdminDoctor(doc.id, { isApproved: !doc.isApproved });
    notify(`${doc.vetName} ${doc.isApproved ? "suspended" : "approved"}`);
    await loadAll();
  }

  async function handleRemoveDoctor(doc: VetClinic) {
    if (!window.confirm(`Remove doctor ${doc.vetName}?`)) return;
    await deleteAdminDoctor(doc.id);
    notify(`Removed ${doc.vetName}`);
    await loadAll();
  }

  async function handleAddDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await createAdminDoctor({
      name: docName,
      email: docEmail,
      clinicName: docClinic,
      specialization: docSpec,
      phone: docPhone,
      address: docAddress,
    });
    setDocName("");
    setDocEmail("");
    setDocClinic("");
    setDocPhone("");
    setDocAddress("");
    notify("New doctor created");
    await loadAll();
  }

  return (
    <PetPageLayout>
      <section className="welcome-section">
        <div>
          <p className="dashboard-eyebrow">SYSTEM ADMINISTRATION</p>
          <h1>Admin Control Center</h1>
          <p>Manage users, veterinary doctors, appointments, medical records, and audit logs.</p>
        </div>
        {toast && <span className="settings-toast">✓ {toast}</span>}
      </section>

      {stats && (
        <section className="role-stats-grid">
          <div className="role-stat-card">
            <span>Total Users</span>
            <strong>{stats.totalUsers}</strong>
            <small>{stats.petOwners} owners · {stats.doctors} doctors</small>
          </div>
          <div className="role-stat-card">
            <span>Pets Managed</span>
            <strong>{stats.pets}</strong>
            <small>{stats.vaccinations} vaccinations</small>
          </div>
          <div className="role-stat-card">
            <span>Appointments</span>
            <strong>{stats.appointments}</strong>
            <small>{stats.upcomingAppointments} upcoming/confirmed</small>
          </div>
          <div className="role-stat-card">
            <span>AI & Records</span>
            <strong>{stats.medicalRecords + stats.skinPredictions + stats.symptomAssessments}</strong>
            <small>{stats.medicalRecords} records · {stats.skinPredictions + stats.symptomAssessments} AI runs</small>
          </div>
        </section>
      )}

      <section className="admin-tabs">
        {(
          [
            ["users", `Users (${users.length})`],
            ["doctors", `Doctors (${doctors.length})`],
            ["appointments", `Appointments (${appointments.length})`],
            ["records", `Medical Records (${records.length})`],
            ["logs", `Activity Logs (${logs.length})`],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </section>

      {tab === "users" && (
        <section className="settings-card">
          <h2>Registered Users</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.isActive ? "Active" : "Suspended"}</td>
                    <td>
                      {u.role !== "admin" && (
                        <button
                          type="button"
                          className="quiet-button"
                          onClick={() => void toggleUserActive(u)}
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "doctors" && (
        <section className="admin-doctors-grid">
          <div className="settings-card">
            <h2>Doctor Directory</h2>
            <div className="doctor-appointment-list">
              {doctors.map((d) => (
                <article className="doctor-apt-card" key={d.id}>
                  <div className="doctor-apt-top">
                    <div>
                      <strong>
                        {d.vetName} — {d.name}
                      </strong>
                      <p>
                        {d.specialization} · License: {d.licenseNumber || "N/A"}
                      </p>
                      <small>
                        {d.address} · Next: {d.nextAvailable}
                      </small>
                    </div>
                    <span className={d.isApproved ? "open-status" : "closed-status"}>
                      {d.isApproved ? "Approved" : "Suspended"}
                    </span>
                  </div>
                  <div className="doctor-apt-actions">
                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => void toggleDoctorApproval(d)}
                    >
                      {d.isApproved ? "Suspend Doctor" : "Approve Doctor"}
                    </button>
                    <button
                      type="button"
                      className="cancel-appointment"
                      onClick={() => void handleRemoveDoctor(d)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="settings-card">
            <h2>Add Doctor</h2>
            <form className="settings-password-form" onSubmit={handleAddDoctor}>
              <label>
                Doctor Name
                <input
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Dr. Priya Nair"
                />
              </label>
              <label>
                Email
                <input
                  required
                  type="email"
                  value={docEmail}
                  onChange={(e) => setDocEmail(e.target.value)}
                  placeholder="priya@pawhealth.ai"
                />
              </label>
              <label>
                Clinic Name
                <input
                  required
                  value={docClinic}
                  onChange={(e) => setDocClinic(e.target.value)}
                  placeholder="Summit Vet Clinic"
                />
              </label>
              <label>
                Specialization
                <input
                  required
                  value={docSpec}
                  onChange={(e) => setDocSpec(e.target.value)}
                />
              </label>
              <label>
                Phone
                <input
                  value={docPhone}
                  onChange={(e) => setDocPhone(e.target.value)}
                  placeholder="(503) 555-0190"
                />
              </label>
              <label>
                Address
                <input
                  value={docAddress}
                  onChange={(e) => setDocAddress(e.target.value)}
                  placeholder="Portland, OR"
                />
              </label>
              <button type="submit" className="green-button">
                + Create Doctor Account
              </button>
            </form>
          </aside>
        </section>
      )}

      {tab === "appointments" && (
        <section className="settings-card">
          <h2>All System Appointments</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pet</th>
                  <th>Owner</th>
                  <th>Doctor</th>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id}>
                    <td>{a.petName}</td>
                    <td>{a.ownerName || "-"}</td>
                    <td>{a.vetName}</td>
                    <td>
                      {a.date} · {a.time}
                    </td>
                    <td>{a.type}</td>
                    <td>{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "records" && (
        <section className="settings-card">
          <h2>Medical Records Registry</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pet</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Diagnosis</th>
                  <th>Clinic</th>
                  <th>Prescription</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td>{r.petName}</td>
                    <td>{r.date}</td>
                    <td>{r.type}</td>
                    <td>{r.diagnosis}</td>
                    <td>{r.clinic}</td>
                    <td>{r.prescription}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "logs" && (
        <section className="settings-card">
          <h2>Recent System Activity Logs</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Role</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{l.action}</td>
                    <td>{l.actorEmail}</td>
                    <td>{l.actorRole}</td>
                    <td>{l.details}</td>
                    <td>{new Date(l.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </PetPageLayout>
  );
}

export default AdminDashboard;

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { deleteMedicalRecord, getMedicalRecords } from "../services/medicalRecordService";
import { getPets } from "../services/petService";
import { downloadPetReportPdf } from "../services/reportService";
import type { MedicalRecord } from "../types/medicalRecord";
import type { Pet } from "../types/pet";
import "../App.css";

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function MedicalRecords() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [search, setSearch] = useState("");
  const [petFilter, setPetFilter] = useState("All pets");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [detailsId, setDetailsId] = useState("");

  async function loadAll() {
    const [recList, petList] = await Promise.all([getMedicalRecords(), getPets()]);
    setRecords(recList);
    setPets(petList);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const filtered = records.filter(
    (record) =>
      `${record.petName} ${record.diagnosis} ${record.clinic}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (petFilter === "All pets" || record.petName === petFilter) &&
      (typeFilter === "All types" || record.type === typeFilter),
  );

  async function remove(record: MedicalRecord) {
    if (!window.confirm(`Delete this record for ${record.petName}?`)) return;
    await deleteMedicalRecord(record.id);
    await loadAll();
  }

  function card(record: MedicalRecord) {
    const open = detailsId === record.id;
    return (
      <article className="medical-record-card" key={record.id}>
        <div className={`record-type-icon type-${record.type.toLowerCase().replace(" ", "-")}`}>
          ▤
        </div>
        <div className="medical-record-main">
          <div className="medical-record-heading">
            <div>
              <p className="section-kicker">
                {record.petName} · {formatDate(record.date)}
              </p>
              <h2>{record.diagnosis}</h2>
            </div>
            <span className="record-type-badge">{record.type}</span>
          </div>
          <div className="medical-record-grid">
            <span>
              <small>Vet / clinic</small>
              <strong>{record.clinic}</strong>
            </span>
            <span>
              <small>Prescription</small>
              <strong>{record.prescription || "None"}</strong>
            </span>
            <span>
              <small>Documents</small>
              <strong>{record.documentName || "No document"}</strong>
            </span>
          </div>
          {open && (
            <div className="record-detail-expanded">
              <span>
                <small>Vet notes</small>
                <p>{record.vetNotes || "No notes added."}</p>
              </span>
              {record.treatmentDetails && (
                <span>
                  <small>Treatment details</small>
                  <p>{record.treatmentDetails}</p>
                </span>
              )}
            </div>
          )}
          <div className="medical-record-actions">
            <button
              type="button"
              className="outline-button"
              onClick={() => setDetailsId(open ? "" : record.id)}
            >
              {open ? "Hide Details" : "View Details"}
            </button>
            <button
              type="button"
              className="quiet-button"
              onClick={() => void downloadPetReportPdf(record.petId, record.petName)}
            >
              ⬇ Pet PDF
            </button>
            <button
              type="button"
              className="quiet-button"
              onClick={() => navigate(`/medical-records/${record.id}/edit`)}
            >
              Edit
            </button>
            <button
              type="button"
              className="cancel-appointment"
              onClick={() => void remove(record)}
            >
              Delete
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading record-heading">
        <div>
          <p className="dashboard-eyebrow">CARE DOCUMENTS</p>
          <h1>Medical Records</h1>
          <p>Keep diagnoses, prescriptions, treatments, and veterinary notes together.</p>
        </div>
        <Link to="/medical-records/add" className="green-button">
          + Add Medical Record
        </Link>
      </section>
      <section className="record-toolbar">
        <label className="record-search">
          <span>⌕</span>
          <input
            aria-label="Search records"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search diagnosis, clinic, or pet"
          />
        </label>
        <select
          aria-label="Filter records by pet"
          value={petFilter}
          onChange={(event) => setPetFilter(event.target.value)}
        >
          <option>All pets</option>
          {pets.map((pet) => (
            <option key={pet.id}>{pet.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter records by type"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option>All types</option>
          <option>Examination</option>
          <option>Diagnosis</option>
          <option>Prescription</option>
          <option>Lab Report</option>
          <option>Surgery</option>
        </select>
      </section>
      <div className="record-results-count">
        <strong>{filtered.length} records</strong>
        <span>Stored securely in the veterinary database.</span>
      </div>
      <section className="medical-record-list">
        {filtered.length ? (
          filtered.map(card)
        ) : (
          <div className="empty-pet-state">
            <span>▤</span>
            <h1>No records found</h1>
            <p>Try changing your search or add a new medical record.</p>
            <Link to="/medical-records/add" className="green-button">
              Add Record
            </Link>
          </div>
        )}
      </section>
    </PetPageLayout>
  );
}

export default MedicalRecords;

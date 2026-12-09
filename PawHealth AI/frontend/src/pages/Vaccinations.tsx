import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { getPets } from "../services/petService";
import { deleteVaccination, getVaccinations } from "../services/vaccinationService";
import type { Pet } from "../types/pet";
import type { Vaccination } from "../types/vaccination";
import "../App.css";

function displayDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Vaccinations() {
  const navigate = useNavigate();
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [petFilter, setPetFilter] = useState("All pets");
  const [detailsId, setDetailsId] = useState("");

  async function loadAll() {
    const [vaxList, petList] = await Promise.all([getVaccinations(), getPets()]);
    setVaccinations(vaxList);
    setPets(petList);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const filtered = vaccinations.filter(
    (vaccination) => petFilter === "All pets" || vaccination.petName === petFilter,
  );

  async function handleDelete(vaccination: Vaccination) {
    if (!window.confirm(`Delete the ${vaccination.vaccineName} record for ${vaccination.petName}?`))
      return;
    await deleteVaccination(vaccination.id);
    await loadAll();
  }

  function card(vaccination: Vaccination) {
    const detailsOpen = detailsId === vaccination.id;
    return (
      <article
        className={`vaccination-card vaccination-${vaccination.status.toLowerCase()}`}
        key={vaccination.id}
      >
        <div className={`vaccination-icon ${vaccination.status.toLowerCase()}`}>✚</div>
        <div className="vaccination-card-main">
          <div className="vaccination-card-heading">
            <div>
              <p className="section-kicker">
                {vaccination.petName} · {vaccination.clinic}
              </p>
              <h2>{vaccination.vaccineName}</h2>
            </div>
            <span className={`vaccination-status status-${vaccination.status.toLowerCase()}`}>
              {vaccination.status}
            </span>
          </div>
          <div className="vaccination-detail-grid">
            <span>
              <small>Vaccination date</small>
              <strong>{displayDate(vaccination.vaccinationDate)}</strong>
            </span>
            <span>
              <small>Next due date</small>
              <strong>{displayDate(vaccination.nextDueDate)}</strong>
            </span>
            <span>
              <small>Reminder</small>
              <strong>{vaccination.reminder}</strong>
            </span>
          </div>
          {detailsOpen && (
            <div className="vaccination-notes-display">
              <small>Notes</small>
              <p>{vaccination.notes || "No notes added."}</p>
            </div>
          )}
          <div className="vaccination-card-actions">
            <button
              type="button"
              className="outline-button"
              onClick={() => setDetailsId(detailsOpen ? "" : vaccination.id)}
            >
              {detailsOpen ? "Hide Details" : "View Details"}
            </button>
            <button
              type="button"
              className="quiet-button"
              onClick={() => navigate(`/vaccinations/${vaccination.id}/edit`)}
            >
              Edit
            </button>
            <button
              type="button"
              className="cancel-appointment"
              onClick={() => void handleDelete(vaccination)}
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
      <section className="pet-page-heading vaccination-heading">
        <div>
          <p className="dashboard-eyebrow">PREVENTATIVE CARE</p>
          <h1>Vaccinations</h1>
          <p>Keep every pet's vaccine records and reminders easy to find.</p>
        </div>
        <Link to="/vaccinations/add" className="green-button">
          + Add Vaccination
        </Link>
      </section>
      <section className="vaccination-toolbar">
        <div>
          <strong>{filtered.length} records</strong>
          <span>Synced with reminder alerts.</span>
        </div>
        <select
          aria-label="Filter vaccinations by pet"
          value={petFilter}
          onChange={(event) => setPetFilter(event.target.value)}
        >
          <option>All pets</option>
          {pets.map((pet) => (
            <option key={pet.id}>{pet.name}</option>
          ))}
        </select>
      </section>
      <section className="vaccination-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">UPCOMING CARE</p>
            <h2>Upcoming Vaccinations</h2>
          </div>
        </div>
        {filtered.filter((v) => v.status === "Upcoming").map(card)}
      </section>
      <section className="vaccination-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">COMPLETED CARE</p>
            <h2>Completed Vaccinations</h2>
          </div>
        </div>
        {filtered.filter((v) => v.status === "Completed").map(card)}
      </section>
      <section className="vaccination-section">
        <div className="section-header">
          <div>
            <p className="section-kicker">ACTION NEEDED</p>
            <h2>Overdue Vaccinations</h2>
          </div>
        </div>
        {filtered.filter((v) => v.status === "Overdue").map(card)}
      </section>
    </PetPageLayout>
  );
}

export default Vaccinations;

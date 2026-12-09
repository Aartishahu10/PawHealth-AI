import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import PetPageLayout from "../components/PetPageLayout";
import { deletePet, getPets } from "../services/petService";
import { downloadPetReportPdf } from "../services/reportService";
import type { Pet } from "../types/pet";
import "../App.css";

function Pets() {
  const navigate = useNavigate();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadPets() {
    setLoading(true);
    try {
      setPets(await getPets());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPets();
  }, []);

  async function handleDelete(pet: Pet) {
    if (!window.confirm(`Delete ${pet.name}'s profile?`)) return;
    await deletePet(pet.id);
    await loadPets();
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading">
        <div>
          <p className="dashboard-eyebrow">YOUR COMPANIONS</p>
          <h1>My Pets</h1>
          <p>Keep every important detail about your pets close at hand.</p>
        </div>
        <Link to="/pets/add" className="green-button">
          + Add New Pet
        </Link>
      </section>
      <section className="pet-count-bar">
        <strong>
          {pets.length} {pets.length === 1 ? "pet" : "pets"}
        </strong>
        <span>{loading ? "Loading pets..." : "Synced with PawHealth database."}</span>
      </section>
      <div className="pet-card-grid">
        {pets.map((pet) => (
          <article className="pet-card" key={pet.id}>
            <div className="pet-card-cover">
              <span className="pet-card-photo">{pet.photo}</span>
              <span className="status-pill">
                <i /> {pet.healthStatus}
              </span>
            </div>
            <div className="pet-card-body">
              <div className="pet-card-title">
                <div>
                  <h2>{pet.name}</h2>
                  <p>
                    {pet.species} · {pet.breed}
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-pdf-btn"
                  title="Download PDF Health Report"
                  onClick={() => void downloadPetReportPdf(pet.id, pet.name)}
                >
                  ⬇ PDF
                </button>
              </div>
              <div className="pet-details-grid">
                <span>
                  <small>Age</small>
                  <strong>{pet.age} years</strong>
                </span>
                <span>
                  <small>Gender</small>
                  <strong>{pet.gender}</strong>
                </span>
                <span>
                  <small>Weight</small>
                  <strong>{pet.weight} kg</strong>
                </span>
              </div>
              <div className="pet-card-actions">
                <button className="outline-button" onClick={() => navigate(`/pets/${pet.id}`)}>
                  View Profile
                </button>
                <button
                  className="icon-action"
                  aria-label={`Edit ${pet.name}`}
                  onClick={() => navigate(`/pets/${pet.id}/edit`)}
                >
                  ✎
                </button>
                <button
                  className="icon-action delete-action"
                  aria-label={`Delete ${pet.name}`}
                  onClick={() => void handleDelete(pet)}
                >
                  ⌫
                </button>
              </div>
            </div>
          </article>
        ))}
        <Link to="/pets/add" className="add-pet-card">
          <span>+</span>
          <strong>Add another pet</strong>
          <small>Build a profile in under a minute</small>
        </Link>
      </div>
    </PetPageLayout>
  );
}

export default Pets;

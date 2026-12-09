import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PetForm from "../components/PetForm";
import PetPageLayout from "../components/PetPageLayout";
import { getMedicalRecords } from "../services/medicalRecordService";
import { getPet, updatePet } from "../services/petService";
import { getPredictions } from "../services/predictionService";
import { downloadPetReportPdf } from "../services/reportService";
import { getVaccinations } from "../services/vaccinationService";
import { getAppointments } from "../services/appointmentService";
import type { Appointment } from "../types/appointment";
import type { MedicalRecord } from "../types/medicalRecord";
import type { Pet, PetInput } from "../types/pet";
import type { Prediction } from "../types/prediction";
import type { Vaccination } from "../types/vaccination";
import "../App.css";

function PetDetails({ edit = false }: { edit?: boolean }) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [pet, setPet] = useState<Pet | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getPet(id),
      getVaccinations(),
      getMedicalRecords(),
      getPredictions(),
      getAppointments(),
    ])
      .then(([petItem, vaxList, recList, predList, aptList]) => {
        setPet(petItem);
        setVaccinations(vaxList.filter((v) => v.petId === id));
        setRecords(recList.filter((r) => r.petId === id));
        setPredictions(predList.filter((p) => p.petId === id));
        setAppointments(aptList.filter((a) => a.petId === id));
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <PetPageLayout>
        <p>Loading pet profile...</p>
      </PetPageLayout>
    );
  }

  if (!pet) {
    return (
      <PetPageLayout>
        <div className="empty-pet-state">
          <span>🐾</span>
          <h1>Pet profile not found</h1>
          <p>This profile may have been removed or belongs to another account.</p>
          <Link to="/pets" className="green-button">
            Back to My Pets
          </Link>
        </div>
      </PetPageLayout>
    );
  }

  const currentPet = pet;
  const overdueVaccinations = vaccinations.filter((v) => v.status === "Overdue");
  const nextVaccination = vaccinations.find((v) => v.status === "Upcoming");
  const nextApt = appointments.find((a) => a.status === "Upcoming" || a.status === "Confirmed");
  const latestPred = predictions[0];

  async function handleUpdate(values: PetInput) {
    await updatePet(currentPet.id, values);
    navigate(`/pets/${currentPet.id}`);
  }

  return (
    <PetPageLayout>
      <div className="pet-breadcrumb">
        <Link to="/pets">My Pets</Link>
        <span>/</span>
        <strong>{currentPet.name}</strong>
      </div>
      {edit ? (
        <>
          <section className="pet-page-heading compact-heading">
            <div>
              <p className="dashboard-eyebrow">EDIT PROFILE</p>
              <h1>Update {currentPet.name}</h1>
              <p>Keep this pet's information current.</p>
            </div>
          </section>
          <section className="form-panel">
            <PetForm
              initialValues={currentPet}
              submitLabel="Save Changes"
              onSubmit={(vals) => void handleUpdate(vals)}
              onCancel={() => navigate(`/pets/${currentPet.id}`)}
            />
          </section>
        </>
      ) : (
        <>
          <section className="pet-profile-hero">
            <div className="large-pet-photo">{currentPet.photo}</div>
            <div>
              <p className="dashboard-eyebrow">PET PROFILE</p>
              <h1>{currentPet.name}</h1>
              <p>
                {currentPet.species} · {currentPet.breed}
              </p>
              <span className="status-pill">
                <i /> {currentPet.healthStatus}
              </span>
            </div>
            <div className="hero-action-group">
              <button
                type="button"
                className="outline-button"
                onClick={() => void downloadPetReportPdf(currentPet.id, currentPet.name)}
              >
                ⬇ Download PDF Report
              </button>
              <Link to={`/pets/${currentPet.id}/edit`} className="green-button">
                ✎ Edit Profile
              </Link>
            </div>
          </section>

          <section className="profile-info-grid">
            <div className="profile-info-card">
              <p className="section-kicker">PET INFORMATION</p>
              <h2>About {currentPet.name}</h2>
              <div className="info-list">
                <span>
                  <small>Species</small>
                  <strong>{currentPet.species}</strong>
                </span>
                <span>
                  <small>Breed</small>
                  <strong>{currentPet.breed}</strong>
                </span>
                <span>
                  <small>Gender</small>
                  <strong>{currentPet.gender}</strong>
                </span>
                <span>
                  <small>Age</small>
                  <strong>{currentPet.age} years</strong>
                </span>
                <span>
                  <small>Weight</small>
                  <strong>{currentPet.weight} kg</strong>
                </span>
                <span>
                  <small>Color</small>
                  <strong>{currentPet.color || "Not added"}</strong>
                </span>
              </div>
              <div className="notes-block">
                <small>Notes</small>
                <p>{currentPet.notes || "No notes added yet."}</p>
              </div>
            </div>

            <div className="profile-info-card">
              <p className="section-kicker">HEALTH SUMMARY</p>
              <h2>Care at a glance</h2>
              <div className="summary-row">
                <span className="summary-icon mint">✚</span>
                <div>
                  <strong>Vaccinations</strong>
                  <p>
                    {vaccinations.length} record{vaccinations.length === 1 ? "" : "s"} ·{" "}
                    {overdueVaccinations.length
                      ? `${overdueVaccinations.length} overdue`
                      : nextVaccination
                        ? `${nextVaccination.vaccineName} due ${nextVaccination.nextDueDate}`
                        : "All records on track"}
                  </p>
                </div>
                <Link to="/vaccinations" className="summary-arrow">
                  →
                </Link>
              </div>
              <div className="summary-row">
                <span className="summary-icon lavender">✦</span>
                <div>
                  <strong>Recent AI predictions</strong>
                  <p>
                    {latestPred
                      ? `${latestPred.condition} (${latestPred.confidence}%)`
                      : "No skin analyses yet"}
                  </p>
                </div>
                <Link to="/predictions" className="summary-arrow">
                  →
                </Link>
              </div>
              <div className="summary-row">
                <span className="summary-icon blue">▤</span>
                <div>
                  <strong>Medical records</strong>
                  <p>
                    {records.length} record{records.length === 1 ? "" : "s"} available to review
                  </p>
                </div>
                <Link to="/medical-records" className="summary-arrow">
                  →
                </Link>
              </div>
            </div>
          </section>

          <section className="profile-lower-grid">
            <div className="profile-info-card">
              <div className="section-header">
                <div>
                  <p className="section-kicker">UPCOMING APPOINTMENT</p>
                  <h2>{nextApt ? nextApt.type : "No scheduled visit"}</h2>
                </div>
                <Link to="/appointments" className="text-link">
                  View calendar
                </Link>
              </div>
              {nextApt ? (
                <div className="appointment-summary">
                  <div className="date-tile">
                    <strong>{nextApt.date.slice(8, 10)}</strong>
                    <span>{nextApt.date.slice(0, 7)}</span>
                  </div>
                  <div>
                    <strong>{nextApt.vetName}</strong>
                    <p>
                      {nextApt.clinicName} · {nextApt.time}
                    </p>
                  </div>
                </div>
              ) : (
                <Link to="/appointments/book" className="text-link">
                  Book an appointment →
                </Link>
              )}
            </div>

            <div className="profile-info-card">
              <div className="section-header">
                <div>
                  <p className="section-kicker">RECENT PREDICTION</p>
                  <h2>Skin analysis</h2>
                </div>
                <Link to="/ai-analysis" className="text-link">
                  New analysis
                </Link>
              </div>
              {latestPred ? (
                <div className="prediction-summary">
                  <span className="prediction-icon">✦</span>
                  <div>
                    <strong>{latestPred.condition}</strong>
                    <p>
                      Confidence {latestPred.confidence}% · {latestPred.urgency} urgency
                    </p>
                  </div>
                  <Link to={`/predictions/${latestPred.id}`} className="summary-arrow">
                    →
                  </Link>
                </div>
              ) : (
                <p>No skin analysis uploaded yet.</p>
              )}
            </div>
          </section>
        </>
      )}
    </PetPageLayout>
  );
}

export default PetDetails;

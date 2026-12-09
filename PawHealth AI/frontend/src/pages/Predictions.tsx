import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { getPets } from "../services/petService";
import { getPredictions, getSymptomAssessments } from "../services/predictionService";
import type { Pet } from "../types/pet";
import type { Prediction, SymptomAssessment } from "../types/prediction";
import "../App.css";

function Predictions() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [symptomAssessments, setSymptomAssessments] = useState<SymptomAssessment[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [search, setSearch] = useState("");
  const [petFilter, setPetFilter] = useState("All pets");
  const [urgencyFilter, setUrgencyFilter] = useState("All urgency");

  useEffect(() => {
    Promise.all([getPredictions(), getSymptomAssessments(), getPets()]).then(
      ([skinList, symList, petList]) => {
        setPredictions(skinList);
        setSymptomAssessments(symList);
        setPets(petList);
      },
    );
  }, []);

  const filteredPredictions = useMemo(
    () =>
      predictions.filter((prediction) => {
        const matchesSearch = `${prediction.petName} ${prediction.condition}`
          .toLowerCase()
          .includes(search.toLowerCase());
        const matchesPet = petFilter === "All pets" || prediction.petName === petFilter;
        const matchesUrgency =
          urgencyFilter === "All urgency" || prediction.urgency === urgencyFilter;
        return matchesSearch && matchesPet && matchesUrgency;
      }),
    [petFilter, predictions, search, urgencyFilter],
  );

  const filteredSymptoms = useMemo(
    () =>
      symptomAssessments.filter((sym) => {
        const matchesSearch = `${sym.petName} ${sym.predictedDisease}`
          .toLowerCase()
          .includes(search.toLowerCase());
        const matchesPet = petFilter === "All pets" || sym.petName === petFilter;
        const matchesUrgency = urgencyFilter === "All urgency" || sym.urgency === urgencyFilter;
        return matchesSearch && matchesPet && matchesUrgency;
      }),
    [petFilter, search, symptomAssessments, urgencyFilter],
  );

  return (
    <PetPageLayout>
      <section className="pet-page-heading prediction-heading">
        <div>
          <p className="dashboard-eyebrow">AI & ML HEALTH RECORDS</p>
          <h1>Prediction History</h1>
          <p>Review skin vision analyses and ML symptom-based disease predictions.</p>
        </div>
        <div className="hero-action-group">
          <Link to="/urgency" className="outline-button">
            ! Symptom Predictor
          </Link>
          <Link to="/ai-analysis" className="green-button">
            ✦ New Skin Analysis
          </Link>
        </div>
      </section>

      <section className="prediction-toolbar">
        <label className="prediction-search">
          <span>⌕</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by pet or condition"
          />
        </label>
        <select
          aria-label="Filter by pet"
          value={petFilter}
          onChange={(event) => setPetFilter(event.target.value)}
        >
          <option>All pets</option>
          {pets.map((p) => (
            <option key={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by urgency"
          value={urgencyFilter}
          onChange={(event) => setUrgencyFilter(event.target.value)}
        >
          <option>All urgency</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
          <option>Emergency</option>
        </select>
      </section>

      <div className="prediction-results-header">
        <strong>
          {filteredPredictions.length} skin {filteredPredictions.length === 1 ? "analysis" : "analyses"} ·{" "}
          {filteredSymptoms.length} symptom {filteredSymptoms.length === 1 ? "prediction" : "predictions"}
        </strong>
        <span>Stored in PawHealth database</span>
      </div>

      {filteredPredictions.length ? (
        <div className="prediction-card-grid">
          {filteredPredictions.map((prediction) => (
            <article className="prediction-card" key={prediction.id}>
              <div className="prediction-thumbnail">
                <img
                  src={prediction.imageUrl}
                  alt={`${prediction.petName} skin analysis`}
                />
                <span className={`urgency-badge urgency-${prediction.urgency.toLowerCase()}`}>
                  {prediction.urgency}
                </span>
              </div>
              <div className="prediction-card-content">
                <div className="prediction-card-meta">
                  <span className="prediction-pet-avatar">
                    {prediction.petSpecies === "Cat" ? "🐱" : "🐶"}
                  </span>
                  <div>
                    <strong>{prediction.petName}</strong>
                    <span>
                      {prediction.date} · {prediction.time}
                    </span>
                  </div>
                </div>
                <h2>{prediction.condition}</h2>
                <div className="prediction-card-stats">
                  <span>
                    <small>Confidence</small>
                    <strong>{prediction.confidence}%</strong>
                  </span>
                  <span>
                    <small>Urgency</small>
                    <strong className={`urgency-text-${prediction.urgency.toLowerCase()}`}>
                      {prediction.urgency}
                    </strong>
                  </span>
                </div>
                <Link
                  to={`/predictions/${prediction.id}`}
                  className="outline-button prediction-details-link"
                >
                  View Details <span>→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-pet-state prediction-empty">
          <span>⌕</span>
          <h1>No skin analyses found</h1>
          <p>Try changing your filters or start a new skin analysis.</p>
          <Link to="/ai-analysis" className="green-button">
            Start Analysis
          </Link>
        </div>
      )}

      {filteredSymptoms.length > 0 && (
        <section className="symptom-history-section">
          <div className="section-header">
            <div>
              <p className="section-kicker">ML DISEASE PREDICTIONS</p>
              <h2>Symptom-Based Predictions</h2>
            </div>
          </div>
          <div className="doctor-appointment-list">
            {filteredSymptoms.map((sym) => (
              <article className="doctor-apt-card" key={sym.id}>
                <div className="doctor-apt-top">
                  <div>
                    <strong>
                      {sym.petName} ({sym.species}) — {sym.predictedDisease}
                    </strong>
                    <p>{sym.explanation}</p>
                    <small>Recommended: {sym.recommendation}</small>
                  </div>
                  <span className={`urgency-badge urgency-${sym.urgency.toLowerCase()}`}>
                    {sym.urgency} ({sym.confidence}%)
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </PetPageLayout>
  );
}

export default Predictions;

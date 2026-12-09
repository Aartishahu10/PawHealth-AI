import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { predictSymptoms } from "../services/aiService";
import { getPets } from "../services/petService";
import { downloadPetReportPdf } from "../services/reportService";
import type { Pet } from "../types/pet";
import type { SymptomAssessment } from "../types/prediction";
import "../App.css";

type SymptomLevel = "No" | "Mild" | "Moderate" | "Severe";

interface Symptom {
  id: string;
  label: string;
  icon: string;
  hint: string;
}

const symptoms: Symptom[] = [
  { id: "appetite", label: "Loss of appetite", icon: "🍽", hint: "Eating less or refusing food" },
  { id: "vomiting", label: "Vomiting", icon: "◒", hint: "Any recent vomiting" },
  { id: "diarrhea", label: "Diarrhea", icon: "≋", hint: "Loose or watery stool" },
  { id: "lethargy", label: "Lethargy / unusual tiredness", icon: "◌", hint: "Less energy than usual" },
  { id: "fever", label: "Fever", icon: "♨", hint: "Feels warmer than usual" },
  { id: "breathing", label: "Breathing problems", icon: "⌁", hint: "Fast, difficult, or noisy breathing" },
  { id: "coughing", label: "Coughing / sneezing", icon: "◎", hint: "Dry or wet cough, nasal discharge" },
  { id: "urination", label: "Urination difficulty", icon: "💧", hint: "Straining or frequent urination" },
  { id: "skin", label: "Skin condition severity", icon: "✦", hint: "Redness, swelling, itching, or sores" },
];

const defaultSymptoms = symptoms.reduce<Record<string, SymptomLevel>>(
  (values, symptom) => ({ ...values, [symptom.id]: "No" }),
  {},
);

function UrgencyScreen() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [selectedSymptoms, setSelectedSymptoms] = useState<Record<string, SymptomLevel>>(
    defaultSymptoms,
  );
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SymptomAssessment | null>(null);

  useEffect(() => {
    getPets().then((petList) => {
      setPets(petList);
      if (petList[0]) setSelectedPetId(petList[0].id);
    });
  }, []);

  function updateSymptom(id: string, value: SymptomLevel) {
    setSelectedSymptoms((current) => ({ ...current, [id]: value }));
    setResult(null);
    setError("");
  }

  async function checkUrgency() {
    if (!selectedPetId) return;
    setIsChecking(true);
    setResult(null);
    setError("");
    try {
      const assessment = await predictSymptoms(selectedPetId, selectedSymptoms);
      setResult(assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run ML prediction.");
    } finally {
      setIsChecking(false);
    }
  }

  function resetAssessment() {
    setSelectedSymptoms(defaultSymptoms);
    setResult(null);
    setIsChecking(false);
    setError("");
  }

  const activePet = pets.find((pet) => pet.id === selectedPetId);

  return (
    <PetPageLayout>
      <section className="pet-page-heading urgency-heading">
        <div>
          <p className="dashboard-eyebrow">ML DISEASE PREDICTION & TRIAGE</p>
          <h1>Symptom-Based Disease Predictor</h1>
          <p>
            Select observed symptoms to run our trained scikit-learn veterinary classifier for
            possible conditions and care urgency.
          </p>
        </div>
        <div className="urgency-header-note">
          <span>ⓘ</span>
          <p>ML decision support, not a substitute for veterinary diagnosis.</p>
        </div>
      </section>

      <section className="urgency-layout">
        <div className="urgency-form-panel">
          <div className="urgency-section-heading">
            <div>
              <p className="section-kicker">STEP 1</p>
              <h2>Choose a pet</h2>
            </div>
            <span>Required</span>
          </div>
          <label className="urgency-pet-select">
            Pet to evaluate
            <select
              aria-label="Pet to screen"
              value={selectedPetId}
              onChange={(event) => setSelectedPetId(event.target.value)}
            >
              {pets.map((pet) => (
                <option value={pet.id} key={pet.id}>
                  {pet.name} · {pet.species}
                </option>
              ))}
            </select>
          </label>
          <div className="urgency-section-heading symptoms-heading">
            <div>
              <p className="section-kicker">STEP 2</p>
              <h2>How is {activePet?.name ?? "your pet"} feeling?</h2>
            </div>
            <span>Select severity for each</span>
          </div>
          <div className="symptom-list">
            {symptoms.map((symptom) => (
              <div className="symptom-row" key={symptom.id}>
                <div className="symptom-label">
                  <span className="symptom-icon">{symptom.icon}</span>
                  <span>
                    <strong>{symptom.label}</strong>
                    <small>{symptom.hint}</small>
                  </span>
                </div>
                <div className="symptom-options">
                  {(["No", "Mild", "Moderate", "Severe"] as SymptomLevel[]).map((level) => (
                    <label
                      className={
                        selectedSymptoms[symptom.id] === level
                          ? `symptom-option selected ${level.toLowerCase()}`
                          : "symptom-option"
                      }
                      key={level}
                    >
                      <input
                        type="radio"
                        name={symptom.id}
                        value={level}
                        checked={selectedSymptoms[symptom.id] === level}
                        onChange={() => updateSymptom(symptom.id, level)}
                      />
                      {level}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="urgency-form-actions">
            <button type="button" className="quiet-button" onClick={resetAssessment}>
              Reset Assessment
            </button>
            <button
              type="button"
              className="green-button urgency-submit"
              disabled={isChecking || !selectedPetId}
              onClick={() => void checkUrgency()}
            >
              {isChecking ? (
                <>
                  <span className="loading-spinner urgency-spinner" /> Running ML Model...
                </>
              ) : (
                <>✦ Predict Condition & Urgency</>
              )}
            </button>
          </div>
        </div>
        <aside className="urgency-help-panel">
          <div className="urgency-help-icon">!</div>
          <h2>When to seek help</h2>
          <p>
            Our trained Random Forest model ranks possible veterinary conditions and pairs them
            with clinical red-flag urgency rules.
          </p>
          <div className="urgency-help-list">
            <span>
              <b className="low-dot" />
              Low <small>Monitor at home</small>
            </span>
            <span>
              <b className="medium-dot" />
              Medium <small>Book a vet visit</small>
            </span>
            <span>
              <b className="high-dot" />
              High <small>Contact your vet promptly</small>
            </span>
            <span>
              <b className="emergency-dot" />
              Emergency <small>Seek help immediately</small>
            </span>
          </div>
        </aside>
      </section>

      {result && (
        <section className={`urgency-result urgency-result-${result.level.toLowerCase()}`}>
          <div className="urgency-result-top">
            <div>
              <p className="section-kicker">
                ML PREDICTION COMPLETE · {activePet?.name} · {result.modelType || "scikit-learn"}
              </p>
              <h2>
                {result.predictedDisease} ({result.confidence}% match)
              </h2>
            </div>
            <span className={`urgency-badge urgency-${result.level.toLowerCase()}`}>
              {result.level}
            </span>
          </div>
          <div className="urgency-result-body">
            <div className="urgency-result-mark">
              {result.level === "Emergency" ? "!" : result.level === "Low" ? "✓" : "!"}
            </div>
            <div>
              <h3>{result.explanation}</h3>
              <p>
                <strong>Recommended next action:</strong> {result.action}
              </p>
            </div>
          </div>
          {result.topDiseases && result.topDiseases.length > 0 && (
            <div className="ml-top-diseases">
              <h4>Top ML Disease Probabilities</h4>
              {result.topDiseases.map((d) => (
                <div className="condition-row" key={d.name}>
                  <span>{d.name}</span>
                  <strong>{d.confidence}%</strong>
                  <div>
                    <i style={{ width: `${d.confidence}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          {result.level === "Emergency" && (
            <div className="emergency-warning">
              ⚠ Emergency warning: contact a veterinarian or emergency clinic immediately. This
              screening cannot rule out a serious condition.
            </div>
          )}
          <div className="urgency-result-actions">
            <button type="button" className="quiet-button" onClick={resetAssessment}>
              Reset Assessment
            </button>
            {activePet && (
              <button
                type="button"
                className="outline-button"
                onClick={() => void downloadPetReportPdf(activePet.id, activePet.name)}
              >
                ⬇ Download PDF Report
              </button>
            )}
            {result.level !== "Low" && (
              <Link to="/vets" className="green-button">
                Consult a Vet <span>→</span>
              </Link>
            )}
          </div>
        </section>
      )}
    </PetPageLayout>
  );
}

export default UrgencyScreen;

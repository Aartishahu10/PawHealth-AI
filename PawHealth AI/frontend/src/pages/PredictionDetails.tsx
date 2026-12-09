import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { getPrediction } from "../services/predictionService";
import { downloadPetReportPdf } from "../services/reportService";
import type { Prediction } from "../types/prediction";
import "../App.css";

function PredictionDetails() {
  const { id = "" } = useParams();
  const [prediction, setPrediction] = useState<Prediction | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getPrediction(id)
      .then(setPrediction)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <PetPageLayout>
        <p>Loading prediction details...</p>
      </PetPageLayout>
    );
  }

  if (!prediction) {
    return (
      <PetPageLayout>
        <div className="empty-pet-state">
          <span>✦</span>
          <h1>Prediction not found</h1>
          <p>This analysis may no longer be available.</p>
          <Link to="/predictions" className="green-button">
            Back to History
          </Link>
        </div>
      </PetPageLayout>
    );
  }

  return (
    <PetPageLayout>
      <div className="pet-breadcrumb">
        <Link to="/predictions">Prediction History</Link>
        <span>/</span>
        <strong>
          {prediction.petName} · {prediction.date}
        </strong>
      </div>
      <section className="prediction-detail-header">
        <div>
          <p className="dashboard-eyebrow">
            ANALYSIS DETAIL {prediction.provider ? `· ${prediction.provider}` : ""}
          </p>
          <h1>{prediction.condition}</h1>
          <p>
            {prediction.petName} · {prediction.date} at {prediction.time}
          </p>
        </div>
        <span className={`urgency-badge urgency-${prediction.urgency.toLowerCase()}`}>
          {prediction.urgency} urgency
        </span>
      </section>
      <section className="prediction-detail-layout">
        <div className="prediction-image-panel">
          <img
            src={prediction.imageUrl}
            alt={`Original skin image for ${prediction.petName}`}
          />
          <span>Original uploaded image</span>
        </div>
        <div className="prediction-detail-main">
          <div className="detail-highlight-grid">
            <div className="detail-highlight">
              <span className="result-label">CONFIDENCE</span>
              <strong>{prediction.confidence}%</strong>
              <div className="confidence-track">
                <span style={{ width: `${prediction.confidence}%` }} />
              </div>
            </div>
            <div className="detail-highlight urgency-highlight">
              <span className="result-label">URGENCY</span>
              <strong>{prediction.urgency}</strong>
              <p>Review with your veterinary team.</p>
            </div>
          </div>
          <div className="prediction-info-block">
            <p className="section-kicker">PET INFORMATION</p>
            <h2>{prediction.petName}</h2>
            <p>
              {prediction.petSpecies} · {prediction.petBreed}
            </p>
          </div>
          <div className="prediction-info-block">
            <p className="section-kicker">AI EXPLANATION</p>
            <h2>What the result may mean</h2>
            <p>{prediction.explanation}</p>
          </div>
          <div className="prediction-info-block">
            <p className="section-kicker">BASIC RECOMMENDATION</p>
            <h2>Suggested next step</h2>
            <p>{prediction.recommendation}</p>
          </div>
        </div>
      </section>
      <section className="prediction-detail-bottom">
        <div className="prediction-info-block">
          <p className="section-kicker">TOP POSSIBLE CONDITIONS</p>
          <h2>What the model considered</h2>
          {prediction.topConditions.map((condition) => (
            <div className="condition-row detail-condition" key={condition.name}>
              <span>{condition.name}</span>
              <strong>{condition.confidence}%</strong>
              <div>
                <i style={{ width: `${condition.confidence}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="prediction-disclaimer">
          <span>ⓘ</span>
          <div>
            <strong>AI-assisted information only</strong>
            <p>
              This result is for assistance only and does not replace professional veterinary
              diagnosis. Contact a veterinarian for an examination and personalized advice.
            </p>
          </div>
        </div>
      </section>
      <div className="prediction-detail-actions">
        <button
          type="button"
          className="outline-button"
          onClick={() => void downloadPetReportPdf(prediction.petId, prediction.petName)}
        >
          ⬇ Download Pet PDF Report
        </button>
        <Link to="/ai-analysis" className="quiet-button">
          Analyze Another Image
        </Link>
        <Link to="/vets" className="green-button">
          Consult a Vet <span>→</span>
        </Link>
      </div>
    </PetPageLayout>
  );
}

export default PredictionDetails;

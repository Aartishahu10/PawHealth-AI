import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { analyzeSkinImage } from "../services/aiService";
import type { SkinAnalysisResult } from "../services/aiService";
import { getPets } from "../services/petService";
import { downloadPetReportPdf } from "../services/reportService";
import type { Pet } from "../types/pet";
import "../App.css";

function AIAnalysis() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SkinAnalysisResult | null>(null);

  useEffect(() => {
    getPets().then((petList) => {
      setPets(petList);
      if (petList[0]) setSelectedPetId(petList[0].id);
    });
  }, []);

  function selectImage(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError("");
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    selectImage(event.target.files?.[0]);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    selectImage(event.dataTransfer.files[0]);
  }

  function removeImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage(null);
    setPreviewUrl("");
    setResult(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleAnalyze() {
    if (!image || !selectedPetId) return;
    setIsAnalyzing(true);
    setResult(null);
    setError("");
    try {
      const analysis = await analyzeSkinImage(selectedPetId, image);
      setResult(analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze skin image.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  const selectedPet = pets.find((pet) => pet.id === selectedPetId);

  return (
    <PetPageLayout>
      <section className="pet-page-heading analysis-heading">
        <div>
          <p className="dashboard-eyebrow">COMPUTER VISION & AI SKIN CARE</p>
          <h1>AI Skin Analysis</h1>
          <p>
            Upload a skin photo to detect possible dermatological conditions via Vision AI and
            save results to your pet's medical history.
          </p>
        </div>
        <div className="analysis-step-indicator">
          <span className="active">1</span>
          <i />
          <span className={result ? "active" : ""}>2</span>
          <i />
          <span className={result ? "active" : ""}>3</span>
        </div>
      </section>

      <section className="analysis-layout">
        <div className="analysis-workspace">
          <div className="analysis-section-title">
            <div>
              <p className="section-kicker">STEP 1</p>
              <h2>Choose a pet</h2>
            </div>
            <span className="analysis-required">Required</span>
          </div>
          <label className="analysis-select-label">
            Pet to analyze
            <select
              value={selectedPetId}
              onChange={(event) => setSelectedPetId(event.target.value)}
            >
              {pets.map((pet) => (
                <option key={pet.id} value={pet.id}>
                  {pet.name} · {pet.species}
                </option>
              ))}
            </select>
          </label>

          <div className="analysis-section-title upload-title">
            <div>
              <p className="section-kicker">STEP 2</p>
              <h2>Upload a skin image</h2>
            </div>
            <span className="analysis-hint">JPG, PNG, WEBP up to 10 MB</span>
          </div>
          {!previewUrl ? (
            <div
              className={`analysis-dropzone ${isDragging ? "dragging" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter") fileInputRef.current?.click();
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
              />
              <span className="upload-icon">↑</span>
              <strong>Drop your image here</strong>
              <p>or click to browse from your device</p>
              <button
                type="button"
                className="outline-button"
                onClick={(event) => {
                  event.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Choose Image
              </button>
            </div>
          ) : (
            <div className="analysis-preview">
              <img src={previewUrl} alt={`Skin area for ${selectedPet?.name ?? "pet"}`} />
              <div className="preview-overlay">
                <span>Image ready for analysis</span>
                <button type="button" className="change-image" onClick={removeImage}>
                  × Remove / change
                </button>
              </div>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          {image && !result && (
            <button
              type="button"
              className="green-button analyze-button"
              disabled={isAnalyzing || !selectedPetId}
              onClick={() => void handleAnalyze()}
            >
              {isAnalyzing ? (
                <>
                  <span className="loading-spinner" /> Analyzing image...
                </>
              ) : (
                <>✦ Analyze Skin</>
              )}
            </button>
          )}
          {!image && (
            <div className="analysis-empty-tip">
              <span>ⓘ</span>
              <p>
                For the clearest result, use a well-lit photo that focuses on the affected skin
                area.
              </p>
            </div>
          )}
        </div>

        <aside className="analysis-side-panel">
          <div className="analysis-side-icon">✦</div>
          <h2>How it works</h2>
          <p>
            Images are processed by our Vision AI pipeline (Gemini/OpenAI Vision when configured,
            with local computer-vision fallback) and saved to your pet's record.
          </p>
          <div className="analysis-side-list">
            <span>
              <b>1</b>
              <strong>Choose your pet</strong>
            </span>
            <span>
              <b>2</b>
              <strong>Upload a clear photo</strong>
            </span>
            <span>
              <b>3</b>
              <strong>Review & export PDF report</strong>
            </span>
          </div>
          <div className="analysis-side-warning">
            AI-assisted information is not a veterinary diagnosis.
          </div>
        </aside>
      </section>

      {result && (
        <section className="analysis-result-panel">
          <div className="result-header">
            <div>
              <p className="section-kicker">
                STEP 3 · ANALYSIS COMPLETE {result.provider ? `· ${result.provider}` : ""}
              </p>
              <h2>Here is what we found for {selectedPet?.name}</h2>
            </div>
            <span className="result-complete">✓ Saved</span>
          </div>
          <div className="result-main-grid">
            <div className="result-condition">
              <div className="result-icon">✦</div>
              <div>
                <span className="result-label">PREDICTED CONDITION</span>
                <h3>{result.condition}</h3>
                <p>{result.explanation}</p>
              </div>
            </div>
            <div className="confidence-card">
              <div>
                <span className="result-label">CONFIDENCE</span>
                <strong>{result.confidence}%</strong>
              </div>
              <div className="confidence-track">
                <span style={{ width: `${result.confidence}%` }} />
              </div>
              <small>Based on uploaded image</small>
            </div>
            <div className="urgency-card">
              <span className="result-label">URGENCY LEVEL</span>
              <strong className={`urgency-${result.urgency.toLowerCase()}`}>
                {result.urgency}
              </strong>
              <p>Consider arranging a vet consultation if symptoms persist.</p>
            </div>
          </div>
          <div className="result-details-grid">
            <div className="result-detail-block">
              <h3>Top possible conditions</h3>
              {result.topConditions.map((condition) => (
                <div className="condition-row" key={condition.name}>
                  <span>{condition.name}</span>
                  <strong>{condition.confidence}%</strong>
                  <div>
                    <i style={{ width: `${condition.confidence}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="result-detail-block recommendation-block">
              <h3>Basic care recommendation</h3>
              <p>{result.recommendation}</p>
              <div className="result-disclaimer">
                ⓘ This result is for assistance only and does not replace professional veterinary
                diagnosis.
              </div>
            </div>
          </div>
          <div className="result-actions">
            <button
              type="button"
              className="quiet-button"
              onClick={() => {
                removeImage();
                setResult(null);
              }}
            >
              Analyze Another Image
            </button>
            {selectedPet && (
              <button
                type="button"
                className="outline-button"
                onClick={() => void downloadPetReportPdf(selectedPet.id, selectedPet.name)}
              >
                ⬇ Download PDF Report
              </button>
            )}
            <Link to="/predictions" className="outline-button result-link">
              View Prediction History
            </Link>
            <Link to="/vets" className="green-button">
              Consult a Vet <span>→</span>
            </Link>
          </div>
        </section>
      )}
    </PetPageLayout>
  );
}

export default AIAnalysis;

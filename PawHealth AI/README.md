# PawHealth AI — Smart Veterinary Healthcare & Management System

End-to-end full-stack veterinary platform built on the React + TypeScript (`frontend/`) UI and powered by a Python Flask + SQLAlchemy REST API, JWT role-based access control, scikit-learn symptom disease prediction, Vision AI / CV skin disease detection, an AI veterinary chatbot, and ReportLab PDF report generation.

## Architecture Overview

- **Frontend (`frontend/`)**: React 19, TypeScript, React Router v7, Vite (proxied `/api` -> `http://127.0.0.1:5000` in dev; served from `frontend/dist` by Flask in production).
- **Backend (`backend/`)**:
  - `app/models.py`: SQLAlchemy ORM models (`User`, `DoctorProfile`, `Pet`, `Appointment`, `MedicalRecord`, `Vaccination`, `SkinPrediction`, `SymptomAssessment`, `Notification`, `ChatMessage`, `ActivityLog`).
  - `app/auth.py`: PBKDF2-SHA256 password hashing, JWT session tokens, `@auth_required` & `@role_required` RBAC decorators, and audit activity logging.
  - `app/ml/symptom_predictor.py`: Trained `scikit-learn` `RandomForestClassifier` for symptom-based veterinary disease prediction & triage urgency.
  - `app/ml/skin_analyzer.py`: Multimodal Vision AI (`GEMINI_API_KEY` / `OPENAI_API_KEY`) with deterministic Pillow + NumPy CV fallback when keys are omitted.
  - `app/ml/vet_chatbot.py`: Veterinary AI chatbot (`GEMINI_API_KEY` / `OPENAI_API_KEY`) with emergency detection & local triage fallback.
  - `app/services/pdf_reports.py`: ReportLab PDF generator combining pet profile, appointments, medical history, vaccinations, skin predictions, and symptom assessments.

## Demo Accounts (Seeded Automatically)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Pet Owner** | `alex@pawhealth.ai` | `Owner@12345` |
| **Doctor** | `maya.patel@pawhealth.ai` | `Doctor@12345` |
| **Admin** | `admin@pawhealth.ai` | `Admin@12345` |

## Local Development Setup

### 1. Configure Environment
Copy `.env.example` to `.env` and optionally add `GEMINI_API_KEY` or `OPENAI_API_KEY`.

### 2. Backend (Flask + ML + SQLite)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe train_models.py
.\.venv\Scripts\python.exe run.py
```

### 3. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Testing

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v tests/
```

```powershell
cd frontend
npm run build
```

## Production Deployment (Docker)
```powershell
docker compose up --build
```
Access the unified production app at `http://localhost:5000`.

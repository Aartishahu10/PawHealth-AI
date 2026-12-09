from io import BytesIO
from flask import Blueprint, g, jsonify, send_file
from ..auth import auth_required, log_activity
from ..extensions import db
from ..models import Appointment, MedicalRecord, Pet, SkinPrediction, SymptomAssessment, User, Vaccination
from ..services.pdf_reports import build_pet_health_report_pdf

reports_bp = Blueprint("reports", __name__, url_prefix="/api/reports")


@reports_bp.get("/pet/<pet_id>/pdf")
@auth_required
def download_pet_pdf(pet_id: str):
    user: User = g.current_user
    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if user.role not in ("admin", "doctor") and pet.owner_id != user.id:
        return jsonify({"error": "Forbidden"}), 403

    appointments = [a.to_dict() for a in Appointment.query.filter_by(pet_id=pet.id).order_by(Appointment.date.desc()).all()]
    records = [r.to_dict() for r in MedicalRecord.query.filter_by(pet_id=pet.id).order_by(MedicalRecord.date.desc()).all()]
    vaccinations = [v.to_dict() for v in Vaccination.query.filter_by(pet_id=pet.id).order_by(Vaccination.next_due_date.asc()).all()]
    skin_preds = [s.to_dict() for s in SkinPrediction.query.filter_by(pet_id=pet.id).order_by(SkinPrediction.created_at.desc()).all()]
    symptom_preds = [s.to_dict() for s in SymptomAssessment.query.filter_by(pet_id=pet.id).order_by(SymptomAssessment.created_at.desc()).all()]

    owner_name = pet.owner.name if pet.owner else user.name
    pdf_bytes = build_pet_health_report_pdf(
        pet=pet.to_dict(),
        owner_name=owner_name,
        appointments=appointments,
        medical_records=records,
        vaccinations=vaccinations,
        skin_predictions=skin_preds,
        symptom_assessments=symptom_preds,
    )

    log_activity("REPORT_GENERATED", "pet", pet.id, f"Generated PDF report for {pet.name}")
    db.session.commit()

    safe_pet = "".join(ch if ch.isalnum() else "_" for ch in pet.name).strip("_") or "pet"
    return send_file(
        BytesIO(pdf_bytes),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"PawHealth_{safe_pet}_Report.pdf",
    )

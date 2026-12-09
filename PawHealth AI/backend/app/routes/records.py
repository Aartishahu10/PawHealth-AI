from datetime import date as dt_date
from pathlib import Path
from flask import Blueprint, current_app, g, jsonify, request
from werkzeug.utils import secure_filename
from ..auth import auth_required, log_activity
from ..extensions import db
from ..models import MedicalRecord, Pet, User, Vaccination, new_id

records_bp = Blueprint("records", __name__, url_prefix="/api")


def _can_access_pet(user: User, pet: Pet) -> bool:
    return user.role in ("admin", "doctor") or pet.owner_id == user.id


def _compute_vax_status(next_due_date: str, selected_status: str) -> str:
    if selected_status == "Completed":
        return "Completed"
    today_iso = dt_date.today().isoformat()
    return "Overdue" if next_due_date < today_iso else "Upcoming"


# ---------------- MEDICAL RECORDS ----------------

@records_bp.get("/medical-records")
@auth_required
def list_medical_records():
    user: User = g.current_user
    if user.role in ("admin", "doctor"):
        items = MedicalRecord.query.order_by(MedicalRecord.date.desc(), MedicalRecord.created_at.desc()).all()
    else:
        items = (
            MedicalRecord.query.join(Pet)
            .filter(Pet.owner_id == user.id)
            .order_by(MedicalRecord.date.desc(), MedicalRecord.created_at.desc())
            .all()
        )
    return jsonify({"records": [r.to_dict() for r in items]})


@records_bp.get("/medical-records/<record_id>")
@auth_required
def get_medical_record(record_id: str):
    rec = db.session.get(MedicalRecord, record_id)
    if not rec:
        return jsonify({"error": "Medical record not found"}), 404
    if not _can_access_pet(g.current_user, rec.pet):
        return jsonify({"error": "Forbidden"}), 403
    return jsonify({"record": rec.to_dict()})


@records_bp.post("/medical-records")
@auth_required
def create_medical_record():
    if request.content_type and "multipart/form-data" in request.content_type:
        data = request.form
        uploaded = request.files.get("document")
    else:
        data = request.get_json(silent=True) or {}
        uploaded = None

    pet_id = str(data.get("petId", "")).strip()
    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if not _can_access_pet(g.current_user, pet):
        return jsonify({"error": "Forbidden"}), 403

    diagnosis = str(data.get("diagnosis", "")).strip()
    if not diagnosis:
        return jsonify({"error": "Diagnosis is required."}), 400

    doc_name = str(data.get("documentName", "")).strip()
    doc_url = ""
    if uploaded and uploaded.filename:
        safe_name = f"{new_id('doc')}_{secure_filename(uploaded.filename)}"
        folder = Path(current_app.config["DOCUMENT_UPLOAD_FOLDER"])
        folder.mkdir(parents=True, exist_ok=True)
        uploaded.save(folder / safe_name)
        doc_name = uploaded.filename
        doc_url = f"/api/uploads/documents/{safe_name}"

    rec = MedicalRecord(
        pet_id=pet.id,
        created_by_id=g.current_user.id,
        date=str(data.get("date") or dt_date.today().isoformat()).strip(),
        type=str(data.get("type", "Examination")).strip() or "Examination",
        diagnosis=diagnosis,
        clinic=str(data.get("clinic", "")).strip() or "PawHealth Clinic",
        prescription=str(data.get("prescription", "None")).strip() or "None",
        treatment_details=str(data.get("treatmentDetails", "")).strip(),
        vet_notes=str(data.get("vetNotes", "")).strip(),
        document_name=doc_name,
        document_url=doc_url,
    )
    db.session.add(rec)
    db.session.flush()
    log_activity("MEDICAL_RECORD_CREATED", "medical_record", rec.id, f"{pet.name}: {diagnosis}")
    db.session.commit()
    return jsonify({"record": rec.to_dict()}), 201


@records_bp.put("/medical-records/<record_id>")
@auth_required
def update_medical_record(record_id: str):
    rec = db.session.get(MedicalRecord, record_id)
    if not rec:
        return jsonify({"error": "Medical record not found"}), 404
    if not _can_access_pet(g.current_user, rec.pet):
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    for attr, key in [
        ("date", "date"),
        ("type", "type"),
        ("diagnosis", "diagnosis"),
        ("clinic", "clinic"),
        ("prescription", "prescription"),
        ("treatment_details", "treatmentDetails"),
        ("vet_notes", "vetNotes"),
        ("document_name", "documentName"),
    ]:
        if key in data and data[key] is not None:
            setattr(rec, attr, str(data[key]).strip())

    log_activity("MEDICAL_RECORD_UPDATED", "medical_record", rec.id, rec.diagnosis)
    db.session.commit()
    return jsonify({"record": rec.to_dict()})


@records_bp.delete("/medical-records/<record_id>")
@auth_required
def delete_medical_record(record_id: str):
    rec = db.session.get(MedicalRecord, record_id)
    if not rec:
        return jsonify({"error": "Medical record not found"}), 404
    if not _can_access_pet(g.current_user, rec.pet):
        return jsonify({"error": "Forbidden"}), 403

    db.session.delete(rec)
    log_activity("MEDICAL_RECORD_DELETED", "medical_record", record_id, "Deleted medical record")
    db.session.commit()
    return jsonify({"message": "Medical record deleted"})


# ---------------- VACCINATIONS ----------------

@records_bp.get("/vaccinations")
@auth_required
def list_vaccinations():
    user: User = g.current_user
    if user.role in ("admin", "doctor"):
        items = Vaccination.query.order_by(Vaccination.next_due_date.asc()).all()
    else:
        items = (
            Vaccination.query.join(Pet)
            .filter(Pet.owner_id == user.id)
            .order_by(Vaccination.next_due_date.asc())
            .all()
        )
    return jsonify({"vaccinations": [v.to_dict() for v in items]})


@records_bp.get("/vaccinations/<vax_id>")
@auth_required
def get_vaccination(vax_id: str):
    vax = db.session.get(Vaccination, vax_id)
    if not vax:
        return jsonify({"error": "Vaccination record not found"}), 404
    if not _can_access_pet(g.current_user, vax.pet):
        return jsonify({"error": "Forbidden"}), 403
    return jsonify({"vaccination": vax.to_dict()})


@records_bp.post("/vaccinations")
@auth_required
def create_vaccination():
    data = request.get_json(silent=True) or {}
    pet_id = str(data.get("petId", "")).strip()
    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if not _can_access_pet(g.current_user, pet):
        return jsonify({"error": "Forbidden"}), 403

    vaccine_name = str(data.get("vaccineName", "")).strip()
    vax_date = str(data.get("vaccinationDate", "")).strip()
    next_due = str(data.get("nextDueDate", "")).strip()
    if not vaccine_name or not vax_date or not next_due:
        return jsonify({"error": "Vaccine name, vaccination date, and next due date are required."}), 400

    status = _compute_vax_status(next_due, str(data.get("status", "Upcoming")))
    vax = Vaccination(
        pet_id=pet.id,
        vaccine_name=vaccine_name,
        vaccination_date=vax_date,
        next_due_date=next_due,
        status=status,
        clinic=str(data.get("clinic", "")).strip(),
        notes=str(data.get("notes", "")).strip(),
        reminder=str(data.get("reminder", "")).strip() or f"Reminder set for {next_due}",
    )
    db.session.add(vax)
    db.session.flush()
    log_activity("VACCINATION_CREATED", "vaccination", vax.id, f"{pet.name}: {vaccine_name}")
    db.session.commit()
    return jsonify({"vaccination": vax.to_dict()}), 201


@records_bp.put("/vaccinations/<vax_id>")
@auth_required
def update_vaccination(vax_id: str):
    vax = db.session.get(Vaccination, vax_id)
    if not vax:
        return jsonify({"error": "Vaccination record not found"}), 404
    if not _can_access_pet(g.current_user, vax.pet):
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    if "vaccineName" in data:
        vax.vaccine_name = str(data["vaccineName"]).strip()
    if "vaccinationDate" in data:
        vax.vaccination_date = str(data["vaccinationDate"]).strip()
    if "nextDueDate" in data:
        vax.next_due_date = str(data["nextDueDate"]).strip()
    if "clinic" in data:
        vax.clinic = str(data["clinic"]).strip()
    if "notes" in data:
        vax.notes = str(data["notes"]).strip()
    if "reminder" in data:
        vax.reminder = str(data["reminder"]).strip()
    if "status" in data or "nextDueDate" in data:
        vax.status = _compute_vax_status(vax.next_due_date, str(data.get("status", vax.status)))

    log_activity("VACCINATION_UPDATED", "vaccination", vax.id, vax.vaccine_name)
    db.session.commit()
    return jsonify({"vaccination": vax.to_dict()})


@records_bp.delete("/vaccinations/<vax_id>")
@auth_required
def delete_vaccination(vax_id: str):
    vax = db.session.get(Vaccination, vax_id)
    if not vax:
        return jsonify({"error": "Vaccination record not found"}), 404
    if not _can_access_pet(g.current_user, vax.pet):
        return jsonify({"error": "Forbidden"}), 403

    db.session.delete(vax)
    log_activity("VACCINATION_DELETED", "vaccination", vax_id, "Deleted vaccination record")
    db.session.commit()
    return jsonify({"message": "Vaccination record deleted"})

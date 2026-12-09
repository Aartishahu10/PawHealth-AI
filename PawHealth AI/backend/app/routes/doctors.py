import json
from flask import Blueprint, g, jsonify, request
from ..auth import auth_required, log_activity
from ..extensions import db
from ..models import DoctorProfile

doctors_bp = Blueprint("doctors", __name__, url_prefix="/api/doctors")


@doctors_bp.get("")
def list_doctors():
    include_unapproved = request.args.get("includeUnapproved") == "true"
    query = DoctorProfile.query
    if not include_unapproved:
        query = query.filter_by(is_approved=True)
    doctors = query.order_by(DoctorProfile.rating.desc()).all()
    return jsonify({"doctors": [d.to_dict() for d in doctors]})


@doctors_bp.get("/<doctor_id>")
def get_doctor(doctor_id: str):
    doc = db.session.get(DoctorProfile, doctor_id)
    if not doc:
        return jsonify({"error": "Doctor or clinic not found"}), 404
    return jsonify({"doctor": doc.to_dict()})


@doctors_bp.put("/<doctor_id>")
@auth_required
def update_doctor(doctor_id: str):
    doc = db.session.get(DoctorProfile, doctor_id)
    if not doc:
        return jsonify({"error": "Doctor not found"}), 404
    user = g.current_user
    if user.role != "admin" and doc.user_id != user.id:
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    for attr, key in [
        ("clinic_name", "clinicName"),
        ("vet_name", "vetName"),
        ("specialization", "specialization"),
        ("license_number", "licenseNumber"),
        ("address", "address"),
        ("phone", "phone"),
        ("about", "about"),
        ("next_available", "nextAvailable"),
        ("image", "image"),
    ]:
        if key in data and data[key] is not None:
            setattr(doc, attr, str(data[key]).strip())

    if "isOpen" in data:
        doc.is_open = bool(data["isOpen"])
    if "services" in data and isinstance(data["services"], list):
        doc.services_json = json.dumps([str(s).strip() for s in data["services"] if str(s).strip()])
    if "openingHours" in data and isinstance(data["openingHours"], list):
        doc.opening_hours_json = json.dumps([str(h).strip() for h in data["openingHours"] if str(h).strip()])
    if "availabilitySlots" in data and isinstance(data["availabilitySlots"], list):
        doc.availability_slots_json = json.dumps([str(t).strip() for t in data["availabilitySlots"] if str(t).strip()])
    if user.role == "admin" and "isApproved" in data:
        doc.is_approved = bool(data["isApproved"])

    log_activity("DOCTOR_UPDATED", "doctor", doc.id, f"Updated profile for {doc.vet_name}")
    db.session.commit()
    return jsonify({"doctor": doc.to_dict()})

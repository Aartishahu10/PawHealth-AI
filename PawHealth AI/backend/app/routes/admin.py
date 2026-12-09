import json
from flask import Blueprint, jsonify, request
from ..auth import log_activity, role_required
from ..extensions import db
from ..models import (
    ActivityLog,
    Appointment,
    DoctorProfile,
    MedicalRecord,
    Pet,
    SkinPrediction,
    SymptomAssessment,
    User,
    Vaccination,
)

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/overview")
@role_required("admin")
def overview():
    stats = {
        "totalUsers": User.query.count(),
        "petOwners": User.query.filter_by(role="pet_owner").count(),
        "doctors": DoctorProfile.query.count(),
        "pets": Pet.query.count(),
        "appointments": Appointment.query.count(),
        "upcomingAppointments": Appointment.query.filter(Appointment.status.in_(["Upcoming", "Confirmed"])).count(),
        "medicalRecords": MedicalRecord.query.count(),
        "vaccinations": Vaccination.query.count(),
        "skinPredictions": SkinPrediction.query.count(),
        "symptomAssessments": SymptomAssessment.query.count(),
    }
    logs = [l.to_dict() for l in ActivityLog.query.order_by(ActivityLog.created_at.desc()).limit(25).all()]
    return jsonify({"stats": stats, "recentLogs": logs})


@admin_bp.get("/users")
@role_required("admin")
def list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]})


@admin_bp.patch("/users/<user_id>")
@role_required("admin")
def update_user(user_id: str):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404
    data = request.get_json(silent=True) or {}
    if "isActive" in data:
        user.is_active = bool(data["isActive"])
    if "role" in data and data["role"] in ("pet_owner", "doctor", "admin"):
        user.role = data["role"]
    if "name" in data and str(data["name"]).strip():
        user.name = str(data["name"]).strip()
    log_activity("ADMIN_USER_UPDATED", "user", user.id, f"Updated user {user.email}")
    db.session.commit()
    return jsonify({"user": user.to_dict()})


@admin_bp.post("/doctors")
@role_required("admin")
def create_doctor():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", "")) or "Doctor@12345"
    clinic_name = str(data.get("clinicName", "")).strip()

    if not name or not email or not clinic_name:
        return jsonify({"error": "Doctor name, email, and clinic name are required."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered."}), 409

    user = User(name=name, email=email, phone=str(data.get("phone", "")).strip(), role="doctor", avatar="🩺")
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    doc = DoctorProfile(
        user_id=user.id,
        clinic_name=clinic_name,
        vet_name=name,
        specialization=str(data.get("specialization", "General Veterinary Medicine")).strip(),
        license_number=str(data.get("licenseNumber", "")).strip(),
        address=str(data.get("address", "")).strip(),
        phone=str(data.get("phone", "")).strip(),
        services_json=json.dumps(data.get("services") or ["Wellness exams", "Vaccinations"]),
        availability_slots_json=json.dumps(data.get("availabilitySlots") or ["9:00 AM", "10:30 AM", "2:00 PM", "4:30 PM"]),
        is_open=bool(data.get("isOpen", True)),
        is_approved=bool(data.get("isApproved", True)),
        next_available=str(data.get("nextAvailable", "Tomorrow at 10:30 AM")).strip(),
    )
    db.session.add(doc)
    db.session.flush()
    log_activity("ADMIN_DOCTOR_CREATED", "doctor", doc.id, f"Created doctor {name} ({clinic_name})")
    db.session.commit()
    return jsonify({"doctor": doc.to_dict()}), 201


@admin_bp.patch("/doctors/<doctor_id>")
@role_required("admin")
def admin_update_doctor(doctor_id: str):
    doc = db.session.get(DoctorProfile, doctor_id)
    if not doc:
        return jsonify({"error": "Doctor not found"}), 404
    data = request.get_json(silent=True) or {}
    for attr, key in [
        ("clinic_name", "clinicName"),
        ("vet_name", "vetName"),
        ("specialization", "specialization"),
        ("license_number", "licenseNumber"),
        ("address", "address"),
        ("phone", "phone"),
        ("next_available", "nextAvailable"),
    ]:
        if key in data and data[key] is not None:
            setattr(doc, attr, str(data[key]).strip())
    if "isApproved" in data:
        doc.is_approved = bool(data["isApproved"])
    if "isOpen" in data:
        doc.is_open = bool(data["isOpen"])
    if "services" in data and isinstance(data["services"], list):
        doc.services_json = json.dumps(data["services"])
    if "availabilitySlots" in data and isinstance(data["availabilitySlots"], list):
        doc.availability_slots_json = json.dumps(data["availabilitySlots"])

    log_activity("ADMIN_DOCTOR_UPDATED", "doctor", doc.id, f"Admin updated {doc.vet_name}")
    db.session.commit()
    return jsonify({"doctor": doc.to_dict()})


@admin_bp.delete("/doctors/<doctor_id>")
@role_required("admin")
def admin_delete_doctor(doctor_id: str):
    doc = db.session.get(DoctorProfile, doctor_id)
    if not doc:
        return jsonify({"error": "Doctor not found"}), 404
    user = doc.user
    name = doc.vet_name
    db.session.delete(doc)
    if user:
        db.session.delete(user)
    log_activity("ADMIN_DOCTOR_DELETED", "doctor", doctor_id, f"Removed doctor {name}")
    db.session.commit()
    return jsonify({"message": "Doctor removed"})


@admin_bp.get("/logs")
@role_required("admin")
def list_logs():
    logs = ActivityLog.query.order_by(ActivityLog.created_at.desc()).limit(100).all()
    return jsonify({"logs": [l.to_dict() for l in logs]})

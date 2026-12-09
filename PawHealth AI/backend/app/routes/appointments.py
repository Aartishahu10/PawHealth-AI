from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request
from ..auth import auth_required, log_activity
from ..extensions import db
from ..models import Appointment, DoctorProfile, Notification, Pet, User

appointments_bp = Blueprint("appointments", __name__, url_prefix="/api/appointments")


def _now_label() -> str:
    return datetime.now(timezone.utc).strftime("%b %d · %I:%M %p")


@appointments_bp.get("")
@auth_required
def list_appointments():
    user: User = g.current_user
    if user.role == "admin":
        items = Appointment.query.order_by(Appointment.date.asc(), Appointment.created_at.desc()).all()
    elif user.role == "doctor" and user.doctor_profile:
        items = (
            Appointment.query.filter_by(doctor_id=user.doctor_profile.id)
            .order_by(Appointment.date.asc(), Appointment.created_at.desc())
            .all()
        )
    else:
        items = (
            Appointment.query.filter_by(owner_id=user.id)
            .order_by(Appointment.date.asc(), Appointment.created_at.desc())
            .all()
        )
    return jsonify({"appointments": [a.to_dict() for a in items]})


@appointments_bp.post("")
@auth_required
def create_appointment():
    user: User = g.current_user
    data = request.get_json(silent=True) or {}
    pet_id = str(data.get("petId", "")).strip()
    doctor_id = str(data.get("vetId") or data.get("doctorId") or "").strip()
    date = str(data.get("date", "")).strip()
    time = str(data.get("time", "")).strip()

    if not pet_id or not doctor_id or not date or not time:
        return jsonify({"error": "Pet, veterinarian, date, and time are required."}), 400

    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if user.role == "pet_owner" and pet.owner_id != user.id:
        return jsonify({"error": "Forbidden"}), 403

    doctor = db.session.get(DoctorProfile, doctor_id)
    if not doctor:
        return jsonify({"error": "Doctor not found"}), 404

    apt = Appointment(
        pet_id=pet.id,
        owner_id=pet.owner_id,
        doctor_id=doctor.id,
        date=date,
        time=time,
        type=str(data.get("type", "Wellness exam")).strip() or "Wellness exam",
        reason=str(data.get("reason", "")).strip() or "Consultation",
        notes=str(data.get("notes", "")).strip(),
        status="Upcoming",
    )
    db.session.add(apt)
    db.session.flush()

    # Create confirmation notification for Pet Owner and Doctor
    db.session.add(
        Notification(
            user_id=pet.owner_id,
            category="Appointment Reminder",
            title="Appointment Booked",
            message=f"{pet.name} has an appointment with {doctor.vet_name} on {date} at {time}.",
            timestamp=_now_label(),
            pet_name=pet.name,
            read=False,
        )
    )
    db.session.add(
        Notification(
            user_id=doctor.user_id,
            category="Appointment Reminder",
            title="New Appointment Scheduled",
            message=f"New {apt.type} booked for {pet.name} on {date} at {time}.",
            timestamp=_now_label(),
            pet_name=pet.name,
            read=False,
        )
    )
    log_activity("APPOINTMENT_BOOKED", "appointment", apt.id, f"{pet.name} with {doctor.vet_name} on {date}")
    db.session.commit()
    return jsonify({"appointment": apt.to_dict()}), 201


@appointments_bp.patch("/<apt_id>")
@auth_required
def update_appointment(apt_id: str):
    apt = db.session.get(Appointment, apt_id)
    if not apt:
        return jsonify({"error": "Appointment not found"}), 404

    user: User = g.current_user
    is_owner = apt.owner_id == user.id
    is_assigned_doc = user.role == "doctor" and user.doctor_profile and apt.doctor_id == user.doctor_profile.id
    if user.role != "admin" and not is_owner and not is_assigned_doc:
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    if "date" in data and data["date"]:
        apt.date = str(data["date"]).strip()
    if "time" in data and data["time"]:
        apt.time = str(data["time"]).strip()
    if "notes" in data and data["notes"] is not None:
        apt.notes = str(data["notes"]).strip()
    if "doctorNotes" in data and (is_assigned_doc or user.role == "admin"):
        apt.doctor_notes = str(data["doctorNotes"]).strip()

    if "status" in data and data["status"]:
        new_status = str(data["status"]).strip()
        allowed = {"Upcoming", "Confirmed", "Completed", "Past", "Cancelled"}
        if new_status not in allowed:
            return jsonify({"error": "Invalid appointment status"}), 400
        if is_owner and not (is_assigned_doc or user.role == "admin") and new_status not in ("Upcoming", "Cancelled"):
            return jsonify({"error": "Pet owners can only reschedule or cancel appointments."}), 403
        apt.status = new_status
        db.session.add(
            Notification(
                user_id=apt.owner_id,
                category="Appointment Reminder",
                title=f"Appointment {new_status}",
                message=f"Appointment for {apt.pet.name if apt.pet else 'your pet'} on {apt.date} is now {new_status}.",
                timestamp=_now_label(),
                pet_name=apt.pet.name if apt.pet else "",
                read=False,
            )
        )

    log_activity("APPOINTMENT_UPDATED", "appointment", apt.id, f"Status: {apt.status}, Date: {apt.date}")
    db.session.commit()
    return jsonify({"appointment": apt.to_dict()})

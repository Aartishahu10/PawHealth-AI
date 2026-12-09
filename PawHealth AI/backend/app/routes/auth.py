import json
from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request
from ..auth import auth_required, create_access_token, log_activity
from ..extensions import db
from ..models import DoctorProfile, Notification, User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _now_label() -> str:
    return datetime.now(timezone.utc).strftime("%b %d · %I:%M %p")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    phone = str(data.get("phone", "")).strip()
    role = str(data.get("role", "pet_owner")).strip().lower()

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if role == "admin":
        return jsonify({"error": "Admin accounts cannot be created via public registration."}), 403
    if role not in ("pet_owner", "doctor"):
        return jsonify({"error": "Role must be 'pet_owner' or 'doctor'."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    avatar = "🩺" if role == "doctor" else ("".join(p[0].upper() for p in name.split()[:2]) or "🐾")
    user = User(name=name, email=email, phone=phone, role=role, avatar=avatar)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    if role == "doctor":
        clinic_name = str(data.get("clinicName", "")).strip() or f"{name} Veterinary Clinic"
        specialization = str(data.get("specialization", "")).strip() or "General Veterinary Medicine"
        license_number = str(data.get("licenseNumber", "")).strip() or "PENDING-VERIFY"
        address = str(data.get("address", "")).strip() or "Portland, OR"
        services = data.get("services") or ["Wellness exams", "Vaccinations", "Consultations"]
        availability = data.get("availabilitySlots") or ["9:00 AM", "10:30 AM", "1:00 PM", "2:00 PM", "4:30 PM"]
        doctor_profile = DoctorProfile(
            user_id=user.id,
            clinic_name=clinic_name,
            vet_name=name,
            specialization=specialization,
            license_number=license_number,
            address=address,
            phone=phone,
            services_json=json.dumps(services if isinstance(services, list) else ["Wellness exams"]),
            availability_slots_json=json.dumps(availability if isinstance(availability, list) else ["9:00 AM", "2:00 PM"]),
            is_approved=True,
            is_open=True,
        )
        db.session.add(doctor_profile)

    db.session.add(
        Notification(
            user_id=user.id,
            category="General",
            title="Welcome to PawHealth AI",
            message=(
                "Your veterinary doctor workspace is ready."
                if role == "doctor"
                else "Your pet-care workspace is ready. Add your pets to start tracking care."
            ),
            timestamp=_now_label(),
            read=False,
        )
    )
    log_activity("USER_REGISTERED", "user", user.id, f"Registered {role}: {email}", actor=user)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401
    if not user.is_active:
        return jsonify({"error": "Account is deactivated. Contact an administrator."}), 403

    log_activity("USER_LOGIN", "user", user.id, f"Logged in as {user.role}", actor=user)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({"token": token, "user": user.to_dict()})


@auth_bp.get("/me")
@auth_required
def me():
    return jsonify({"user": g.current_user.to_dict()})


@auth_bp.put("/profile")
@auth_required
def update_profile():
    user: User = g.current_user
    data = request.get_json(silent=True) or {}
    if "name" in data and str(data["name"]).strip():
        user.name = str(data["name"]).strip()
    if "phone" in data:
        user.phone = str(data["phone"]).strip()
    if "avatar" in data and str(data["avatar"]).strip():
        user.avatar = str(data["avatar"]).strip()
    if "email" in data and str(data["email"]).strip():
        new_email = str(data["email"]).strip().lower()
        existing = User.query.filter(User.email == new_email, User.id != user.id).first()
        if existing:
            return jsonify({"error": "Email is already in use."}), 409
        user.email = new_email
    if "notificationPreferences" in data and isinstance(data["notificationPreferences"], dict):
        user.notification_prefs_json = json.dumps(data["notificationPreferences"])

    if user.role == "doctor" and user.doctor_profile:
        doc = user.doctor_profile
        doc.vet_name = user.name
        if "clinicName" in data and str(data["clinicName"]).strip():
            doc.clinic_name = str(data["clinicName"]).strip()
        if "specialization" in data:
            doc.specialization = str(data["specialization"]).strip()
        if "address" in data:
            doc.address = str(data["address"]).strip()

    log_activity("PROFILE_UPDATED", "user", user.id, "Updated profile settings")
    db.session.commit()
    return jsonify({"user": user.to_dict()})


@auth_bp.post("/change-password")
@auth_required
def change_password():
    user: User = g.current_user
    data = request.get_json(silent=True) or {}
    current_pw = str(data.get("currentPassword", ""))
    new_pw = str(data.get("newPassword", ""))

    if not user.check_password(current_pw):
        return jsonify({"error": "Current password is incorrect."}), 400
    if len(new_pw) < 6:
        return jsonify({"error": "New password must be at least 6 characters."}), 400

    user.set_password(new_pw)
    log_activity("PASSWORD_CHANGED", "user", user.id, "Changed account password")
    db.session.commit()
    return jsonify({"message": "Password updated successfully."})


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    if not email:
        return jsonify({"error": "Email is required."}), 400
    return jsonify(
        {
            "message": "If an account exists for that email, password reset instructions have been prepared."
        }
    )

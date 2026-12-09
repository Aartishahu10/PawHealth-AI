import json
import uuid
from datetime import datetime, timezone
from werkzeug.security import check_password_hash, generate_password_hash
from .extensions import db


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}"


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("usr"))
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    phone = db.Column(db.String(40), default="")
    role = db.Column(db.String(24), nullable=False, default="pet_owner")  # pet_owner | doctor | admin
    avatar = db.Column(db.String(32), default="🐾")
    notification_prefs_json = db.Column(
        db.Text,
        default=lambda: json.dumps(
            {"vaccinations": True, "appointments": True, "aiAlerts": True, "urgency": True}
        ),
    )
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    pets = db.relationship("Pet", back_populates="owner", cascade="all, delete-orphan")
    doctor_profile = db.relationship(
        "DoctorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    notifications = db.relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan"
    )
    chat_messages = db.relationship(
        "ChatMessage", back_populates="user", cascade="all, delete-orphan"
    )

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password, method="pbkdf2:sha256")

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self) -> dict:
        initials = "".join(part[0].upper() for part in self.name.split()[:2]) or "PH"
        try:
            prefs = json.loads(self.notification_prefs_json or "{}")
        except json.JSONDecodeError:
            prefs = {"vaccinations": True, "appointments": True, "aiAlerts": True, "urgency": True}

        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "role": self.role,
            "avatar": self.avatar or initials,
            "initials": initials,
            "isActive": self.is_active,
            "notificationPreferences": prefs,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
        if self.doctor_profile:
            data["doctorProfile"] = self.doctor_profile.to_dict()
        return data


class DoctorProfile(db.Model):
    __tablename__ = "doctor_profiles"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("doc"))
    user_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    clinic_name = db.Column(db.String(160), nullable=False)
    vet_name = db.Column(db.String(120), nullable=False)
    specialization = db.Column(db.String(160), default="General Veterinary Medicine")
    license_number = db.Column(db.String(80), default="")
    address = db.Column(db.String(240), default="")
    phone = db.Column(db.String(40), default="")
    distance = db.Column(db.Float, default=1.5)
    rating = db.Column(db.Float, default=4.8)
    services_json = db.Column(db.Text, default='["Wellness exams", "Vaccinations"]')
    is_open = db.Column(db.Boolean, default=True, nullable=False)
    is_approved = db.Column(db.Boolean, default=True, nullable=False)
    opening_hours_json = db.Column(
        db.Text,
        default='["Mon - Fri: 9:00 AM - 6:00 PM", "Saturday: 9:00 AM - 2:00 PM", "Sunday: Closed"]',
    )
    availability_slots_json = db.Column(
        db.Text,
        default='["9:00 AM", "10:30 AM", "1:00 PM", "2:00 PM", "4:30 PM"]',
    )
    about = db.Column(db.Text, default="Dedicated veterinary care focused on preventative medicine and diagnostics.")
    next_available = db.Column(db.String(80), default="Tomorrow at 10:30 AM")
    image = db.Column(db.String(16), default="🏥")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    user = db.relationship("User", back_populates="doctor_profile")
    appointments = db.relationship("Appointment", back_populates="doctor")

    def _load_list(self, raw: str | None, fallback: list[str]) -> list[str]:
        try:
            parsed = json.loads(raw or "[]")
            return parsed if isinstance(parsed, list) else fallback
        except json.JSONDecodeError:
            return fallback

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.user_id,
            "name": self.clinic_name,
            "clinicName": self.clinic_name,
            "vetName": self.vet_name,
            "specialization": self.specialization,
            "licenseNumber": self.license_number,
            "address": self.address,
            "distance": self.distance,
            "rating": self.rating,
            "phone": self.phone,
            "services": self._load_list(self.services_json, ["Wellness exams"]),
            "isOpen": self.is_open,
            "isApproved": self.is_approved,
            "openingHours": self._load_list(self.opening_hours_json, []),
            "availabilitySlots": self._load_list(
                self.availability_slots_json,
                ["9:00 AM", "10:30 AM", "1:00 PM", "2:00 PM", "4:30 PM"],
            ),
            "about": self.about,
            "nextAvailable": self.next_available,
            "image": self.image,
            "email": self.user.email if self.user else None,
        }


class Pet(db.Model):
    __tablename__ = "pets"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("pet"))
    owner_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    species = db.Column(db.String(60), nullable=False, default="Dog")
    breed = db.Column(db.String(100), nullable=False, default="Mixed")
    gender = db.Column(db.String(20), nullable=False, default="Female")
    date_of_birth = db.Column(db.String(20), default="")
    age = db.Column(db.Float, default=0)
    weight = db.Column(db.Float, default=0)
    color = db.Column(db.String(80), default="")
    notes = db.Column(db.Text, default="")
    photo = db.Column(db.String(32), default="🐾")
    health_status = db.Column(db.String(32), default="Healthy")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    owner = db.relationship("User", back_populates="pets")
    appointments = db.relationship("Appointment", back_populates="pet", cascade="all, delete-orphan")
    medical_records = db.relationship("MedicalRecord", back_populates="pet", cascade="all, delete-orphan")
    vaccinations = db.relationship("Vaccination", back_populates="pet", cascade="all, delete-orphan")
    skin_predictions = db.relationship("SkinPrediction", back_populates="pet", cascade="all, delete-orphan")
    symptom_assessments = db.relationship("SymptomAssessment", back_populates="pet", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "ownerId": self.owner_id,
            "ownerName": self.owner.name if self.owner else None,
            "name": self.name,
            "species": self.species,
            "breed": self.breed,
            "gender": self.gender,
            "dateOfBirth": self.date_of_birth,
            "age": self.age,
            "weight": self.weight,
            "color": self.color,
            "notes": self.notes,
            "photo": self.photo,
            "healthStatus": self.health_status,
        }


class Appointment(db.Model):
    __tablename__ = "appointments"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("apt"))
    pet_id = db.Column(db.String(64), db.ForeignKey("pets.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = db.Column(db.String(64), db.ForeignKey("doctor_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    date = db.Column(db.String(20), nullable=False)
    time = db.Column(db.String(24), nullable=False)
    type = db.Column(db.String(80), nullable=False, default="Wellness exam")
    reason = db.Column(db.String(240), nullable=False, default="")
    notes = db.Column(db.Text, default="")
    doctor_notes = db.Column(db.Text, default="")
    status = db.Column(db.String(24), nullable=False, default="Upcoming")  # Upcoming | Confirmed | Completed | Past | Cancelled
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    pet = db.relationship("Pet", back_populates="appointments")
    doctor = db.relationship("DoctorProfile", back_populates="appointments")
    owner = db.relationship("User")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "petId": self.pet_id,
            "petName": self.pet.name if self.pet else "Pet",
            "petSpecies": self.pet.species if self.pet else "",
            "ownerId": self.owner_id,
            "ownerName": self.owner.name if self.owner else "",
            "vetId": self.doctor_id,
            "vetName": self.doctor.vet_name if self.doctor else "",
            "clinicName": self.doctor.clinic_name if self.doctor else "",
            "address": self.doctor.address if self.doctor else "",
            "date": self.date,
            "time": self.time,
            "type": self.type,
            "reason": self.reason,
            "notes": self.notes,
            "doctorNotes": self.doctor_notes,
            "status": self.status,
        }


class MedicalRecord(db.Model):
    __tablename__ = "medical_records"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("rec"))
    pet_id = db.Column(db.String(64), db.ForeignKey("pets.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_id = db.Column(db.String(64), db.ForeignKey("users.id"), nullable=True)
    date = db.Column(db.String(20), nullable=False)
    type = db.Column(db.String(40), nullable=False, default="Examination")
    diagnosis = db.Column(db.String(240), nullable=False)
    clinic = db.Column(db.String(160), nullable=False, default="")
    prescription = db.Column(db.String(240), default="None")
    treatment_details = db.Column(db.Text, default="")
    vet_notes = db.Column(db.Text, default="")
    document_name = db.Column(db.String(200), default="")
    document_url = db.Column(db.String(300), default="")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    pet = db.relationship("Pet", back_populates="medical_records")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "petId": self.pet_id,
            "petName": self.pet.name if self.pet else "Pet",
            "date": self.date,
            "type": self.type,
            "diagnosis": self.diagnosis,
            "clinic": self.clinic,
            "prescription": self.prescription,
            "treatmentDetails": self.treatment_details,
            "vetNotes": self.vet_notes,
            "documentName": self.document_name,
            "documentUrl": self.document_url,
        }


class Vaccination(db.Model):
    __tablename__ = "vaccinations"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("vax"))
    pet_id = db.Column(db.String(64), db.ForeignKey("pets.id", ondelete="CASCADE"), nullable=False, index=True)
    vaccine_name = db.Column(db.String(120), nullable=False)
    vaccination_date = db.Column(db.String(20), nullable=False)
    next_due_date = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(24), nullable=False, default="Upcoming")  # Upcoming | Completed | Overdue
    clinic = db.Column(db.String(160), default="")
    notes = db.Column(db.Text, default="")
    reminder = db.Column(db.String(120), default="")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    pet = db.relationship("Pet", back_populates="vaccinations")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "petId": self.pet_id,
            "petName": self.pet.name if self.pet else "Pet",
            "vaccineName": self.vaccine_name,
            "vaccinationDate": self.vaccination_date,
            "nextDueDate": self.next_due_date,
            "status": self.status,
            "clinic": self.clinic,
            "notes": self.notes,
            "reminder": self.reminder,
        }


class SkinPrediction(db.Model):
    __tablename__ = "skin_predictions"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("pred"))
    pet_id = db.Column(db.String(64), db.ForeignKey("pets.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    date = db.Column(db.String(20), nullable=False)
    time = db.Column(db.String(20), nullable=False)
    image_url = db.Column(db.String(300), nullable=False)
    condition = db.Column(db.String(160), nullable=False)
    confidence = db.Column(db.Integer, nullable=False)
    urgency = db.Column(db.String(24), nullable=False)
    explanation = db.Column(db.Text, nullable=False)
    recommendation = db.Column(db.Text, nullable=False)
    top_conditions_json = db.Column(db.Text, nullable=False, default="[]")
    provider = db.Column(db.String(40), default="local-ml")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    pet = db.relationship("Pet", back_populates="skin_predictions")

    def to_dict(self) -> dict:
        try:
            top_conditions = json.loads(self.top_conditions_json or "[]")
        except json.JSONDecodeError:
            top_conditions = []
        return {
            "id": self.id,
            "petId": self.pet_id,
            "petName": self.pet.name if self.pet else "Pet",
            "petSpecies": self.pet.species if self.pet else "",
            "petBreed": self.pet.breed if self.pet else "",
            "date": self.date,
            "time": self.time,
            "imageUrl": self.image_url,
            "condition": self.condition,
            "confidence": self.confidence,
            "urgency": self.urgency,
            "explanation": self.explanation,
            "recommendation": self.recommendation,
            "topConditions": top_conditions,
            "provider": self.provider,
        }


class SymptomAssessment(db.Model):
    __tablename__ = "symptom_assessments"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("sym"))
    pet_id = db.Column(db.String(64), db.ForeignKey("pets.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    species = db.Column(db.String(40), nullable=False, default="Dog")
    symptoms_json = db.Column(db.Text, nullable=False)
    predicted_disease = db.Column(db.String(160), nullable=False)
    confidence = db.Column(db.Integer, nullable=False)
    urgency = db.Column(db.String(24), nullable=False)
    top_diseases_json = db.Column(db.Text, nullable=False, default="[]")
    explanation = db.Column(db.Text, nullable=False)
    recommendation = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    pet = db.relationship("Pet", back_populates="symptom_assessments")

    def to_dict(self) -> dict:
        try:
            symptoms = json.loads(self.symptoms_json or "{}")
        except json.JSONDecodeError:
            symptoms = {}
        try:
            top_diseases = json.loads(self.top_diseases_json or "[]")
        except json.JSONDecodeError:
            top_diseases = []
        return {
            "id": self.id,
            "petId": self.pet_id,
            "petName": self.pet.name if self.pet else "Pet",
            "species": self.species,
            "symptoms": symptoms,
            "predictedDisease": self.predicted_disease,
            "confidence": self.confidence,
            "level": self.urgency,
            "urgency": self.urgency,
            "topDiseases": top_diseases,
            "explanation": self.explanation,
            "action": self.recommendation,
            "recommendation": self.recommendation,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("not"))
    user_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = db.Column(db.String(60), nullable=False, default="General")
    title = db.Column(db.String(160), nullable=False)
    message = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.String(60), nullable=False)
    pet_name = db.Column(db.String(100), default="")
    read = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    user = db.relationship("User", back_populates="notifications")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "category": self.category,
            "title": self.title,
            "message": self.message,
            "timestamp": self.timestamp,
            "petName": self.pet_name or None,
            "read": self.read,
        }


class ChatMessage(db.Model):
    __tablename__ = "chat_messages"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("msg"))
    user_id = db.Column(db.String(64), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = db.Column(db.String(20), nullable=False)  # user | assistant
    text = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.String(40), nullable=False)
    is_emergency = db.Column(db.Boolean, default=False, nullable=False)
    provider = db.Column(db.String(40), default="local")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    user = db.relationship("User", back_populates="chat_messages")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "role": self.role,
            "text": self.text,
            "timestamp": self.timestamp,
            "isEmergency": self.is_emergency,
            "provider": self.provider,
        }


class ActivityLog(db.Model):
    __tablename__ = "activity_logs"

    id = db.Column(db.String(64), primary_key=True, default=lambda: new_id("log"))
    actor_id = db.Column(db.String(64), nullable=True)
    actor_email = db.Column(db.String(160), default="system")
    actor_role = db.Column(db.String(24), default="system")
    action = db.Column(db.String(120), nullable=False)
    target_type = db.Column(db.String(60), default="")
    target_id = db.Column(db.String(64), default="")
    details = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime(timezone=True), default=utc_now, nullable=False)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "actorId": self.actor_id,
            "actorEmail": self.actor_email,
            "actorRole": self.actor_role,
            "action": self.action,
            "targetType": self.target_type,
            "targetId": self.target_id,
            "details": self.details,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }

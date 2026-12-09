import json
from datetime import datetime, timezone
from flask import current_app
from .extensions import db
from .models import (
    ActivityLog,
    Appointment,
    DoctorProfile,
    MedicalRecord,
    Notification,
    Pet,
    SkinPrediction,
    SymptomAssessment,
    User,
    Vaccination,
)


def seed_database() -> None:
    admin_email = current_app.config["ADMIN_EMAIL"].lower()
    if not User.query.filter_by(email=admin_email).first():
        admin = User(
            id="usr-admin",
            name=current_app.config["ADMIN_NAME"],
            email=admin_email,
            phone="(503) 555-0100",
            role="admin",
            avatar="🛡",
        )
        admin.set_password(current_app.config["ADMIN_PASSWORD"])
        db.session.add(admin)

    # Seed Doctors if none exist
    if DoctorProfile.query.count() == 0:
        doctors_seed = [
            {
                "user_id": "usr-doc-maya",
                "doc_id": "greenfield-vet",
                "name": "Dr. Maya Patel",
                "email": "maya.patel@pawhealth.ai",
                "phone": "(503) 555-0142",
                "clinic_name": "Greenfield Veterinary Clinic",
                "specialization": "Preventative Care & Dermatology",
                "license_number": "VET-OR-4821",
                "address": "18 Greenfield Avenue, Portland",
                "distance": 1.2,
                "rating": 4.9,
                "services": ["Wellness exams", "Vaccinations", "Dermatology", "Dental care"],
                "is_open": True,
                "opening_hours": [
                    "Mon - Fri: 8:00 AM - 7:00 PM",
                    "Saturday: 9:00 AM - 4:00 PM",
                    "Sunday: Emergency appointments",
                ],
                "about": "A warm, neighborhood practice focused on preventative care and helping pets feel comfortable at every visit.",
                "next_available": "Today at 4:30 PM",
                "image": "🏥",
            },
            {
                "user_id": "usr-doc-jordan",
                "doc_id": "paws-and-whiskers",
                "name": "Dr. Jordan Lee",
                "email": "jordan.lee@pawhealth.ai",
                "phone": "(503) 555-0188",
                "clinic_name": "Paws & Whiskers Animal Hospital",
                "specialization": "Surgery & Emergency Medicine",
                "license_number": "VET-OR-5190",
                "address": "275 Cedar Street, Portland",
                "distance": 2.8,
                "rating": 4.7,
                "services": ["Surgery", "Emergency care", "Nutrition", "Microchipping"],
                "is_open": True,
                "opening_hours": [
                    "Mon - Fri: 7:30 AM - 6:00 PM",
                    "Saturday: 8:00 AM - 2:00 PM",
                    "Sunday: Closed",
                ],
                "about": "A full-service animal hospital with a compassionate team and modern diagnostic support for cats and dogs.",
                "next_available": "Tomorrow at 9:00 AM",
                "image": "🐾",
            },
            {
                "user_id": "usr-doc-elena",
                "doc_id": "riverbend-animal-care",
                "name": "Dr. Elena Garcia",
                "email": "elena.garcia@pawhealth.ai",
                "phone": "(503) 555-0116",
                "clinic_name": "Riverbend Animal Care",
                "specialization": "Senior Pet Care & Dermatology",
                "license_number": "VET-OR-6033",
                "address": "642 River Road, Portland",
                "distance": 4.6,
                "rating": 4.5,
                "services": ["Wellness exams", "Senior pet care", "Dermatology", "Grooming"],
                "is_open": False,
                "opening_hours": [
                    "Mon - Fri: 9:00 AM - 5:30 PM",
                    "Saturday: 10:00 AM - 3:00 PM",
                    "Sunday: Closed",
                ],
                "about": "A calm, family-friendly clinic providing thoughtful long-term care for pets at every life stage.",
                "next_available": "Monday at 10:00 AM",
                "image": "🌿",
            },
        ]
        for d in doctors_seed:
            doc_user = User(
                id=d["user_id"],
                name=d["name"],
                email=d["email"],
                phone=d["phone"],
                role="doctor",
                avatar="🩺",
            )
            doc_user.set_password("Doctor@12345")
            db.session.add(doc_user)
            db.session.add(
                DoctorProfile(
                    id=d["doc_id"],
                    user_id=d["user_id"],
                    clinic_name=d["clinic_name"],
                    vet_name=d["name"],
                    specialization=d["specialization"],
                    license_number=d["license_number"],
                    address=d["address"],
                    phone=d["phone"],
                    distance=d["distance"],
                    rating=d["rating"],
                    services_json=json.dumps(d["services"]),
                    is_open=d["is_open"],
                    is_approved=True,
                    opening_hours_json=json.dumps(d["opening_hours"]),
                    about=d["about"],
                    next_available=d["next_available"],
                    image=d["image"],
                )
            )

    # Seed Demo Pet Owner & Pets if no owners exist
    if not User.query.filter_by(role="pet_owner").first():
        owner = User(
            id="usr-owner-alex",
            name="Alex Morgan",
            email="alex@pawhealth.ai",
            phone="(503) 555-0199",
            role="pet_owner",
            avatar="AM",
        )
        owner.set_password("Owner@12345")
        db.session.add(owner)

        buddy = Pet(
            id="buddy",
            owner_id=owner.id,
            name="Buddy",
            species="Dog",
            breed="Golden Retriever",
            gender="Male",
            date_of_birth="2022-04-12",
            age=4,
            weight=28.0,
            color="Golden",
            notes="Loves long walks and playing fetch.",
            photo="🐶",
            health_status="Healthy",
        )
        luna = Pet(
            id="luna",
            owner_id=owner.id,
            name="Luna",
            species="Cat",
            breed="Domestic Shorthair",
            gender="Female",
            date_of_birth="2024-02-08",
            age=2,
            weight=4.5,
            color="Gray and white",
            notes="Indoor cat with a gentle personality.",
            photo="🐱",
            health_status="Healthy",
        )
        db.session.add_all([buddy, luna])

        db.session.add_all(
            [
                Appointment(
                    id="apt-buddy-wellness",
                    pet_id="buddy",
                    owner_id=owner.id,
                    doctor_id="greenfield-vet",
                    date="2026-12-20",
                    time="10:30 AM",
                    type="Wellness exam",
                    reason="Annual wellness checkup",
                    notes="Check coat and weight",
                    status="Upcoming",
                ),
                Appointment(
                    id="apt-luna-vaccine",
                    pet_id="luna",
                    owner_id=owner.id,
                    doctor_id="greenfield-vet",
                    date="2026-08-12",
                    time="2:00 PM",
                    type="Vaccination",
                    reason="Routine rabies vaccination",
                    notes="",
                    doctor_notes="Completed without adverse reaction.",
                    status="Completed",
                ),
            ]
        )

        db.session.add_all(
            [
                MedicalRecord(
                    id="record-buddy-exam",
                    pet_id="buddy",
                    created_by_id="usr-doc-maya",
                    date="2026-09-03",
                    type="Examination",
                    diagnosis="Routine wellness examination",
                    clinic="Greenfield Veterinary Clinic",
                    prescription="None",
                    treatment_details="Annual physical and dental inspection",
                    vet_notes="Healthy weight and energy. Continue regular exercise.",
                    document_name="buddy-wellness-summary.pdf",
                ),
                MedicalRecord(
                    id="record-buddy-skin",
                    pet_id="buddy",
                    created_by_id="usr-doc-maya",
                    date="2026-08-22",
                    type="Diagnosis",
                    diagnosis="Possible allergic dermatitis",
                    clinic="Greenfield Veterinary Clinic",
                    prescription="Hydrocortisone soothing spray (topical)",
                    treatment_details="Topical care twice daily for 7 days",
                    vet_notes="Monitor redness and prevent scratching. Follow up if symptoms spread.",
                    document_name="buddy-skin-notes.pdf",
                ),
                MedicalRecord(
                    id="record-luna-vaccine",
                    pet_id="luna",
                    created_by_id="usr-doc-maya",
                    date="2026-02-14",
                    type="Examination",
                    diagnosis="FVRCP vaccination visit",
                    clinic="Greenfield Veterinary Clinic",
                    prescription="None",
                    treatment_details="FVRCP booster administered",
                    vet_notes="No reaction observed after vaccination.",
                    document_name="luna-vaccination-card.pdf",
                ),
            ]
        )

        db.session.add_all(
            [
                Vaccination(
                    id="vax-buddy-rabies",
                    pet_id="buddy",
                    vaccine_name="Rabies",
                    vaccination_date="2025-12-18",
                    next_due_date="2026-12-18",
                    status="Upcoming",
                    clinic="Greenfield Veterinary Clinic",
                    notes="Annual rabies booster.",
                    reminder="Reminder set for Dec 11",
                ),
                Vaccination(
                    id="vax-luna-fvrcp",
                    pet_id="luna",
                    vaccine_name="FVRCP",
                    vaccination_date="2026-02-14",
                    next_due_date="2027-02-14",
                    status="Completed",
                    clinic="Greenfield Veterinary Clinic",
                    notes="No reaction reported.",
                    reminder="Next reminder Feb 7, 2027",
                ),
                Vaccination(
                    id="vax-luna-leukemia",
                    pet_id="luna",
                    vaccine_name="Feline leukemia",
                    vaccination_date="2025-07-09",
                    next_due_date="2026-07-09",
                    status="Overdue",
                    clinic="Paws & Whiskers Animal Hospital",
                    notes="Please review at the next visit.",
                    reminder="Reminder overdue",
                ),
            ]
        )

        db.session.add_all(
            [
                SkinPrediction(
                    id="pred-buddy-allergy",
                    pet_id="buddy",
                    user_id=owner.id,
                    date="2026-12-01",
                    time="10:42 AM",
                    image_url="/api/static/sample-skin",
                    condition="Possible Allergic Dermatitis",
                    confidence=92,
                    urgency="Medium",
                    explanation="The image shows patterns that can be associated with skin irritation or an allergic response.",
                    recommendation="Monitor the affected area, keep it clean and dry, and arrange a veterinary check for a proper diagnosis.",
                    top_conditions_json=json.dumps(
                        [
                            {"name": "Allergic Dermatitis", "confidence": 92},
                            {"name": "Fungal Infection", "confidence": 5},
                            {"name": "Bacterial Pyoderma", "confidence": 3},
                        ]
                    ),
                    provider="local-cv-fallback",
                ),
            ]
        )

        db.session.add(
            SymptomAssessment(
                id="sym-buddy-baseline",
                pet_id="buddy",
                user_id=owner.id,
                species="Dog",
                symptoms_json=json.dumps({"appetite": "No", "vomiting": "No", "skin": "Mild"}),
                predicted_disease="Allergic Dermatitis / Skin Inflammation",
                confidence=84,
                urgency="Low",
                top_diseases_json=json.dumps(
                    [
                        {"name": "Allergic Dermatitis / Skin Inflammation", "confidence": 84},
                        {"name": "Healthy / Mild Observation", "confidence": 12},
                        {"name": "Gastroenteritis / Dietary Upset", "confidence": 4},
                    ]
                ),
                explanation="Mild skin itching without systemic symptoms suggests localized irritation.",
                recommendation="Keep skin clean and observe for changes.",
            )
        )

        db.session.add_all(
            [
                Notification(
                    id="notification-vaccine",
                    user_id=owner.id,
                    category="Vaccination Reminder",
                    title="Vaccination Due Soon",
                    message="Buddy's rabies vaccination is due on December 18. Schedule a visit to keep him protected.",
                    timestamp="Today · 9:15 AM",
                    pet_name="Buddy",
                    read=False,
                ),
                Notification(
                    id="notification-appointment",
                    user_id=owner.id,
                    category="Appointment Reminder",
                    title="Upcoming Vet Appointment",
                    message="Buddy has a wellness checkup with Dr. Maya Patel on December 20 at 10:30 AM.",
                    timestamp="Yesterday · 2:40 PM",
                    pet_name="Buddy",
                    read=False,
                ),
                Notification(
                    id="notification-ai",
                    user_id=owner.id,
                    category="AI Analysis Alert",
                    title="AI Analysis Completed",
                    message="Buddy's skin analysis is ready. Review the result and recommended next steps.",
                    timestamp="Dec 01 · 10:42 AM",
                    pet_name="Buddy",
                    read=True,
                ),
            ]
        )

        db.session.add(
            ActivityLog(
                actor_email="system",
                actor_role="system",
                action="SYSTEM_SEEDED",
                target_type="database",
                target_id="initial",
                details=f"Initial demo data seeded at {datetime.now(timezone.utc).isoformat()}",
            )
        )

    db.session.commit()

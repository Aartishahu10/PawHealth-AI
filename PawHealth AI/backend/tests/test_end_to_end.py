from io import BytesIO
from pathlib import Path
from PIL import Image
import pytest

from app import create_app
from app.extensions import db


@pytest.fixture()
def client(tmp_path: Path):
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
            "SKIN_UPLOAD_FOLDER": str(tmp_path / "skin"),
            "DOCUMENT_UPLOAD_FOLDER": str(tmp_path / "docs"),
            "GEMINI_API_KEY": "",
            "OPENAI_API_KEY": "",
        }
    )
    with app.test_client() as test_client:
        yield test_client
    with app.app_context():
        db.session.remove()


def _auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_admin_login(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["status"] == "ok"

    # Admin cannot self-register
    bad_reg = client.post(
        "/api/auth/register",
        json={"name": "Fake Admin", "email": "fakeadmin@pawhealth.ai", "password": "Password123", "role": "admin"},
    )
    assert bad_reg.status_code == 403

    # Seeded Admin can log in
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@pawhealth.ai", "password": "Admin@12345"},
    )
    assert admin_login.status_code == 200
    assert admin_login.get_json()["user"]["role"] == "admin"


def test_full_15_step_veterinary_workflow(client):
    # 1. Pet Owner & Doctor Registration + Login + RBAC
    owner_reg = client.post(
        "/api/auth/register",
        json={
            "name": "Sam Rivera",
            "email": "sam@example.com",
            "password": "Password123",
            "phone": "503-555-0177",
            "role": "pet_owner",
        },
    )
    assert owner_reg.status_code == 201
    owner_token = owner_reg.get_json()["token"]
    assert owner_reg.get_json()["user"]["role"] == "pet_owner"

    doc_reg = client.post(
        "/api/auth/register",
        json={
            "name": "Dr. Priya Nair",
            "email": "priya@example.com",
            "password": "Password123",
            "phone": "503-555-0188",
            "role": "doctor",
            "clinicName": "Summit Pet Hospital",
            "specialization": "Dermatology",
            "licenseNumber": "VET-9910",
            "address": "100 Summit Ave",
        },
    )
    assert doc_reg.status_code == 201
    doc_data = doc_reg.get_json()
    doc_token = doc_data["token"]
    doctor_id = doc_data["user"]["doctorProfile"]["id"]

    # Pet Owner cannot access Admin routes
    forbidden = client.get("/api/admin/overview", headers=_auth_headers(owner_token))
    assert forbidden.status_code == 403

    # 2. Pet Management (CRUD)
    pet_res = client.post(
        "/api/pets",
        headers=_auth_headers(owner_token),
        json={
            "name": "Milo",
            "species": "Dog",
            "breed": "Beagle",
            "gender": "Male",
            "age": 3,
            "weight": 11.4,
            "color": "Tricolor",
            "notes": "Energetic puppy",
        },
    )
    assert pet_res.status_code == 201
    pet_id = pet_res.get_json()["pet"]["id"]

    upd_pet = client.put(
        f"/api/pets/{pet_id}",
        headers=_auth_headers(owner_token),
        json={"weight": 12.0},
    )
    assert upd_pet.status_code == 200
    assert upd_pet.get_json()["pet"]["weight"] == 12.0

    # 3. Appointment Management (Owner books -> Doctor confirms & completes)
    apt_res = client.post(
        "/api/appointments",
        headers=_auth_headers(owner_token),
        json={
            "petId": pet_id,
            "vetId": doctor_id,
            "date": "2026-12-22",
            "time": "10:30 AM",
            "type": "Skin consultation",
            "reason": "Itchy ears and paw redness",
        },
    )
    assert apt_res.status_code == 201
    apt_id = apt_res.get_json()["appointment"]["id"]

    # Doctor sees appointment on schedule and completes it with notes
    doc_apts = client.get("/api/appointments", headers=_auth_headers(doc_token))
    assert any(a["id"] == apt_id for a in doc_apts.get_json()["appointments"])

    apt_done = client.patch(
        f"/api/appointments/{apt_id}",
        headers=_auth_headers(doc_token),
        json={"status": "Completed", "doctorNotes": "Prescribed medicated shampoo."},
    )
    assert apt_done.status_code == 200
    assert apt_done.get_json()["appointment"]["status"] == "Completed"

    # 4. Medical Records & Vaccinations
    rec_res = client.post(
        "/api/medical-records",
        headers=_auth_headers(doc_token),
        json={
            "petId": pet_id,
            "date": "2026-12-22",
            "type": "Diagnosis",
            "diagnosis": "Mild seasonal allergy",
            "clinic": "Summit Pet Hospital",
            "prescription": "Chlorhexidine wipes",
            "vetNotes": "Re-evaluate in 14 days",
        },
    )
    assert rec_res.status_code == 201

    vax_res = client.post(
        "/api/vaccinations",
        headers=_auth_headers(owner_token),
        json={
            "petId": pet_id,
            "vaccineName": "Rabies",
            "vaccinationDate": "2026-01-10",
            "nextDueDate": "2027-01-10",
            "status": "Upcoming",
            "clinic": "Summit Pet Hospital",
        },
    )
    assert vax_res.status_code == 201

    # 5. ML Symptom-Based Disease Prediction
    sym_res = client.post(
        "/api/predictions/symptoms",
        headers=_auth_headers(owner_token),
        json={
            "petId": pet_id,
            "symptoms": {
                "appetite": "Moderate",
                "vomiting": "Severe",
                "diarrhea": "Severe",
                "lethargy": "Moderate",
                "fever": "Moderate",
                "breathing": "No",
                "skin": "No",
                "coughing": "No",
                "urination": "No",
            },
        },
    )
    assert sym_res.status_code == 201
    sym_data = sym_res.get_json()["assessment"]
    assert sym_data["predictedDisease"]
    assert sym_data["urgency"] in ("High", "Emergency")
    assert len(sym_data["topDiseases"]) >= 1

    # 6. Skin Disease Image Upload & Detection (CV fallback without external key)
    img_buf = BytesIO()
    Image.new("RGB", (96, 96), color=(210, 85, 80)).save(img_buf, format="PNG")
    img_buf.seek(0)

    skin_res = client.post(
        "/api/predictions/skin",
        headers=_auth_headers(owner_token),
        data={"petId": pet_id, "image": (img_buf, "skin_patch.png")},
        content_type="multipart/form-data",
    )
    assert skin_res.status_code == 201
    skin_data = skin_res.get_json()["prediction"]
    assert skin_data["condition"]
    assert 1 <= skin_data["confidence"] <= 99

    # 7. AI Veterinary Chatbot
    chat_res = client.post(
        "/api/chat",
        headers=_auth_headers(owner_token),
        json={"message": "My pet is not eating and has skin redness. What should I do?"},
    )
    assert chat_res.status_code == 201
    assert chat_res.get_json()["assistantMessage"]["text"]

    # 8. ReportLab PDF Generation
    pdf_res = client.get(f"/api/reports/pet/{pet_id}/pdf", headers=_auth_headers(owner_token))
    assert pdf_res.status_code == 200
    assert pdf_res.mimetype == "application/pdf"
    assert pdf_res.data.startswith(b"%PDF")

    # 9. Notifications Management
    notif_res = client.get("/api/notifications", headers=_auth_headers(owner_token))
    assert notif_res.status_code == 200
    assert len(notif_res.get_json()["notifications"]) >= 2

    # 10. Admin Management & Activity Logs
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@pawhealth.ai", "password": "Admin@12345"},
    )
    admin_token = admin_login.get_json()["token"]
    overview = client.get("/api/admin/overview", headers=_auth_headers(admin_token))
    assert overview.status_code == 200
    stats = overview.get_json()["stats"]
    assert stats["pets"] >= 1
    assert stats["appointments"] >= 1
    assert len(overview.get_json()["recentLogs"]) >= 1


def test_rbac_ownership_and_admin_controls(client):
    owner_a = client.post(
        "/api/auth/register",
        json={"name": "Owner A", "email": "ownera@example.com", "password": "Password123", "role": "pet_owner"},
    ).get_json()["token"]
    owner_b = client.post(
        "/api/auth/register",
        json={"name": "Owner B", "email": "ownerb@example.com", "password": "Password123", "role": "pet_owner"},
    ).get_json()["token"]

    pet_a = client.post(
        "/api/pets",
        headers=_auth_headers(owner_a),
        json={"name": "Coco", "species": "Cat", "breed": "Siamese", "gender": "Female", "age": 2, "weight": 3.8},
    ).get_json()["pet"]["id"]

    # Owner B cannot view or delete Owner A's pet
    assert client.get(f"/api/pets/{pet_a}", headers=_auth_headers(owner_b)).status_code == 403
    assert client.delete(f"/api/pets/{pet_a}", headers=_auth_headers(owner_b)).status_code == 403

    # Wrong password fails login
    bad_login = client.post("/api/auth/login", json={"email": "ownera@example.com", "password": "wrong"})
    assert bad_login.status_code == 401

    # Admin creates and suspends a doctor, and deactivates a user
    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@pawhealth.ai", "password": "Admin@12345"},
    ).get_json()["token"]

    doc_res = client.post(
        "/api/admin/doctors",
        headers=_auth_headers(admin_token),
        json={"name": "Dr. Test Vet", "email": "testvet@pawhealth.ai", "clinicName": "North Vet", "specialization": "Dental"},
    )
    assert doc_res.status_code == 201
    doc_id = doc_res.get_json()["doctor"]["id"]

    suspend_res = client.patch(
        f"/api/admin/doctors/{doc_id}",
        headers=_auth_headers(admin_token),
        json={"isApproved": False},
    )
    assert suspend_res.status_code == 200
    assert suspend_res.get_json()["doctor"]["isApproved"] is False

    # Symptom emergency breathing escalation
    sym_res = client.post(
        "/api/predictions/symptoms",
        headers=_auth_headers(owner_a),
        json={"petId": pet_a, "symptoms": {"breathing": "Severe", "coughing": "Moderate"}},
    )
    assert sym_res.status_code == 201
    assert sym_res.get_json()["assessment"]["urgency"] == "Emergency"

    # Notification sync & mark all read
    sync_res = client.post("/api/notifications/sync-reminders", headers=_auth_headers(owner_a))
    assert sync_res.status_code == 200
    read_all = client.post("/api/notifications/read-all", headers=_auth_headers(owner_a))
    assert read_all.status_code == 200

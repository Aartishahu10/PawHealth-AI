import json
from datetime import datetime, timezone
from pathlib import Path
from flask import Blueprint, current_app, g, jsonify, request
from werkzeug.utils import secure_filename
from ..auth import auth_required, log_activity
from ..extensions import db
from ..ml.skin_analyzer import analyze_skin_image_file
from ..ml.symptom_predictor import predict_from_symptoms
from ..ml.vet_chatbot import generate_vet_chat_reply
from ..models import (
    ChatMessage,
    Notification,
    Pet,
    SkinPrediction,
    SymptomAssessment,
    User,
    new_id,
)

ai_bp = Blueprint("ai", __name__, url_prefix="/api")


def _now_label() -> str:
    return datetime.now(timezone.utc).strftime("%b %d · %I:%M %p")


def _can_access_pet(user: User, pet: Pet) -> bool:
    return user.role in ("admin", "doctor") or pet.owner_id == user.id


# ---------------- SYMPTOM-BASED ML DISEASE PREDICTION ----------------

@ai_bp.post("/predictions/symptoms")
@auth_required
def predict_symptoms():
    data = request.get_json(silent=True) or {}
    pet_id = str(data.get("petId", "")).strip()
    symptoms = data.get("symptoms") or {}

    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if not _can_access_pet(g.current_user, pet):
        return jsonify({"error": "Forbidden"}), 403
    if not isinstance(symptoms, dict):
        return jsonify({"error": "Symptoms payload must be an object."}), 400

    result = predict_from_symptoms(symptoms, species=pet.species)

    assessment = SymptomAssessment(
        pet_id=pet.id,
        user_id=g.current_user.id,
        species=pet.species,
        symptoms_json=json.dumps(symptoms),
        predicted_disease=result["predictedDisease"],
        confidence=result["confidence"],
        urgency=result["urgency"],
        top_diseases_json=json.dumps(result["topDiseases"]),
        explanation=result["explanation"],
        recommendation=result["recommendation"],
    )
    db.session.add(assessment)

    if result["urgency"] in ("High", "Emergency"):
        pet.health_status = "Needs attention"
        db.session.add(
            Notification(
                user_id=pet.owner_id,
                category="Urgency Alert",
                title=f"{result['urgency']} Urgency Symptom Alert",
                message=f"{pet.name}: ML screening flagged {result['predictedDisease']} ({result['urgency']}).",
                timestamp=_now_label(),
                pet_name=pet.name,
                read=False,
            )
        )

    log_activity(
        "SYMPTOM_PREDICTION",
        "symptom_assessment",
        pet.id,
        f"{pet.name} -> {result['predictedDisease']} ({result['urgency']})",
    )
    db.session.commit()

    payload = assessment.to_dict()
    payload["modelType"] = result["modelType"]
    return jsonify({"assessment": payload}), 201


@ai_bp.get("/predictions/symptoms")
@auth_required
def list_symptom_assessments():
    user: User = g.current_user
    if user.role in ("admin", "doctor"):
        items = SymptomAssessment.query.order_by(SymptomAssessment.created_at.desc()).all()
    else:
        items = (
            SymptomAssessment.query.join(Pet)
            .filter(Pet.owner_id == user.id)
            .order_by(SymptomAssessment.created_at.desc())
            .all()
        )
    return jsonify({"assessments": [a.to_dict() for a in items]})


# ---------------- SKIN DISEASE COMPUTER VISION / VISION AI ----------------

@ai_bp.post("/predictions/skin")
@auth_required
def analyze_skin():
    pet_id = str(request.form.get("petId", "")).strip()
    image = request.files.get("image")

    if not pet_id or not image or not image.filename:
        return jsonify({"error": "Both petId and an image file are required."}), 400

    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if not _can_access_pet(g.current_user, pet):
        return jsonify({"error": "Forbidden"}), 403

    ext = Path(secure_filename(image.filename)).suffix.lower()
    if ext not in (".png", ".jpg", ".jpeg", ".webp"):
        return jsonify({"error": "Unsupported image format. Please upload JPG, PNG, or WEBP."}), 400

    filename = f"{new_id('skin')}{ext}"
    skin_dir = Path(current_app.config["SKIN_UPLOAD_FOLDER"])
    skin_dir.mkdir(parents=True, exist_ok=True)
    save_path = skin_dir / filename
    image.save(save_path)

    result = analyze_skin_image_file(
        image_path=save_path,
        pet_context=f"{pet.species} ({pet.breed}), age {pet.age}",
        gemini_api_key=current_app.config.get("GEMINI_API_KEY", ""),
        gemini_model=current_app.config.get("GEMINI_MODEL", "gemini-2.5-flash"),
        openai_api_key=current_app.config.get("OPENAI_API_KEY", ""),
        openai_model=current_app.config.get("OPENAI_MODEL", "gpt-4o-mini"),
    )

    now = datetime.now(timezone.utc)
    prediction = SkinPrediction(
        pet_id=pet.id,
        user_id=g.current_user.id,
        date=now.strftime("%Y-%m-%d"),
        time=now.strftime("%I:%M %p").lstrip("0"),
        image_url=f"/api/uploads/skin/{filename}",
        condition=result["condition"],
        confidence=result["confidence"],
        urgency=result["urgency"],
        explanation=result["explanation"],
        recommendation=result["recommendation"],
        top_conditions_json=json.dumps(result["topConditions"]),
        provider=result["provider"],
    )
    db.session.add(prediction)
    db.session.flush()

    db.session.add(
        Notification(
            user_id=pet.owner_id,
            category="AI Analysis Alert",
            title="AI Skin Analysis Completed",
            message=f"{pet.name}: {result['condition']} ({result['confidence']}% confidence).",
            timestamp=_now_label(),
            pet_name=pet.name,
            read=False,
        )
    )
    log_activity(
        "SKIN_ANALYSIS",
        "skin_prediction",
        prediction.id,
        f"{pet.name} -> {result['condition']} via {result['provider']}",
    )
    db.session.commit()

    return jsonify({"prediction": prediction.to_dict()}), 201


@ai_bp.get("/predictions")
@auth_required
def list_skin_predictions():
    user: User = g.current_user
    if user.role in ("admin", "doctor"):
        items = SkinPrediction.query.order_by(SkinPrediction.created_at.desc()).all()
    else:
        items = (
            SkinPrediction.query.join(Pet)
            .filter(Pet.owner_id == user.id)
            .order_by(SkinPrediction.created_at.desc())
            .all()
        )
    return jsonify({"predictions": [p.to_dict() for p in items]})


@ai_bp.get("/predictions/<prediction_id>")
@auth_required
def get_skin_prediction(prediction_id: str):
    pred = db.session.get(SkinPrediction, prediction_id)
    if not pred:
        return jsonify({"error": "Prediction not found"}), 404
    if not _can_access_pet(g.current_user, pred.pet):
        return jsonify({"error": "Forbidden"}), 403
    return jsonify({"prediction": pred.to_dict()})


# ---------------- AI VETERINARY CHATBOT ----------------

@ai_bp.get("/chat")
@auth_required
def get_chat_history():
    msgs = (
        ChatMessage.query.filter_by(user_id=g.current_user.id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    return jsonify({"messages": [m.to_dict() for m in msgs]})


@ai_bp.post("/chat")
@auth_required
def post_chat_message():
    data = request.get_json(silent=True) or {}
    text = str(data.get("message", "")).strip()
    if not text:
        return jsonify({"error": "Message text is required."}), 400

    user: User = g.current_user
    ts = datetime.now(timezone.utc).strftime("%I:%M %p").lstrip("0")
    user_msg = ChatMessage(user_id=user.id, role="user", text=text, timestamp=ts, is_emergency=False, provider="user")
    db.session.add(user_msg)

    pets = Pet.query.filter_by(owner_id=user.id).all()
    pet_summary = ", ".join(f"{p.name} ({p.species}, {p.breed}, {p.age}y)" for p in pets)

    reply = generate_vet_chat_reply(
        message=text,
        pet_summary=pet_summary,
        gemini_api_key=current_app.config.get("GEMINI_API_KEY", ""),
        gemini_model=current_app.config.get("GEMINI_MODEL", "gemini-2.5-flash"),
        openai_api_key=current_app.config.get("OPENAI_API_KEY", ""),
        openai_model=current_app.config.get("OPENAI_MODEL", "gpt-4o-mini"),
    )

    assistant_msg = ChatMessage(
        user_id=user.id,
        role="assistant",
        text=reply["text"],
        timestamp="Now",
        is_emergency=reply["isEmergency"],
        provider=reply["provider"],
    )
    db.session.add(assistant_msg)
    db.session.commit()

    return jsonify({"userMessage": user_msg.to_dict(), "assistantMessage": assistant_msg.to_dict()}), 201


@ai_bp.delete("/chat")
@auth_required
def clear_chat_history():
    ChatMessage.query.filter_by(user_id=g.current_user.id).delete()
    db.session.commit()
    return jsonify({"message": "Chat history cleared"})

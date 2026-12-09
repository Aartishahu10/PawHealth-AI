from flask import Blueprint, g, jsonify, request
from ..auth import auth_required, log_activity
from ..extensions import db
from ..models import Pet, User

pets_bp = Blueprint("pets", __name__, url_prefix="/api/pets")


def _can_access_pet(user: User, pet: Pet) -> bool:
    return user.role in ("admin", "doctor") or pet.owner_id == user.id


@pets_bp.get("")
@auth_required
def list_pets():
    user: User = g.current_user
    if user.role in ("admin", "doctor"):
        pets = Pet.query.order_by(Pet.created_at.desc()).all()
    else:
        pets = Pet.query.filter_by(owner_id=user.id).order_by(Pet.created_at.desc()).all()
    return jsonify({"pets": [p.to_dict() for p in pets]})


@pets_bp.get("/<pet_id>")
@auth_required
def get_pet(pet_id: str):
    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if not _can_access_pet(g.current_user, pet):
        return jsonify({"error": "Forbidden"}), 403
    return jsonify({"pet": pet.to_dict()})


@pets_bp.post("")
@auth_required
def create_pet():
    user: User = g.current_user
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify({"error": "Pet name is required."}), 400

    owner_id = user.id
    if user.role == "admin" and data.get("ownerId"):
        owner_id = str(data["ownerId"])

    pet = Pet(
        owner_id=owner_id,
        name=name,
        species=str(data.get("species", "Dog")).strip() or "Dog",
        breed=str(data.get("breed", "Mixed")).strip() or "Mixed",
        gender=str(data.get("gender", "Female")).strip() or "Female",
        date_of_birth=str(data.get("dateOfBirth", "")).strip(),
        age=float(data.get("age") or 0),
        weight=float(data.get("weight") or 0),
        color=str(data.get("color", "")).strip(),
        notes=str(data.get("notes", "")).strip(),
        photo=str(data.get("photo", "🐾")).strip() or "🐾",
        health_status=str(data.get("healthStatus", "Healthy")).strip() or "Healthy",
    )
    db.session.add(pet)
    db.session.flush()
    log_activity("PET_CREATED", "pet", pet.id, f"Created pet profile {pet.name}")
    db.session.commit()
    return jsonify({"pet": pet.to_dict()}), 201


@pets_bp.put("/<pet_id>")
@auth_required
def update_pet(pet_id: str):
    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if g.current_user.role != "admin" and pet.owner_id != g.current_user.id and g.current_user.role != "doctor":
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json(silent=True) or {}
    for attr, key in [
        ("name", "name"),
        ("species", "species"),
        ("breed", "breed"),
        ("gender", "gender"),
        ("date_of_birth", "dateOfBirth"),
        ("color", "color"),
        ("notes", "notes"),
        ("photo", "photo"),
        ("health_status", "healthStatus"),
    ]:
        if key in data and data[key] is not None:
            setattr(pet, attr, str(data[key]).strip())

    if "age" in data and data["age"] is not None:
        pet.age = float(data["age"])
    if "weight" in data and data["weight"] is not None:
        pet.weight = float(data["weight"])

    log_activity("PET_UPDATED", "pet", pet.id, f"Updated pet profile {pet.name}")
    db.session.commit()
    return jsonify({"pet": pet.to_dict()})


@pets_bp.delete("/<pet_id>")
@auth_required
def delete_pet(pet_id: str):
    pet = db.session.get(Pet, pet_id)
    if not pet:
        return jsonify({"error": "Pet not found"}), 404
    if g.current_user.role != "admin" and pet.owner_id != g.current_user.id:
        return jsonify({"error": "Forbidden"}), 403

    pet_name = pet.name
    db.session.delete(pet)
    log_activity("PET_DELETED", "pet", pet_id, f"Deleted pet profile {pet_name}")
    db.session.commit()
    return jsonify({"message": "Pet deleted"})

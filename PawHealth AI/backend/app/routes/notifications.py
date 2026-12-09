from datetime import datetime, timezone
from flask import Blueprint, g, jsonify
from ..auth import auth_required
from ..extensions import db
from ..models import Appointment, Notification, Pet, User, Vaccination

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.get("")
@auth_required
def list_notifications():
    items = (
        Notification.query.filter_by(user_id=g.current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    unread_count = sum(1 for n in items if not n.read)
    return jsonify({"notifications": [n.to_dict() for n in items], "unreadCount": unread_count})


@notifications_bp.patch("/<notif_id>/read")
@auth_required
def mark_read(notif_id: str):
    notif = db.session.get(Notification, notif_id)
    if not notif or notif.user_id != g.current_user.id:
        return jsonify({"error": "Notification not found"}), 404
    notif.read = True
    db.session.commit()
    return jsonify({"notification": notif.to_dict()})


@notifications_bp.post("/read-all")
@auth_required
def mark_all_read():
    Notification.query.filter_by(user_id=g.current_user.id, read=False).update({"read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read"})


@notifications_bp.delete("/<notif_id>")
@auth_required
def delete_notification(notif_id: str):
    notif = db.session.get(Notification, notif_id)
    if not notif or notif.user_id != g.current_user.id:
        return jsonify({"error": "Notification not found"}), 404
    db.session.delete(notif)
    db.session.commit()
    return jsonify({"message": "Notification deleted"})


@notifications_bp.post("/sync-reminders")
@auth_required
def sync_reminders():
    user: User = g.current_user
    created = 0
    now_label = datetime.now(timezone.utc).strftime("%b %d · %I:%M %p")

    vaccinations = (
        Vaccination.query.join(Pet)
        .filter(Pet.owner_id == user.id, Vaccination.status.in_(["Upcoming", "Overdue"]))
        .all()
    )
    for vax in vaccinations:
        title = f"Vaccination {vax.status}: {vax.vaccine_name}"
        exists = Notification.query.filter_by(user_id=user.id, title=title, pet_name=vax.pet.name).first()
        if not exists:
            db.session.add(
                Notification(
                    user_id=user.id,
                    category="Vaccination Reminder",
                    title=title,
                    message=f"{vax.pet.name}'s {vax.vaccine_name} vaccine due date is {vax.next_due_date}.",
                    timestamp=now_label,
                    pet_name=vax.pet.name,
                    read=False,
                )
            )
            created += 1

    appointments = Appointment.query.filter_by(owner_id=user.id, status="Upcoming").all()
    for apt in appointments:
        title = f"Upcoming Visit: {apt.date}"
        exists = Notification.query.filter_by(user_id=user.id, title=title, pet_name=apt.pet.name).first()
        if not exists:
            db.session.add(
                Notification(
                    user_id=user.id,
                    category="Appointment Reminder",
                    title=title,
                    message=f"{apt.pet.name} has a {apt.type} with {apt.doctor.vet_name if apt.doctor else 'your vet'} at {apt.time}.",
                    timestamp=now_label,
                    pet_name=apt.pet.name,
                    read=False,
                )
            )
            created += 1

    db.session.commit()
    return jsonify({"createdReminders": created})

from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from .extensions import db
from .models import ActivityLog, User


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    hours = current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    payload = {
        "sub": user.id,
        "email": user.email,
        "role": user.role,
        "iat": now,
        "exp": now + timedelta(hours=hours),
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])


def _extract_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    token_param = request.args.get("token")
    if token_param:
        return token_param.strip()
    return None


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_token()
        if not token:
            return jsonify({"error": "Authentication required"}), 401
        try:
            payload = decode_access_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid authentication token"}), 401

        user = db.session.get(User, payload.get("sub"))
        if not user or not user.is_active:
            return jsonify({"error": "User account not found or deactivated"}), 401

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def role_required(*roles: str):
    def decorator(fn):
        @wraps(fn)
        @auth_required
        def wrapper(*args, **kwargs):
            user: User = g.current_user
            if user.role not in roles:
                return jsonify({"error": "Forbidden: insufficient role permissions"}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def log_activity(
    action: str,
    target_type: str = "",
    target_id: str = "",
    details: str = "",
    actor: User | None = None,
) -> None:
    current = actor or getattr(g, "current_user", None)
    entry = ActivityLog(
        actor_id=current.id if current else None,
        actor_email=current.email if current else "system",
        actor_role=current.role if current else "system",
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=details,
    )
    db.session.add(entry)

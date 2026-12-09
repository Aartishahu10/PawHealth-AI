from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from .config import Config
from .extensions import db
from .ml.symptom_predictor import load_symptom_model
from .routes.admin import admin_bp
from .routes.ai import ai_bp
from .routes.appointments import appointments_bp
from .routes.auth import auth_bp
from .routes.doctors import doctors_bp
from .routes.notifications import notifications_bp
from .routes.pets import pets_bp
from .routes.records import records_bp
from .routes.reports import reports_bp
from .seed import seed_database


def create_app(config_overrides: dict | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(Config)
    if config_overrides:
        app.config.update(config_overrides)

    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    Path(app.config["SKIN_UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)
    Path(app.config["DOCUMENT_UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}})

    app.register_blueprint(auth_bp)
    app.register_blueprint(pets_bp)
    app.register_blueprint(doctors_bp)
    app.register_blueprint(appointments_bp)
    app.register_blueprint(records_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(reports_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok", "service": "PawHealth AI API"})

    @app.get("/api/uploads/skin/<path:filename>")
    def serve_skin_upload(filename: str):
        return send_from_directory(app.config["SKIN_UPLOAD_FOLDER"], filename)

    @app.get("/api/uploads/documents/<path:filename>")
    def serve_document_upload(filename: str):
        return send_from_directory(app.config["DOCUMENT_UPLOAD_FOLDER"], filename)

    @app.get("/api/static/sample-skin")
    def serve_sample_skin():
        hero_dir = Path(app.config["FRONTEND_DIST_DIR"])
        src_assets = Path(__file__).resolve().parent.parent.parent / "frontend" / "src" / "assets"
        if (src_assets / "hero.png").exists():
            return send_from_directory(src_assets, "hero.png")
        if (hero_dir / "favicon.ico").exists():
            return send_from_directory(hero_dir, "favicon.ico")
        return jsonify({"message": "Sample preview"}), 200

    # Production SPA serving when frontend/dist exists
    dist_dir = Path(app.config["FRONTEND_DIST_DIR"])

    @app.get("/")
    @app.get("/<path:path>")
    def serve_spa(path: str = ""):
        if path.startswith("api/"):
            return jsonify({"error": "Endpoint not found"}), 404
        if dist_dir.exists():
            target = dist_dir / path
            if path and target.exists() and target.is_file():
                return send_from_directory(dist_dir, path)
            index_file = dist_dir / "index.html"
            if index_file.exists():
                return send_from_directory(dist_dir, "index.html")
        return jsonify({"message": "PawHealth AI Backend running. Start frontend dev server on :5173."})

    with app.app_context():
        db.create_all()
        if not app.config.get("SKIP_SEED", False):
            seed_database()
        load_symptom_model()

    return app

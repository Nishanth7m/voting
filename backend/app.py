"""
VoteGuide AI - Main Flask Application
Election process assistant powered by Google AI services.
"""
import os
import logging
from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_caching import Cache

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s : %(message)s"
)
logger = logging.getLogger(__name__)

# Build paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIST = os.path.join(BASE_DIR, "..", "frontend", "dist")

def create_app() -> Flask:
    """Application factory - creates and configures the Flask app."""
    app = Flask(
        __name__,
        static_folder=FRONTEND_DIST,
        static_url_path=""
    )

    # Secret key from environment
    app.config["SECRET_KEY"] = os.environ.get(
        "FLASK_SECRET_KEY", "dev-secret-change-in-prod"
    )

    # Cache config
    app.config["CACHE_TYPE"] = "SimpleCache"
    app.config["CACHE_DEFAULT_TIMEOUT"] = 3600

    # Init extensions
    allowed_origins = os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000"
    ).split(",")

    CORS(app, origins=allowed_origins, supports_credentials=True)

    cache = Cache(app)

    limiter = Limiter(
        key_func=get_remote_address,
        app=app,
        default_limits=["500 per day", "100 per hour"],
        storage_uri="memory://"
    )

    # Security headers on every response
    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    # Register blueprints
    from backend.routes.chat import chat_bp
    from backend.routes.translate import translate_bp
    from backend.routes.tts import tts_bp
    from backend.routes.timeline import timeline_bp
    from backend.routes.health import health_bp

    for bp in [chat_bp, translate_bp, tts_bp, timeline_bp, health_bp]:
        app.register_blueprint(bp, url_prefix="/api")

    # Attach limiter and cache to blueprints
    limiter.limit("20 per minute")(chat_bp)
    limiter.limit("30 per minute")(translate_bp)
    limiter.limit("10 per minute")(tts_bp)

    # Store cache on app for access in routes
    app.cache = cache

    # Serve React SPA for all non-API routes
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_spa(path: str):
        """Serve the React frontend or fall back to index.html."""
        if path and os.path.exists(os.path.join(FRONTEND_DIST, path)):
            return send_from_directory(FRONTEND_DIST, path)
        return send_from_directory(FRONTEND_DIST, "index.html")

    logger.info("VoteGuide AI app created successfully")
    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port, debug=False)

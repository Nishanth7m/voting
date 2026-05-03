"""Health check endpoint for Cloud Run."""
from flask import Blueprint, jsonify

health_bp = Blueprint("health", __name__)


@health_bp.route("/health", methods=["GET"])
def health_check():
    """Returns service health status. Used by Cloud Run probes."""
    return jsonify({"status": "ok", "version": "1.0.0", "service": "voteguide-ai"})

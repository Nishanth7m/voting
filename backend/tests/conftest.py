"""
Pytest configuration — sets environment variables before any test imports.
"""
import os
import pytest

# Set dummy env vars so app factory doesn't raise on missing keys
os.environ.setdefault("GEMINI_API_KEY", "test-gemini-key-for-pytest")
os.environ.setdefault("FLASK_SECRET_KEY", "test-flask-secret-for-pytest")
os.environ.setdefault("ALLOWED_ORIGINS", "http://localhost:3000")
os.environ.setdefault("GOOGLE_CLOUD_PROJECT", "test-project")

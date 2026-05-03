"""
Tests for the /api/chat endpoint.
Google API calls are mocked to run without credentials.
"""
import json
import pytest
from unittest.mock import patch, MagicMock


@pytest.fixture
def app():
    """Create test Flask app."""
    import os
    os.environ["GEMINI_API_KEY"] = "test-key"
    os.environ["FLASK_SECRET_KEY"] = "test-secret"
    os.environ["ALLOWED_ORIGINS"] = "http://localhost:3000"

    from backend.app import create_app
    flask_app = create_app()
    flask_app.config["TESTING"] = True
    return flask_app


@pytest.fixture
def client(app):
    """Create test client."""
    return app.test_client()


def _mock_gemini_stream(text="This is a test response about elections."):
    """Create a mock Gemini streaming response."""
    mock_chunk = MagicMock()
    mock_chunk.text = text

    mock_chat = MagicMock()
    mock_chat.send_message.return_value = iter([mock_chunk])

    mock_model = MagicMock()
    mock_model.start_chat.return_value = mock_chat
    return mock_model


class TestChatEndpoint:
    """Tests for POST /api/chat"""

    @patch("backend.routes.chat.genai")
    def test_chat_returns_200_with_valid_message(self, mock_genai, client):
        """Valid message should return 200 with SSE stream."""
        mock_genai.GenerativeModel.return_value = _mock_gemini_stream()
        mock_genai.configure = MagicMock()

        response = client.post(
            "/api/chat",
            json={"message": "How do I register to vote?", "history": [], "language": "en"},
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 200
        assert "text/event-stream" in response.content_type

    @patch("backend.routes.chat.genai")
    def test_chat_returns_400_with_empty_message(self, mock_genai, client):
        """Empty message should return 400."""
        response = client.post(
            "/api/chat",
            json={"message": "", "history": [], "language": "en"},
        )
        assert response.status_code == 400
        data = json.loads(response.data)
        assert "error" in data

    @patch("backend.routes.chat.genai")
    def test_chat_returns_400_with_whitespace_message(self, mock_genai, client):
        """Whitespace-only message should return 400."""
        response = client.post(
            "/api/chat",
            json={"message": "   ", "history": [], "language": "en"},
        )
        assert response.status_code == 400

    @patch("backend.routes.chat.genai")
    def test_chat_returns_400_with_message_too_long(self, mock_genai, client):
        """Message exceeding 2000 chars should return 400."""
        long_message = "a" * 2001
        response = client.post(
            "/api/chat",
            json={"message": long_message, "history": [], "language": "en"},
        )
        assert response.status_code == 400
        data = json.loads(response.data)
        assert "too long" in data["error"].lower()

    @patch("backend.routes.chat.genai")
    def test_chat_sanitizes_html_in_message(self, mock_genai, client):
        """HTML tags in message should be stripped, not rejected."""
        mock_genai.GenerativeModel.return_value = _mock_gemini_stream()
        mock_genai.configure = MagicMock()

        response = client.post(
            "/api/chat",
            json={"message": "<b>How do I vote?</b>", "history": [], "language": "en"},
        )
        # Should strip HTML and proceed (not 400)
        assert response.status_code == 200

    def test_health_endpoint_returns_ok(self, client):
        """Health check should always return 200 with status ok."""
        response = client.get("/api/health")
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data["status"] == "ok"
        assert "version" in data

    @patch("backend.routes.chat.genai")
    def test_chat_handles_missing_json_body(self, mock_genai, client):
        """Missing body should return 400."""
        response = client.post("/api/chat", data="not json", content_type="text/plain")
        assert response.status_code == 400

    @patch("backend.routes.chat.genai")
    def test_chat_accepts_valid_languages(self, mock_genai, client):
        """Valid language codes should be accepted."""
        mock_genai.GenerativeModel.return_value = _mock_gemini_stream()
        mock_genai.configure = MagicMock()

        for lang in ["en", "hi", "ta", "es", "fr"]:
            response = client.post(
                "/api/chat",
                json={"message": "Tell me about voting", "history": [], "language": lang},
            )
            assert response.status_code == 200, f"Failed for language: {lang}"

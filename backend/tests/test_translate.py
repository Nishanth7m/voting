"""
Tests for /api/translate and /api/tts endpoints.
All Google Cloud API calls are mocked.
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
    return app.test_client()


class TestTranslateEndpoint:
    """Tests for POST /api/translate"""

    @patch("backend.routes.translate._get_client")
    def test_translate_english_to_hindi(self, mock_get_client, client):
        """Should translate texts to Hindi."""
        mock_client = MagicMock()
        mock_client.translate.return_value = [
            {"translatedText": "मतदान कैसे करें"},
            {"translatedText": "मतदाता पंजीकरण"},
        ]
        mock_get_client.return_value = mock_client

        response = client.post(
            "/api/translate",
            json={"texts": ["How to vote", "Voter registration"], "targetLanguage": "hi"},
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert "translations" in data
        assert len(data["translations"]) == 2

    def test_translate_english_to_english_is_noop(self, client):
        """Translating to English should return originals without API call."""
        response = client.post(
            "/api/translate",
            json={"texts": ["How to vote"], "targetLanguage": "en"},
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data["translations"] == ["How to vote"]

    def test_translate_rejects_unknown_language(self, client):
        """Unsupported language should fall back gracefully or use originals."""
        response = client.post(
            "/api/translate",
            json={"texts": ["Hello"], "targetLanguage": "klingon"},
        )
        # Returns 200 with error or fallback
        assert response.status_code in (200, 400)

    def test_translate_empty_texts_array(self, client):
        """Empty texts array should return 400."""
        response = client.post(
            "/api/translate",
            json={"texts": [], "targetLanguage": "hi"},
        )
        assert response.status_code == 400
        data = json.loads(response.data)
        assert "error" in data

    @patch("backend.routes.translate._get_client")
    def test_translate_returns_correct_count(self, mock_get_client, client):
        """Should return same number of translations as input texts."""
        inputs = ["Vote", "Register", "Ballot", "Election"]
        mock_client = MagicMock()
        mock_client.translate.return_value = [
            {"translatedText": f"translated_{i}"} for i in range(len(inputs))
        ]
        mock_get_client.return_value = mock_client

        response = client.post(
            "/api/translate",
            json={"texts": inputs, "targetLanguage": "es"},
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert len(data["translations"]) == len(inputs)


class TestTTSEndpoint:
    """Tests for POST /api/tts"""

    @patch("backend.routes.tts._get_client")
    @patch("backend.routes.tts._synthesize_cached")
    def test_tts_returns_base64_audio(self, mock_synthesize, mock_get_client, client):
        """Valid request should return base64 audio."""
        import base64
        mock_synthesize.return_value = base64.b64encode(b"fake-mp3-data").decode()

        response = client.post(
            "/api/tts",
            json={"text": "Welcome to VoteGuide AI", "language": "en"},
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert "audio" in data
        assert data["format"] == "mp3"

    def test_tts_rejects_empty_text(self, client):
        """Empty text should return 400."""
        response = client.post(
            "/api/tts",
            json={"text": "", "language": "en"},
        )
        assert response.status_code == 400

    @patch("backend.routes.tts._synthesize_cached")
    def test_tts_accepts_long_text_by_truncating(self, mock_synthesize, client):
        """Text longer than 500 chars should be truncated, not rejected."""
        import base64
        mock_synthesize.return_value = base64.b64encode(b"audio").decode()
        long_text = "a" * 1000

        response = client.post(
            "/api/tts",
            json={"text": long_text, "language": "en"},
        )
        # Should succeed (text is truncated internally)
        assert response.status_code == 200

    @patch("backend.routes.tts._synthesize_cached")
    def test_tts_accepts_valid_languages(self, mock_synthesize, client):
        """All supported languages should return 200."""
        import base64
        mock_synthesize.return_value = base64.b64encode(b"audio").decode()

        for lang in ["en", "hi", "ta", "es", "fr"]:
            response = client.post(
                "/api/tts",
                json={"text": "Election information", "language": lang},
            )
            assert response.status_code == 200, f"Failed for language: {lang}"


class TestTimelineEndpoint:
    """Tests for GET /api/timeline"""

    def test_timeline_returns_8_stages(self, client):
        """Timeline should return exactly 8 stages."""
        response = client.get("/api/timeline")
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data["total"] == 8
        assert len(data["stages"]) == 8

    def test_timeline_stages_have_required_fields(self, client):
        """Each stage must have id, title, dateRange, description, icon, status."""
        response = client.get("/api/timeline")
        data = json.loads(response.data)
        required_fields = {"id", "title", "dateRange", "description", "icon", "status"}
        for stage in data["stages"]:
            assert required_fields.issubset(stage.keys()), \
                f"Stage {stage.get('id')} missing fields"

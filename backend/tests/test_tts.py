"""Tests for input sanitization utilities."""
import pytest
from backend.utils.sanitizer import (
    sanitize_message,
    sanitize_language_code,
    sanitize_tts_text,
    ALLOWED_LANGUAGES,
    MAX_MESSAGE_LENGTH,
    MAX_TTS_LENGTH,
)


class TestSanitizeMessage:
    def test_valid_message_passes(self):
        text, error = sanitize_message("How do I register to vote?")
        assert error is None
        assert text == "How do I register to vote?"

    def test_empty_message_rejected(self):
        _, error = sanitize_message("")
        assert error is not None

    def test_none_message_rejected(self):
        _, error = sanitize_message(None)
        assert error is not None

    def test_whitespace_only_rejected(self):
        _, error = sanitize_message("   ")
        assert error is not None

    def test_message_too_long_rejected(self):
        _, error = sanitize_message("a" * (MAX_MESSAGE_LENGTH + 1))
        assert error is not None
        assert "too long" in error.lower()

    def test_html_tags_stripped(self):
        text, error = sanitize_message("<b>How do I vote?</b>")
        assert error is None
        assert "<b>" not in text
        assert "How do I vote?" in text

    def test_script_tags_stripped(self):
        text, error = sanitize_message("<script>alert('xss')</script>Hello")
        assert error is None
        assert "script" not in text.lower()

    def test_sql_injection_rejected(self):
        _, error = sanitize_message("SELECT * FROM voters; DROP TABLE elections")
        assert error is not None

    def test_whitespace_normalized(self):
        text, error = sanitize_message("How   do   I   vote")
        assert error is None
        assert "  " not in text


class TestSanitizeLanguageCode:
    def test_valid_english(self):
        code, error = sanitize_language_code("en", ALLOWED_LANGUAGES)
        assert error is None

    def test_valid_hindi(self):
        code, error = sanitize_language_code("hi", ALLOWED_LANGUAGES)
        assert error is None

    def test_valid_tamil(self):
        code, error = sanitize_language_code("ta", ALLOWED_LANGUAGES)
        assert error is None

    def test_none_defaults_to_english(self):
        code, error = sanitize_language_code(None, ALLOWED_LANGUAGES)
        assert error is None
        assert code == "en"

    def test_invalid_language_rejected(self):
        _, error = sanitize_language_code("klingon", ALLOWED_LANGUAGES)
        assert error is not None


class TestSanitizeTTSText:
    def test_valid_text_passes(self):
        text, error = sanitize_tts_text("Welcome to VoteGuide AI")
        assert error is None
        assert text == "Welcome to VoteGuide AI"

    def test_empty_text_rejected(self):
        _, error = sanitize_tts_text("")
        assert error is not None

    def test_long_text_truncated(self):
        long_text = "a" * (MAX_TTS_LENGTH + 100)
        text, error = sanitize_tts_text(long_text)
        assert error is None
        assert len(text) <= MAX_TTS_LENGTH

    def test_html_stripped_from_tts(self):
        text, error = sanitize_tts_text("<em>Vote today!</em>")
        assert error is None
        assert "<em>" not in text

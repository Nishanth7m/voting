"""
Input sanitization utilities for VoteGuide AI.
Protects against XSS, injection, and oversized payloads.
"""
import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# Constants
MAX_MESSAGE_LENGTH = 2000
MAX_TTS_LENGTH = 500
ALLOWED_LANGUAGES = {"en", "hi", "ta", "es", "fr"}
ALLOWED_TTS_LANGUAGES = {
    "en-US", "hi-IN", "ta-IN", "es-ES", "fr-FR"
}

# Patterns to reject
_SQL_INJECTION_PATTERN = re.compile(
    r"(DROP\s+TABLE|DELETE\s+FROM|INSERT\s+INTO|SELECT\s+\*|UNION\s+SELECT|--\s|;\s*DROP)",
    re.IGNORECASE
)
_HTML_TAG_PATTERN = re.compile(r"<[^>]+>")
_SCRIPT_PATTERN = re.compile(r"<script[\s\S]*?>[\s\S]*?</script>", re.IGNORECASE)


def sanitize_message(text: Optional[str]) -> tuple[str, Optional[str]]:
    """
    Sanitize a user chat message.

    Args:
        text: Raw user input

    Returns:
        Tuple of (sanitized_text, error_message).
        error_message is None if sanitization passed.
    """
    if not text or not text.strip():
        return "", "Message cannot be empty"

    # Strip leading/trailing whitespace
    text = text.strip()

    # Check length before processing
    if len(text) > MAX_MESSAGE_LENGTH:
        logger.info("Rejected message exceeding length limit")
        return "", f"Message too long (max {MAX_MESSAGE_LENGTH} characters)"

    # Remove HTML tags
    text = _SCRIPT_PATTERN.sub("", text)
    text = _HTML_TAG_PATTERN.sub("", text)

    # Check for SQL injection patterns
    if _SQL_INJECTION_PATTERN.search(text):
        logger.warning("Rejected message with SQL injection pattern")
        return "", "Invalid message content"

    # Normalize whitespace
    text = " ".join(text.split())

    return text, None


def sanitize_language_code(code: Optional[str], allowed: set) -> tuple[str, Optional[str]]:
    """
    Validate a language code against an allowlist.

    Args:
        code: Language code to validate
        allowed: Set of allowed language codes

    Returns:
        Tuple of (code, error_message).
    """
    if not code:
        return "en", None

    code = code.strip().lower()
    # Normalize: allow both 'en' and 'en-US' formats
    base = code.split("-")[0]

    # Check exact match first, then base language
    if code in {a.lower() for a in allowed}:
        return code, None
    if base in {a.lower().split("-")[0] for a in allowed}:
        return base, None

    logger.info("Rejected unknown language code: %s", code)
    return "", f"Unsupported language: {code}"


def sanitize_tts_text(text: Optional[str]) -> tuple[str, Optional[str]]:
    """
    Sanitize text for Text-to-Speech conversion.

    Args:
        text: Text to convert to speech

    Returns:
        Tuple of (sanitized_text, error_message).
    """
    if not text or not text.strip():
        return "", "Text cannot be empty"

    text = _HTML_TAG_PATTERN.sub("", text).strip()

    if len(text) > MAX_TTS_LENGTH:
        # Truncate instead of rejecting for TTS
        text = text[:MAX_TTS_LENGTH]
        logger.info("TTS text truncated to %d characters", MAX_TTS_LENGTH)

    return text, None

"""
Text-to-Speech endpoint using Google Cloud TTS API.
Returns base64-encoded MP3 audio with in-memory caching.
"""
import os
import base64
import hashlib
import logging
from functools import lru_cache
from flask import Blueprint, request, jsonify
from google.cloud import texttospeech

from backend.utils.sanitizer import sanitize_tts_text, sanitize_language_code, ALLOWED_TTS_LANGUAGES

logger = logging.getLogger(__name__)
tts_bp = Blueprint("tts", __name__)

# Voice configurations per language
VOICE_CONFIG = {
    "en-US": {"language_code": "en-US", "name": "en-US-Neural2-F", "gender": texttospeech.SsmlVoiceGender.FEMALE},
    "hi-IN": {"language_code": "hi-IN", "name": "hi-IN-Neural2-A", "gender": texttospeech.SsmlVoiceGender.FEMALE},
    "ta-IN": {"language_code": "ta-IN", "name": "ta-IN-Standard-A", "gender": texttospeech.SsmlVoiceGender.FEMALE},
    "es-ES": {"language_code": "es-ES", "name": "es-ES-Neural2-A", "gender": texttospeech.SsmlVoiceGender.FEMALE},
    "fr-FR": {"language_code": "fr-FR", "name": "fr-FR-Neural2-A", "gender": texttospeech.SsmlVoiceGender.FEMALE},
}

# Language code normalizer
LANG_TO_TTS = {
    "en": "en-US", "hi": "hi-IN", "ta": "ta-IN",
    "es": "es-ES", "fr": "fr-FR"
}

_tts_client = None


def _get_client() -> texttospeech.TextToSpeechClient:
    """Return a cached TTS client."""
    global _tts_client
    if _tts_client is None:
        _tts_client = texttospeech.TextToSpeechClient()
    return _tts_client


@lru_cache(maxsize=100)
def _synthesize_cached(text: str, language_code: str) -> str:
    """
    Synthesize speech and return base64-encoded audio.
    Uses LRU cache to avoid repeat API calls for identical inputs.

    Args:
        text: Text to synthesize
        language_code: BCP-47 language code (e.g., 'en-US')

    Returns:
        Base64-encoded MP3 audio string
    """
    voice_cfg = VOICE_CONFIG.get(language_code, VOICE_CONFIG["en-US"])
    client = _get_client()

    synthesis_input = texttospeech.SynthesisInput(text=text)
    voice = texttospeech.VoiceSelectionParams(
        language_code=voice_cfg["language_code"],
        name=voice_cfg["name"],
        ssml_gender=voice_cfg["gender"]
    )
    audio_config = texttospeech.AudioConfig(
        audio_encoding=texttospeech.AudioEncoding.MP3,
        speaking_rate=0.95,
        pitch=0.0
    )

    response = client.synthesize_speech(
        input=synthesis_input,
        voice=voice,
        audio_config=audio_config
    )

    return base64.b64encode(response.audio_content).decode("utf-8")


@tts_bp.route("/tts", methods=["POST"])
def text_to_speech():
    """
    Convert text to speech audio.

    Request body:
        text (str): Text to convert (max 500 chars)
        language (str): Language code (en/hi/ta/es/fr or BCP-47 variant)

    Returns:
        JSON with base64-encoded MP3 audio
    """
    data = request.get_json(silent=True) or {}

    raw_text = data.get("text", "")
    raw_language = data.get("language", "en")

    # Sanitize text
    text, text_error = sanitize_tts_text(raw_text)
    if text_error:
        return jsonify({"error": text_error}), 400

    # Normalize language code to BCP-47
    base_lang = raw_language.split("-")[0].lower()
    language_code = LANG_TO_TTS.get(base_lang, "en-US")

    logger.info("TTS request: lang=%s, text_len=%d", language_code, len(text))

    try:
        audio_b64 = _synthesize_cached(text, language_code)
        return jsonify({
            "audio": audio_b64,
            "format": "mp3",
            "language": language_code
        })

    except Exception as exc:
        logger.error("TTS error: %s", exc)
        return jsonify({"error": "Text-to-speech service temporarily unavailable"}), 503

"""
Translation endpoint using Google Cloud Translate API.
Supports batch translation with caching.
"""
import os
import logging
from flask import Blueprint, request, jsonify, current_app
from google.cloud import translate_v2 as translate

from backend.utils.sanitizer import sanitize_language_code, ALLOWED_LANGUAGES

logger = logging.getLogger(__name__)
translate_bp = Blueprint("translate", __name__)

# Singleton client
_translate_client = None


def _get_client() -> translate.Client:
    """Return a cached Google Translate client."""
    global _translate_client
    if _translate_client is None:
        _translate_client = translate.Client()
    return _translate_client


@translate_bp.route("/translate", methods=["POST"])
def translate_texts():
    """
    Batch translate an array of strings to a target language.

    Request body:
        texts (list[str]): Strings to translate
        targetLanguage (str): Target language code (en/hi/ta/es/fr)

    Returns:
        JSON with translations list
    """
    data = request.get_json(silent=True) or {}

    texts = data.get("texts", [])
    target_lang = data.get("targetLanguage", "en")

    # Validate inputs
    if not isinstance(texts, list) or not texts:
        return jsonify({"error": "texts must be a non-empty array"}), 400

    # Validate all texts are strings
    texts = [str(t)[:2000] for t in texts if t]

    target_lang, lang_error = sanitize_language_code(target_lang, ALLOWED_LANGUAGES)
    if lang_error:
        return jsonify({"error": lang_error}), 400

    # Return originals for English (no-op)
    if target_lang == "en":
        return jsonify({"translations": texts, "language": "en"})

    # Build cache key
    cache_key = f"trans_{target_lang}_{hash(tuple(texts))}"
    cache = getattr(current_app, "cache", None)
    if cache:
        cached = cache.get(cache_key)
        if cached:
            logger.info("Translation cache hit for lang=%s", target_lang)
            return jsonify({"translations": cached, "language": target_lang})

    try:
        client = _get_client()
        # Batch translate
        results = client.translate(texts, target_language=target_lang)
        translations = [r["translatedText"] for r in results]

        # Cache result
        if cache:
            cache.set(cache_key, translations)

        logger.info("Translated %d strings to %s", len(texts), target_lang)
        return jsonify({"translations": translations, "language": target_lang})

    except Exception as exc:
        logger.error("Translation error: %s", exc)
        # Graceful fallback — return originals
        return jsonify({"translations": texts, "language": "en", "fallback": True})

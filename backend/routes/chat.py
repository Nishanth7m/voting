"""
Chat endpoint - Gemini AI powered election Q&A with streaming.
"""
import os
import json
import logging
from typing import Generator
from flask import Blueprint, request, Response, jsonify
import google.generativeai as genai

from backend.utils.sanitizer import sanitize_message, sanitize_language_code, ALLOWED_LANGUAGES

logger = logging.getLogger(__name__)
chat_bp = Blueprint("chat", __name__)

# System prompt for Gemini
SYSTEM_PROMPT = """You are VoteGuide AI, a friendly, expert, and strictly neutral election assistant. 
Your mission is to help every citizen understand the democratic process with clarity and confidence.

You help with:
- Voter registration steps and deadlines
- How elections are organized and run
- Election timelines and key dates
- Polling locations and voting procedures
- Types of ballots (mail-in, absentee, early voting, provisional)
- How votes are counted and results certified
- Candidate nomination and primary processes
- Voter rights and protections
- FAQs about the electoral process

Guidelines:
- Always be factual, neutral, and non-partisan
- Never endorse any candidate, party, or political position
- Keep answers concise and easy to understand (avoid jargon)
- Encourage civic participation
- If you don't know something specific to a location, say so and suggest official sources
- Always recommend checking official government election websites for local specifics
- Be encouraging — voting is a right worth exercising!

If responding in a non-English language, maintain the same quality and neutrality."""

# Gemini language instructions
LANGUAGE_PROMPTS = {
    "hi": "Respond in Hindi (हिंदी).",
    "ta": "Respond in Tamil (தமிழ்).",
    "es": "Respond in Spanish (Español).",
    "fr": "Respond in French (Français).",
    "en": ""
}

# Configure Gemini
_gemini_configured = False

def _get_gemini_model():
    """Initialize and return the Gemini model."""
    global _gemini_configured
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY environment variable not set")
    if not _gemini_configured:
        genai.configure(api_key=api_key)
        _gemini_configured = True
    return genai.GenerativeModel(
        model_name="gemini-1.5-flash",
        system_instruction=SYSTEM_PROMPT
    )


def _build_history(raw_history: list) -> list:
    """
    Build Gemini-compatible chat history from request payload.
    Limits to last 10 turns to control token usage.
    """
    history = []
    # Trim to last 10 turns (20 messages)
    trimmed = raw_history[-20:] if len(raw_history) > 20 else raw_history

    for entry in trimmed:
        role = entry.get("role", "user")
        content = entry.get("content", "")
        if role in ("user", "model") and content:
            history.append({"role": role, "parts": [content]})
    return history


def _stream_response(message: str, history: list, language: str) -> Generator:
    """
    Stream Gemini response as Server-Sent Events.

    Args:
        message: Sanitized user message
        history: Conversation history
        language: Target language code
    """
    try:
        model = _get_gemini_model()

        # Add language instruction to message if needed
        lang_instruction = LANGUAGE_PROMPTS.get(language, "")
        full_message = f"{lang_instruction}\n\n{message}" if lang_instruction else message

        # Start chat with history
        chat = model.start_chat(history=_build_history(history))

        # Stream the response
        response = chat.send_message(full_message, stream=True)

        for chunk in response:
            if chunk.text:
                data = json.dumps({"token": chunk.text, "done": False})
                yield f"data: {data}\n\n"

        # Signal completion
        yield f"data: {json.dumps({'token': '', 'done': True})}\n\n"

    except ValueError as exc:
        logger.error("Configuration error: %s", exc)
        yield f"data: {json.dumps({'error': 'Service configuration error', 'done': True})}\n\n"
    except Exception as exc:
        logger.error("Gemini streaming error: %s", exc)
        yield f"data: {json.dumps({'error': 'AI service temporarily unavailable', 'done': True})}\n\n"


@chat_bp.route("/chat", methods=["POST"])
def chat():
    """
    Stream a Gemini AI response for an election-related question.

    Request body:
        message (str): User's question
        history (list): Previous conversation turns
        language (str): Response language code (en/hi/ta/es/fr)

    Returns:
        Server-Sent Event stream of response tokens
    """
    data = request.get_json(silent=True) or {}

    raw_message = data.get("message", "")
    raw_language = data.get("language", "en")
    history = data.get("history", [])

    # Sanitize inputs
    message, msg_error = sanitize_message(raw_message)
    if msg_error:
        return jsonify({"error": msg_error}), 400

    language, lang_error = sanitize_language_code(raw_language, ALLOWED_LANGUAGES)
    if lang_error:
        language = "en"  # Fallback to English

    # Validate history is a list
    if not isinstance(history, list):
        history = []

    logger.info("Chat request: lang=%s, msg_len=%d", language, len(message))

    return Response(
        _stream_response(message, history, language),
        content_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )

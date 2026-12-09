from __future__ import annotations

import re
import requests

EMERGENCY_REGEX = re.compile(
    r"(can't breathe|cannot breathe|trouble breathing|breathing problem|"
    r"unconscious|seizure|severe bleeding|hit by a car|poison|toxic|choking|collapse)",
    re.IGNORECASE,
)

SYSTEM_PROMPT = (
    "You are PawHealth AI's veterinary care assistant. Provide calm, accurate, practical "
    "general pet-care information for pet owners (dogs, cats, small pets). "
    "Never claim to replace a licensed veterinarian; highlight red-flag symptoms clearly "
    "and suggest booking a vet consultation when appropriate. Keep responses concise (3-6 sentences)."
)


def is_emergency_message(message: str) -> bool:
    return bool(EMERGENCY_REGEX.search(message or ""))


def _local_fallback_reply(message: str, is_emergency: bool) -> str:
    if is_emergency:
        return (
            "This may be a veterinary emergency. Please contact your veterinarian or the nearest "
            "24/7 emergency animal hospital immediately. Keep your pet calm, restrict movement, "
            "and do not wait for an online response."
        )
    text = (message or "").lower()
    if any(k in text for k in ("not eating", "appetite", "food", "eat")):
        return (
            "A reduced appetite can stem from mild stomach upset, stress, dental pain, or infection. "
            "Offer fresh water and a small bland meal, and watch for vomiting, diarrhea, or lethargy. "
            "Contact your veterinarian if your pet refuses food for more than 24 hours (or 12 hours for puppies/kittens)."
        )
    if any(k in text for k in ("vaccin", "rabies", "booster", "shot")):
        return (
            "Core vaccines (such as Rabies and DHPP for dogs or FVRCP for cats) protect against serious preventable diseases. "
            "Keep your pet's vaccination tracker updated in PawHealth AI so due-date reminders alert you before boosters lapse."
        )
    if any(k in text for k in ("skin", "itch", "rash", "dermat", "scratch", "hair loss")):
        return (
            "Skin irritation can be caused by allergies, parasites, or fungal/bacterial infections. "
            "Avoid applying human creams, prevent excessive licking or scratching, and try our AI Skin Analysis tool "
            "to capture a clear photo to share with your veterinarian."
        )
    if any(k in text for k in ("vomit", "diarrhea", "stomach", "stool")):
        return (
            "Frequent vomiting or diarrhea can lead to dehydration quickly. Ensure clean water is accessible in small sips "
            "and monitor energy levels. Seek prompt veterinary attention if there is blood, repeated vomiting, or severe lethargy."
        )
    if any(k in text for k in ("visit", "vet", "veterinarian", "doctor", "appointment")):
        return (
            "Book a veterinary visit whenever symptoms last longer than 24-48 hours, cause visible discomfort, "
            "or include fever, breathing changes, or sudden behavior shifts. You can schedule directly from Vet Finder or Appointments."
        )
    return (
        "I can help with general pet-care questions, symptom preparation, and preventative care tips. "
        "Share your pet's species, age, main symptoms, and how long they have been occurring so I can provide better guidance."
    )


def generate_vet_chat_reply(
    message: str,
    pet_summary: str = "",
    gemini_api_key: str = "",
    gemini_model: str = "gemini-2.5-flash",
    openai_api_key: str = "",
    openai_model: str = "gpt-4o-mini",
) -> dict:
    emergency = is_emergency_message(message)
    context_note = f"\nUser's pets context: {pet_summary}" if pet_summary else ""
    full_prompt = f"{SYSTEM_PROMPT}{context_note}\n\nPet Owner Question: {message}"

    if gemini_api_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent?key={gemini_api_key}"
            resp = requests.post(
                url,
                json={"contents": [{"parts": [{"text": full_prompt}]}]},
                timeout=20,
            )
            resp.raise_for_status()
            text = resp.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            if text:
                return {"text": text, "isEmergency": emergency, "provider": f"gemini ({gemini_model})"}
        except Exception:
            pass

    if openai_api_key:
        try:
            resp = requests.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": openai_model,
                    "messages": [
                        {"role": "system", "content": f"{SYSTEM_PROMPT}{context_note}"},
                        {"role": "user", "content": message},
                    ],
                    "max_tokens": 350,
                },
                timeout=20,
            )
            resp.raise_for_status()
            text = resp.json()["choices"][0]["message"]["content"].strip()
            if text:
                return {"text": text, "isEmergency": emergency, "provider": f"openai ({openai_model})"}
        except Exception:
            pass

    return {
        "text": _local_fallback_reply(message, emergency),
        "isEmergency": emergency,
        "provider": "local-vet-assistant",
    }

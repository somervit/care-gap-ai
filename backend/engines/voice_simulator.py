from __future__ import annotations
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import Patient, OutreachAttempt, OutreachChannel, OutreachOutcome
from engines.scheduler import get_available_slots
import random
import time


# Simulated patient response patterns
PATIENT_PERSONAS = {
    "cooperative": {
        "weight": 0.45,
        "responses": {
            "greeting": "Hi, yes this is {name}.",
            "scheduling": "Oh yes, I've been meaning to schedule that. What times do you have?",
            "offer_time": "That works for me!",
            "confirm": "Yes, please schedule that. Thank you for calling!",
            "goodbye": "Thank you so much, goodbye!",
        },
        "outcome": OutreachOutcome.SCHEDULED,
    },
    "hesitant": {
        "weight": 0.25,
        "responses": {
            "greeting": "Yes, who is this?",
            "scheduling": "I don't know... I've been really busy lately.",
            "reassure": "Well, I guess it has been a while since my last one...",
            "offer_time": "Hmm, let me check... okay, I think that could work.",
            "confirm": "Alright, go ahead and book it.",
            "goodbye": "Okay, thanks.",
        },
        "outcome": OutreachOutcome.SCHEDULED,
    },
    "callback": {
        "weight": 0.15,
        "responses": {
            "greeting": "Hi, I'm actually in the middle of something.",
            "offer_callback": "Yes, could you call me back tomorrow afternoon?",
            "confirm_callback": "Perfect, talk to you then.",
        },
        "outcome": OutreachOutcome.CALLBACK_REQUESTED,
    },
    "voicemail": {
        "weight": 0.15,
        "responses": {},
        "outcome": OutreachOutcome.VOICEMAIL,
    },
}

EPDS_PERSONAS = {
    "receptive": {
        "weight": 0.50,
        "responses": {
            "greeting": "Hi, yes this is {name}.",
            "checkin": "I've been... honestly, it's been really hard. I'm glad you called.",
            "acknowledge": "Yes, I know I need to talk to someone. I've been thinking about it.",
            "offer_appointment": "Yes, I'd like to set something up. Sooner is better.",
            "confirm": "Thank you for checking on me. I really appreciate it.",
            "resources": "Yes, please send me that information. Thank you.",
            "goodbye": "Thank you so much for calling. It means a lot.",
        },
        "outcome": OutreachOutcome.SCHEDULED,
    },
    "reluctant": {
        "weight": 0.30,
        "responses": {
            "greeting": "Yes, hi.",
            "checkin": "I'm fine, really. Just tired.",
            "gentle_probe": "Well... I guess some days are harder than others.",
            "normalize": "Really? Other moms feel this way too?",
            "offer_appointment": "I... I'm not sure. What would that involve?",
            "explain": "Okay. I guess it couldn't hurt to try once.",
            "confirm": "Alright. Let's do it.",
            "goodbye": "Thank you.",
        },
        "outcome": OutreachOutcome.SCHEDULED,
    },
    "declined": {
        "weight": 0.20,
        "responses": {
            "greeting": "Yes?",
            "checkin": "I'm fine. I don't need any help.",
            "gentle_probe": "Look, I appreciate the call but I really don't want to talk about this.",
            "respect": "Thank you, I understand. Maybe later.",
            "leave_open": "Okay, I'll keep the number.",
        },
        "outcome": OutreachOutcome.DECLINED,
    },
}


def simulate_mammogram_call(db: Session, patient_id: int) -> dict:
    """Simulate an AI voice call for mammogram scheduling."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return {"error": "Patient not found"}

    # Select persona
    persona = _select_persona(PATIENT_PERSONAS)
    persona_data = PATIENT_PERSONAS[persona]
    transcript = []

    if persona == "voicemail":
        transcript = _generate_voicemail_transcript(patient, "mammogram")
        outcome = OutreachOutcome.VOICEMAIL
    else:
        slots = get_available_slots("mammogram")
        slot = slots[0] if slots else {"display_time": "Monday, February 15 at 10:00 AM", "provider": "Dr. Sarah Chen", "location": "Women's Health Center"}

        if persona == "cooperative":
            transcript = [
                {"speaker": "AI", "text": f"Hello, may I speak with {patient.full_name}? This is Sarah from Women's Health Partners calling about your preventive care."},
                {"speaker": "Patient", "text": persona_data["responses"]["greeting"].format(name=patient.first_name)},
                {"speaker": "AI", "text": f"Hi {patient.first_name}! I'm calling because our records show it's been a while since your last mammogram. Regular mammograms are one of the most important things you can do for your breast health. I'd love to help you get scheduled."},
                {"speaker": "Patient", "text": persona_data["responses"]["scheduling"]},
                {"speaker": "AI", "text": f"I have a few openings this week. How about {slot['display_time']} with {slot['provider']} at {slot['location']}?"},
                {"speaker": "Patient", "text": persona_data["responses"]["offer_time"]},
                {"speaker": "AI", "text": f"Wonderful! I've got you scheduled for {slot['display_time']}. You'll receive a confirmation text shortly with all the details. Is there anything else I can help with?"},
                {"speaker": "Patient", "text": persona_data["responses"]["confirm"]},
                {"speaker": "AI", "text": f"Thank you, {patient.first_name}! Take care and we'll see you soon. Goodbye!"},
                {"speaker": "Patient", "text": persona_data["responses"]["goodbye"]},
            ]
        elif persona == "hesitant":
            transcript = [
                {"speaker": "AI", "text": f"Hello, may I speak with {patient.full_name}? This is Sarah from Women's Health Partners."},
                {"speaker": "Patient", "text": persona_data["responses"]["greeting"]},
                {"speaker": "AI", "text": f"Hi {patient.first_name}, I'm calling from your healthcare provider's office. I wanted to reach out because we noticed you're due for your annual mammogram. It's such an important screening for catching any issues early."},
                {"speaker": "Patient", "text": persona_data["responses"]["scheduling"]},
                {"speaker": "AI", "text": "I completely understand — life gets busy! That's exactly why I'm calling, to make it easy for you. The screening itself only takes about 20 minutes, and catching things early makes all the difference. We have some really convenient times available."},
                {"speaker": "Patient", "text": persona_data["responses"]["reassure"]},
                {"speaker": "AI", "text": f"Absolutely. How about {slot['display_time']}? It's with {slot['provider']} at {slot['location']} — very easy to get to."},
                {"speaker": "Patient", "text": persona_data["responses"]["offer_time"]},
                {"speaker": "AI", "text": f"I'll get you booked for {slot['display_time']}. You'll get a text confirmation with all the details and what to expect. You're doing a great thing for your health!"},
                {"speaker": "Patient", "text": persona_data["responses"]["confirm"]},
                {"speaker": "AI", "text": f"Thank you, {patient.first_name}! We look forward to seeing you. Have a great day!"},
                {"speaker": "Patient", "text": persona_data["responses"]["goodbye"]},
            ]
        elif persona == "callback":
            transcript = [
                {"speaker": "AI", "text": f"Hello, may I speak with {patient.full_name}? This is Sarah from Women's Health Partners calling about your preventive care."},
                {"speaker": "Patient", "text": persona_data["responses"]["greeting"]},
                {"speaker": "AI", "text": "No problem at all! Would it be better if I called you back at a more convenient time?"},
                {"speaker": "Patient", "text": persona_data["responses"]["offer_callback"]},
                {"speaker": "AI", "text": "Absolutely, I'll call you back tomorrow afternoon. Talk to you then!"},
                {"speaker": "Patient", "text": persona_data["responses"]["confirm_callback"]},
            ]

        outcome = persona_data["outcome"]

    # Record the outreach attempt
    attempt = OutreachAttempt(
        patient_id=patient_id,
        channel=OutreachChannel.VOICE,
        outreach_type="mammogram_recall",
        outcome=outcome,
        transcript=_format_transcript(transcript),
        duration_seconds=len(transcript) * 8 + random.randint(5, 15),
    )
    db.add(attempt)
    db.commit()

    return {
        "patient_id": patient_id,
        "patient_name": patient.full_name,
        "call_type": "mammogram_recall",
        "persona": persona,
        "outcome": outcome,
        "transcript": transcript,
        "duration_seconds": attempt.duration_seconds,
        "timestamp": datetime.utcnow().isoformat(),
    }


def simulate_epds_followup_call(db: Session, patient_id: int) -> dict:
    """Simulate an AI voice call for EPDS follow-up / behavioral health connection."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return {"error": "Patient not found"}

    persona = _select_persona(EPDS_PERSONAS)
    persona_data = EPDS_PERSONAS[persona]
    transcript = []

    slots = get_available_slots("behavioral_health")
    slot = slots[0] if slots else {"display_time": "Wednesday, February 17 at 2:00 PM", "provider": "Dr. Jennifer Walsh, PsyD", "location": "Behavioral Health - Main Campus"}

    if persona == "receptive":
        transcript = [
            {"speaker": "AI", "text": f"Hello, may I speak with {patient.full_name}? This is Maria from Women's Health Partners. I'm calling to check in with you after your recent visit."},
            {"speaker": "Patient", "text": persona_data["responses"]["greeting"].format(name=patient.first_name)},
            {"speaker": "AI", "text": f"Hi {patient.first_name}. First, congratulations on your pregnancy! I wanted to follow up because during your last visit, your screening indicated you might be going through a tough time. How have you been feeling?"},
            {"speaker": "Patient", "text": persona_data["responses"]["checkin"]},
            {"speaker": "AI", "text": "Thank you for sharing that with me. What you're feeling is more common than you might think, and there's no shame in it. We have wonderful behavioral health specialists who work specifically with expectant mothers. Would you be interested in speaking with someone?"},
            {"speaker": "Patient", "text": persona_data["responses"]["acknowledge"]},
            {"speaker": "AI", "text": f"That's wonderful. I have an opening with {slot['provider']} on {slot['display_time']}. She specializes in perinatal mental health and is really lovely. Would that work for you?"},
            {"speaker": "Patient", "text": persona_data["responses"]["offer_appointment"]},
            {"speaker": "AI", "text": f"I've booked you with {slot['provider']} for {slot['display_time']} at {slot['location']}. I'll also text you some resources and a crisis line number, just in case you ever need someone to talk to right away."},
            {"speaker": "Patient", "text": persona_data["responses"]["resources"]},
            {"speaker": "AI", "text": f"Of course, {patient.first_name}. We'll also check in with you in two weeks to see how things are going. You're not alone in this, and asking for help is a sign of strength. Take care!"},
            {"speaker": "Patient", "text": persona_data["responses"]["goodbye"]},
        ]
    elif persona == "reluctant":
        transcript = [
            {"speaker": "AI", "text": f"Hello, may I speak with {patient.full_name}? This is Maria from Women's Health Partners, calling to check in after your recent visit."},
            {"speaker": "Patient", "text": persona_data["responses"]["greeting"]},
            {"speaker": "AI", "text": f"Hi {patient.first_name}. I just wanted to see how you've been doing since your last appointment. How are things going?"},
            {"speaker": "Patient", "text": persona_data["responses"]["checkin"]},
            {"speaker": "AI", "text": "I hear you. Being tired is so normal during pregnancy. Sometimes though, it can be more than just tiredness. Has anything else been weighing on you?"},
            {"speaker": "Patient", "text": persona_data["responses"]["gentle_probe"]},
            {"speaker": "AI", "text": "Absolutely. So many new and expectant mothers experience this. In fact, about 1 in 5 women go through similar feelings during pregnancy. That's exactly why we have support available — you don't have to figure it out alone."},
            {"speaker": "Patient", "text": persona_data["responses"]["normalize"]},
            {"speaker": "AI", "text": f"Yes, it's very common. We have a wonderful specialist, {slot['provider']}, who works specifically with moms going through exactly this. It's a safe, confidential conversation — just like talking to a friend who really understands. Would you be open to trying one session?"},
            {"speaker": "Patient", "text": persona_data["responses"]["offer_appointment"]},
            {"speaker": "AI", "text": "It's a confidential one-on-one conversation where you can talk about whatever's on your mind. There's no judgment, and many moms say they feel so much better just having someone to talk to."},
            {"speaker": "Patient", "text": persona_data["responses"]["explain"]},
            {"speaker": "AI", "text": f"Wonderful! I'll book you for {slot['display_time']} with {slot['provider']}. I'll send a text with all the details. And I'll check in with you in a couple of weeks to see how you're feeling."},
            {"speaker": "Patient", "text": persona_data["responses"]["confirm"]},
            {"speaker": "AI", "text": f"You're doing great, {patient.first_name}. Take care and don't hesitate to call us if you need anything before then."},
            {"speaker": "Patient", "text": persona_data["responses"]["goodbye"]},
        ]
    elif persona == "declined":
        transcript = [
            {"speaker": "AI", "text": f"Hello, may I speak with {patient.full_name}? This is Maria from Women's Health Partners, calling to check in."},
            {"speaker": "Patient", "text": persona_data["responses"]["greeting"]},
            {"speaker": "AI", "text": f"Hi {patient.first_name}. I'm just following up from your recent visit to see how you've been feeling."},
            {"speaker": "Patient", "text": persona_data["responses"]["checkin"]},
            {"speaker": "AI", "text": "I'm glad to hear that. I just want you to know that if you ever do want to talk to someone, we have wonderful specialists available. No pressure at all."},
            {"speaker": "Patient", "text": persona_data["responses"]["gentle_probe"]},
            {"speaker": "AI", "text": "Of course, I completely respect that. I'll send you a text with some resources and our direct number, just so you have it if you ever change your mind. Is that okay?"},
            {"speaker": "Patient", "text": persona_data["responses"]["respect"]},
            {"speaker": "AI", "text": f"Thank you, {patient.first_name}. Please don't hesitate to reach out anytime. We're here for you. Take care!"},
            {"speaker": "Patient", "text": persona_data["responses"]["leave_open"]},
        ]

    outcome = persona_data["outcome"]

    attempt = OutreachAttempt(
        patient_id=patient_id,
        channel=OutreachChannel.VOICE,
        outreach_type="epds_followup",
        outcome=outcome,
        transcript=_format_transcript(transcript),
        duration_seconds=len(transcript) * 10 + random.randint(10, 30),
    )
    db.add(attempt)
    db.commit()

    return {
        "patient_id": patient_id,
        "patient_name": patient.full_name,
        "call_type": "epds_followup",
        "persona": persona,
        "outcome": outcome,
        "transcript": transcript,
        "duration_seconds": attempt.duration_seconds,
        "timestamp": datetime.utcnow().isoformat(),
    }


def _select_persona(personas: dict) -> str:
    """Weighted random selection of patient persona."""
    names = list(personas.keys())
    weights = [personas[n]["weight"] for n in names]
    return random.choices(names, weights=weights, k=1)[0]


def _generate_voicemail_transcript(patient: Patient, call_type: str) -> list[dict]:
    """Generate a voicemail message."""
    if call_type == "mammogram":
        return [
            {"speaker": "System", "text": "[Call connected to voicemail]"},
            {"speaker": "AI", "text": f"Hello {patient.full_name}, this is Sarah from Women's Health Partners. I'm calling because you're due for your annual mammogram — an important screening for your breast health. Please call us back at 555-CARE to schedule at your convenience. We have flexible times available. Thank you and have a great day!"},
            {"speaker": "System", "text": "[Voicemail recorded. SMS follow-up queued.]"},
        ]
    return [
        {"speaker": "System", "text": "[Call connected to voicemail]"},
        {"speaker": "AI", "text": f"Hello {patient.full_name}, this is Maria from Women's Health Partners. I was calling to check in with you after your recent visit. Please call us back at 555-CARE when you have a chance — we're here to support you. Thank you!"},
        {"speaker": "System", "text": "[Voicemail recorded. Follow-up call scheduled for +48 hours.]"},
    ]


def _format_transcript(transcript: list[dict]) -> str:
    """Format transcript for storage."""
    return "\n".join(f"[{t['speaker']}]: {t['text']}" for t in transcript)

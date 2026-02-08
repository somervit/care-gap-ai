from __future__ import annotations
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import Patient, Appointment, CareStatus
import random


# Available time slots (simulated)
PROVIDERS = [
    {"name": "Dr. Sarah Chen", "location": "Women's Health Center - Main Campus"},
    {"name": "Dr. Maria Rodriguez", "location": "Women's Health Center - East"},
    {"name": "Dr. Lisa Thompson", "location": "Women's Health Center - West"},
    {"name": "Dr. Priya Patel", "location": "Imaging Center - Downtown"},
]

BH_PROVIDERS = [
    {"name": "Dr. Jennifer Walsh, PsyD", "location": "Behavioral Health - Main Campus"},
    {"name": "Dr. Amanda Foster, LCSW", "location": "Telehealth"},
    {"name": "Dr. Rachel Kim, PMHNP", "location": "Behavioral Health - East"},
]


def get_available_slots(appointment_type: str, start_date: datetime = None) -> list[dict]:
    """Generate available appointment slots for the next 2 weeks."""
    if start_date is None:
        start_date = datetime.utcnow() + timedelta(days=1)

    providers = BH_PROVIDERS if appointment_type == "behavioral_health" else PROVIDERS
    slots = []

    for day_offset in range(14):
        date = start_date + timedelta(days=day_offset)
        if date.weekday() >= 5:  # Skip weekends
            continue

        for hour in [9, 10, 11, 13, 14, 15, 16]:
            provider = random.choice(providers)
            slot_time = date.replace(hour=hour, minute=0, second=0, microsecond=0)

            # Simulate some slots being taken
            if random.random() > 0.3:
                slots.append({
                    "datetime": slot_time.isoformat(),
                    "display_time": slot_time.strftime("%A, %B %d at %I:%M %p"),
                    "provider": provider["name"],
                    "location": provider["location"],
                    "appointment_type": appointment_type,
                })

    return slots[:20]  # Return up to 20 slots


def schedule_appointment(
    db: Session,
    patient_id: int,
    appointment_type: str,
    scheduled_date: datetime,
    provider: str = None,
    location: str = None,
) -> dict:
    """Schedule an appointment for a patient."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return {"error": "Patient not found"}

    if not provider:
        providers = BH_PROVIDERS if appointment_type == "behavioral_health" else PROVIDERS
        selected = random.choice(providers)
        provider = selected["name"]
        location = selected["location"]

    appointment = Appointment(
        patient_id=patient_id,
        appointment_type=appointment_type,
        scheduled_date=scheduled_date,
        provider=provider,
        location=location,
        status="scheduled",
    )
    db.add(appointment)

    # Update patient care status
    if appointment_type == "mammogram":
        patient.mammogram_care_status = CareStatus.SCHEDULED
    elif appointment_type == "annual_exam":
        patient.annual_exam_care_status = CareStatus.SCHEDULED
    elif appointment_type == "behavioral_health":
        patient.intervention_status = "referred"

    db.commit()

    return {
        "appointment_id": appointment.id,
        "patient_name": patient.full_name,
        "appointment_type": appointment_type,
        "scheduled_date": scheduled_date.isoformat(),
        "display_time": scheduled_date.strftime("%A, %B %d at %I:%M %p"),
        "provider": provider,
        "location": location,
        "status": "scheduled",
    }


def get_patient_appointments(db: Session, patient_id: int) -> list[dict]:
    """Get all appointments for a patient."""
    appointments = db.query(Appointment).filter(
        Appointment.patient_id == patient_id
    ).order_by(Appointment.scheduled_date.desc()).all()

    return [{
        "id": a.id,
        "appointment_type": a.appointment_type,
        "scheduled_date": a.scheduled_date.isoformat(),
        "display_time": a.scheduled_date.strftime("%A, %B %d at %I:%M %p"),
        "status": a.status,
        "provider": a.provider,
        "location": a.location,
    } for a in appointments]

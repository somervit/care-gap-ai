from __future__ import annotations
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import Patient, OutreachAttempt, Campaign, CareStatus, OutreachChannel, OutreachOutcome
import random


# Outreach cadence rules
CADENCE_RULES = [
    {"day": 1, "channel": OutreachChannel.SMS, "message": "initial_reminder"},
    {"day": 3, "channel": OutreachChannel.VOICE, "message": "ai_call"},
    {"day": 7, "channel": OutreachChannel.SMS, "message": "follow_up_sms"},
    {"day": 7, "channel": OutreachChannel.EMAIL, "message": "follow_up_email"},
    {"day": 14, "channel": OutreachChannel.VOICE, "message": "second_call"},
    {"day": 21, "channel": OutreachChannel.HUMAN_ESCALATION, "message": "escalate_to_staff"},
]


def run_recall_campaign(db: Session, campaign_type: str, patient_ids: list[int] | None = None) -> dict:
    """Launch or continue a recall campaign for patients with care gaps."""

    # Create campaign
    campaign = Campaign(
        name=f"{campaign_type.replace('_', ' ').title()} - {datetime.utcnow().strftime('%Y-%m-%d')}",
        campaign_type=campaign_type,
        status="active",
    )
    db.add(campaign)
    db.flush()

    # Get patients with gaps
    if patient_ids:
        patients = db.query(Patient).filter(Patient.id.in_(patient_ids)).all()
    else:
        if campaign_type == "mammogram_recall":
            cutoff = datetime.utcnow() - timedelta(days=365)
            patients = db.query(Patient).filter(
                (Patient.last_mammogram < cutoff) | (Patient.last_mammogram.is_(None)),
                Patient.mammogram_care_status.in_([
                    CareStatus.GAP_IDENTIFIED, CareStatus.COMPLIANT
                ])
            ).all()
        elif campaign_type == "annual_exam_recall":
            cutoff = datetime.utcnow() - timedelta(days=365)
            patients = db.query(Patient).filter(
                (Patient.last_annual_exam < cutoff) | (Patient.last_annual_exam.is_(None)),
                Patient.annual_exam_care_status.in_([
                    CareStatus.GAP_IDENTIFIED, CareStatus.COMPLIANT
                ])
            ).all()
        else:
            patients = []

    campaign.total_patients = len(patients)
    results = []

    for patient in patients:
        # Determine which cadence step to execute
        existing_attempts = db.query(OutreachAttempt).filter(
            OutreachAttempt.patient_id == patient.id,
            OutreachAttempt.outreach_type == campaign_type,
        ).count()

        step_index = min(existing_attempts, len(CADENCE_RULES) - 1)
        step = CADENCE_RULES[step_index]

        # Simulate outreach outcome
        outcome = _simulate_outreach_outcome(step["channel"])

        attempt = OutreachAttempt(
            patient_id=patient.id,
            campaign_id=campaign.id,
            channel=step["channel"],
            outreach_type=campaign_type,
            outcome=outcome,
            attempt_date=datetime.utcnow(),
            notes=f"Cadence step {step_index + 1}: {step['message']}",
        )
        db.add(attempt)

        # Update patient status based on outcome
        new_status = _get_new_status(outcome)
        if campaign_type == "mammogram_recall":
            patient.mammogram_care_status = new_status
        else:
            patient.annual_exam_care_status = new_status

        if outcome == OutreachOutcome.SCHEDULED:
            campaign.scheduled += 1
        campaign.contacted += 1

        results.append({
            "patient_id": patient.id,
            "patient_name": patient.full_name,
            "channel": step["channel"],
            "step": step_index + 1,
            "outcome": outcome,
            "new_status": new_status,
        })

    db.commit()

    return {
        "campaign_id": campaign.id,
        "campaign_name": campaign.name,
        "total_patients": campaign.total_patients,
        "contacted": campaign.contacted,
        "scheduled": campaign.scheduled,
        "results": results,
    }


def get_outreach_history(db: Session, patient_id: int) -> list[dict]:
    """Get all outreach attempts for a patient."""
    attempts = db.query(OutreachAttempt).filter(
        OutreachAttempt.patient_id == patient_id
    ).order_by(OutreachAttempt.attempt_date.desc()).all()

    return [{
        "id": a.id,
        "channel": a.channel,
        "outreach_type": a.outreach_type,
        "outcome": a.outcome,
        "attempt_date": a.attempt_date.isoformat(),
        "transcript": a.transcript,
        "notes": a.notes,
        "duration_seconds": a.duration_seconds,
    } for a in attempts]


def _simulate_outreach_outcome(channel: str) -> str:
    """Simulate realistic outreach outcomes based on channel."""
    if channel == OutreachChannel.SMS:
        return random.choice([
            OutreachOutcome.ANSWERED,
            OutreachOutcome.ANSWERED,
            OutreachOutcome.SCHEDULED,
            OutreachOutcome.NO_ANSWER,
            OutreachOutcome.NO_ANSWER,
        ])
    elif channel == OutreachChannel.VOICE:
        return random.choice([
            OutreachOutcome.ANSWERED,
            OutreachOutcome.SCHEDULED,
            OutreachOutcome.SCHEDULED,
            OutreachOutcome.VOICEMAIL,
            OutreachOutcome.DECLINED,
            OutreachOutcome.NO_ANSWER,
        ])
    elif channel == OutreachChannel.EMAIL:
        return random.choice([
            OutreachOutcome.ANSWERED,
            OutreachOutcome.NO_ANSWER,
            OutreachOutcome.NO_ANSWER,
            OutreachOutcome.NO_ANSWER,
        ])
    else:
        return OutreachOutcome.ANSWERED


def _get_new_status(outcome: str) -> str:
    """Map outreach outcome to patient care status."""
    mapping = {
        OutreachOutcome.SCHEDULED: CareStatus.SCHEDULED,
        OutreachOutcome.ANSWERED: CareStatus.CONTACTED,
        OutreachOutcome.VOICEMAIL: CareStatus.OUTREACH_PENDING,
        OutreachOutcome.NO_ANSWER: CareStatus.OUTREACH_PENDING,
        OutreachOutcome.DECLINED: CareStatus.DECLINED,
        OutreachOutcome.CALLBACK_REQUESTED: CareStatus.CONTACTED,
    }
    return mapping.get(outcome, CareStatus.OUTREACH_PENDING)

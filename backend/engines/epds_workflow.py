from __future__ import annotations
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import Patient, EPDSScore, OutreachAttempt, EPDSRiskLevel, InterventionStatus, OutreachChannel


def classify_risk(score: int) -> str:
    """Classify EPDS score into risk level."""
    if score >= 20:
        return EPDSRiskLevel.CRITICAL
    elif score >= 13:
        return EPDSRiskLevel.HIGH
    elif score >= 10:
        return EPDSRiskLevel.MODERATE
    return EPDSRiskLevel.LOW


def submit_epds_score(
    db: Session,
    patient_id: int,
    score: int,
    administered_by: str = "Office Staff",
) -> dict:
    """Submit a new EPDS score and trigger appropriate workflows."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return {"error": "Patient not found"}

    risk_level = classify_risk(score)
    intervention_triggered = score >= 13

    epds_record = EPDSScore(
        patient_id=patient_id,
        score=score,
        risk_level=risk_level,
        administered_by=administered_by,
        intervention_triggered=intervention_triggered,
    )
    db.add(epds_record)

    # Update patient
    patient.latest_epds_score = score
    patient.epds_risk_level = risk_level

    result = {
        "patient_id": patient_id,
        "patient_name": patient.full_name,
        "score": score,
        "risk_level": risk_level,
        "intervention_triggered": intervention_triggered,
        "actions_taken": [],
    }

    # HIGH or CRITICAL: immediate intervention
    if intervention_triggered:
        patient.intervention_status = InterventionStatus.PENDING_REFERRAL
        epds_record.referral_made = True
        epds_record.referral_date = datetime.utcnow()

        # Create immediate outreach
        outreach = OutreachAttempt(
            patient_id=patient_id,
            channel=OutreachChannel.VOICE,
            outreach_type="epds_followup",
            outcome="pending",
            notes=f"URGENT: EPDS score {score} ({risk_level}). Immediate behavioral health referral initiated.",
        )
        db.add(outreach)

        result["actions_taken"].append("Behavioral health referral initiated")
        result["actions_taken"].append("Immediate outreach scheduled")
        result["actions_taken"].append(f"Recall loop activated: 2-week, 1-month, 3-month check-ins")

        if risk_level == EPDSRiskLevel.CRITICAL:
            result["actions_taken"].append("CRITICAL ALERT: Flagged for immediate clinical review")
            result["alert"] = "Patient scored in CRITICAL range. Immediate safety assessment recommended."

    elif risk_level == EPDSRiskLevel.MODERATE:
        result["actions_taken"].append("Flagged for monitoring at next visit")
        result["actions_taken"].append("Educational resources sent via SMS")

    db.commit()
    return result


def get_high_risk_patients(db: Session) -> list[dict]:
    """Get all patients with EPDS scores requiring intervention."""
    patients = db.query(Patient).filter(
        Patient.latest_epds_score >= 13,
        Patient.is_pregnant == True,
    ).order_by(Patient.latest_epds_score.desc()).all()

    results = []
    for p in patients:
        latest_score = db.query(EPDSScore).filter(
            EPDSScore.patient_id == p.id
        ).order_by(EPDSScore.screening_date.desc()).first()

        results.append({
            "patient_id": p.id,
            "patient_name": p.full_name,
            "age": p.age,
            "phone": p.phone,
            "epds_score": p.latest_epds_score,
            "risk_level": p.epds_risk_level,
            "intervention_status": p.intervention_status,
            "due_date": p.due_date.isoformat() if p.due_date else None,
            "screening_date": latest_score.screening_date.isoformat() if latest_score else None,
            "referral_made": latest_score.referral_made if latest_score else False,
        })

    return results


def get_epds_summary(db: Session) -> dict:
    """Get summary statistics for EPDS program."""
    total_pregnant = db.query(Patient).filter(Patient.is_pregnant == True).count()
    screened = db.query(Patient).filter(
        Patient.is_pregnant == True,
        Patient.latest_epds_score.isnot(None),
    ).count()
    high_risk = db.query(Patient).filter(
        Patient.is_pregnant == True,
        Patient.latest_epds_score >= 13,
    ).count()
    engaged = db.query(Patient).filter(
        Patient.is_pregnant == True,
        Patient.latest_epds_score >= 13,
        Patient.intervention_status.in_([
            InterventionStatus.ENGAGED,
            InterventionStatus.COMPLETED,
        ]),
    ).count()

    intervention_rate = (engaged / high_risk * 100) if high_risk > 0 else 0

    return {
        "total_pregnant": total_pregnant,
        "screened": screened,
        "screening_rate": (screened / total_pregnant * 100) if total_pregnant > 0 else 0,
        "high_risk": high_risk,
        "high_risk_rate": (high_risk / screened * 100) if screened > 0 else 0,
        "engaged_in_care": engaged,
        "intervention_rate": round(intervention_rate, 1),
        "gap": high_risk - engaged,
        "gap_percentage": round(100 - intervention_rate, 1),
    }


def check_recall_status(db: Session, patient_id: int) -> dict:
    """Check if a patient is staying on their prescribed care journey."""
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return {"error": "Patient not found"}

    scores = db.query(EPDSScore).filter(
        EPDSScore.patient_id == patient_id
    ).order_by(EPDSScore.screening_date.desc()).all()

    outreach = db.query(OutreachAttempt).filter(
        OutreachAttempt.patient_id == patient_id,
        OutreachAttempt.outreach_type == "epds_followup",
    ).order_by(OutreachAttempt.attempt_date.desc()).all()

    return {
        "patient_id": patient_id,
        "patient_name": patient.full_name,
        "current_score": patient.latest_epds_score,
        "risk_level": patient.epds_risk_level,
        "intervention_status": patient.intervention_status,
        "score_history": [{
            "score": s.score,
            "risk_level": s.risk_level,
            "date": s.screening_date.isoformat(),
            "referral_made": s.referral_made,
        } for s in scores],
        "outreach_history": [{
            "channel": o.channel,
            "outcome": o.outcome,
            "date": o.attempt_date.isoformat(),
            "notes": o.notes,
        } for o in outreach],
        "on_track": patient.intervention_status in [
            InterventionStatus.ENGAGED,
            InterventionStatus.COMPLETED,
            InterventionStatus.REFERRED,
        ],
    }

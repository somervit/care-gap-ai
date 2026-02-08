from __future__ import annotations
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models import Patient, CareStatus


def detect_mammogram_gaps(db: Session) -> list[dict]:
    """Scan all patients and identify those overdue for mammogram (>12 months)."""
    cutoff = datetime.utcnow() - timedelta(days=365)
    patients = db.query(Patient).filter(
        (Patient.last_mammogram < cutoff) | (Patient.last_mammogram.is_(None))
    ).all()

    gaps = []
    for patient in patients:
        days_overdue = 0
        if patient.last_mammogram:
            days_overdue = (datetime.utcnow() - patient.last_mammogram).days - 365
        else:
            days_overdue = 999  # Never had one

        risk_score = _calculate_risk_score(patient, days_overdue)

        if patient.mammogram_care_status == CareStatus.COMPLIANT:
            patient.mammogram_care_status = CareStatus.GAP_IDENTIFIED
            db.add(patient)

        gaps.append({
            "patient_id": patient.id,
            "patient_name": patient.full_name,
            "age": patient.age,
            "phone": patient.phone,
            "last_mammogram": patient.last_mammogram.isoformat() if patient.last_mammogram else None,
            "days_overdue": max(days_overdue, 0),
            "risk_score": risk_score,
            "care_status": patient.mammogram_care_status,
        })

    db.commit()
    return sorted(gaps, key=lambda x: x["risk_score"], reverse=True)


def detect_annual_exam_gaps(db: Session) -> list[dict]:
    """Scan all patients and identify those overdue for annual exam."""
    cutoff = datetime.utcnow() - timedelta(days=365)
    patients = db.query(Patient).filter(
        (Patient.last_annual_exam < cutoff) | (Patient.last_annual_exam.is_(None))
    ).all()

    gaps = []
    for patient in patients:
        days_overdue = 0
        if patient.last_annual_exam:
            days_overdue = (datetime.utcnow() - patient.last_annual_exam).days - 365
        else:
            days_overdue = 999

        if patient.annual_exam_care_status == CareStatus.COMPLIANT:
            patient.annual_exam_care_status = CareStatus.GAP_IDENTIFIED
            db.add(patient)

        gaps.append({
            "patient_id": patient.id,
            "patient_name": patient.full_name,
            "age": patient.age,
            "phone": patient.phone,
            "last_annual_exam": patient.last_annual_exam.isoformat() if patient.last_annual_exam else None,
            "days_overdue": max(days_overdue, 0),
            "care_status": patient.annual_exam_care_status,
        })

    db.commit()
    return sorted(gaps, key=lambda x: x["days_overdue"], reverse=True)


def get_all_care_gaps(db: Session) -> dict:
    """Get combined care gap summary."""
    mammogram_gaps = detect_mammogram_gaps(db)
    annual_exam_gaps = detect_annual_exam_gaps(db)

    return {
        "mammogram_gaps": mammogram_gaps,
        "mammogram_gap_count": len(mammogram_gaps),
        "annual_exam_gaps": annual_exam_gaps,
        "annual_exam_gap_count": len(annual_exam_gaps),
        "total_gaps": len(mammogram_gaps) + len(annual_exam_gaps),
    }


def _calculate_risk_score(patient: Patient, days_overdue: int) -> float:
    """Calculate priority risk score (0-100) based on patient factors."""
    score = 0.0

    # Days overdue (max 40 points)
    score += min(days_overdue / 365 * 20, 40)

    # Age factor - higher risk for older patients (max 30 points)
    age = patient.age
    if age >= 50:
        score += 30
    elif age >= 40:
        score += 20
    elif age >= 30:
        score += 10

    # Never screened bonus (20 points)
    if patient.last_mammogram is None:
        score += 20

    # Pregnancy factor (10 points)
    if patient.is_pregnant:
        score += 10

    return min(score, 100)

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Patient, CareStatus
from engines.scheduler import get_patient_appointments
from engines.recall_manager import get_outreach_history

router = APIRouter(prefix="/api/patients", tags=["patients"])


@router.get("")
def list_patients(
    filter: str = Query(None, description="Filter: care_gap, epds_high_risk, overdue, all"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(Patient)

    if filter == "care_gap":
        query = query.filter(
            (Patient.mammogram_care_status != CareStatus.COMPLIANT) |
            (Patient.annual_exam_care_status != CareStatus.COMPLIANT)
        )
    elif filter == "mammogram_overdue":
        query = query.filter(
            Patient.mammogram_care_status.in_([
                CareStatus.GAP_IDENTIFIED, CareStatus.OUTREACH_PENDING
            ])
        )
    elif filter == "epds_high_risk":
        query = query.filter(
            Patient.is_pregnant == True,
            Patient.latest_epds_score >= 13,
        )
    elif filter == "outreach_pending":
        query = query.filter(
            (Patient.mammogram_care_status == CareStatus.OUTREACH_PENDING) |
            (Patient.annual_exam_care_status == CareStatus.OUTREACH_PENDING)
        )

    total = query.count()
    patients = query.offset(offset).limit(limit).all()

    return {
        "total": total,
        "offset": offset,
        "limit": limit,
        "patients": [_patient_to_dict(p) for p in patients],
    }


@router.get("/{patient_id}")
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        return {"error": "Patient not found"}

    result = _patient_to_dict(patient)
    result["appointments"] = get_patient_appointments(db, patient_id)
    result["outreach_history"] = get_outreach_history(db, patient_id)
    return result


def _patient_to_dict(p: Patient) -> dict:
    return {
        "id": p.id,
        "first_name": p.first_name,
        "last_name": p.last_name,
        "full_name": p.full_name,
        "age": p.age,
        "date_of_birth": p.date_of_birth.isoformat(),
        "phone": p.phone,
        "email": p.email,
        "last_mammogram": p.last_mammogram.isoformat() if p.last_mammogram else None,
        "last_annual_exam": p.last_annual_exam.isoformat() if p.last_annual_exam else None,
        "mammogram_care_status": p.mammogram_care_status,
        "annual_exam_care_status": p.annual_exam_care_status,
        "is_pregnant": p.is_pregnant,
        "due_date": p.due_date.isoformat() if p.due_date else None,
        "latest_epds_score": p.latest_epds_score,
        "epds_risk_level": p.epds_risk_level,
        "intervention_status": p.intervention_status,
    }

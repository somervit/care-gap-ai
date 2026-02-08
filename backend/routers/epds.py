from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from engines.epds_workflow import submit_epds_score, get_high_risk_patients, get_epds_summary, check_recall_status
from pydantic import BaseModel

router = APIRouter(prefix="/api/epds", tags=["epds"])


class EPDSSubmission(BaseModel):
    patient_id: int
    score: int
    administered_by: str = "Office Staff"


@router.post("/score")
def submit_score(submission: EPDSSubmission, db: Session = Depends(get_db)):
    """Submit a new EPDS score and trigger workflows."""
    return submit_epds_score(db, submission.patient_id, submission.score, submission.administered_by)


@router.get("/high-risk")
def high_risk_patients(db: Session = Depends(get_db)):
    """Get all patients with high-risk EPDS scores."""
    return get_high_risk_patients(db)


@router.get("/summary")
def epds_summary(db: Session = Depends(get_db)):
    """Get EPDS program summary statistics."""
    return get_epds_summary(db)


@router.get("/recall/{patient_id}")
def recall_status(patient_id: int, db: Session = Depends(get_db)):
    """Check recall status for a specific patient."""
    return check_recall_status(db, patient_id)

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from engines.voice_simulator import simulate_mammogram_call, simulate_epds_followup_call

router = APIRouter(prefix="/api/voice", tags=["voice"])


@router.post("/simulate/{patient_id}")
def simulate_call(
    patient_id: int,
    call_type: str = "mammogram",
    db: Session = Depends(get_db),
):
    """Simulate an AI voice call with a patient."""
    if call_type == "epds":
        return simulate_epds_followup_call(db, patient_id)
    return simulate_mammogram_call(db, patient_id)

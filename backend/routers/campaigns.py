from __future__ import annotations
from typing import Optional, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Campaign
from engines.recall_manager import run_recall_campaign
from engines.care_gap_detector import get_all_care_gaps
from pydantic import BaseModel

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])


class RunCampaignRequest(BaseModel):
    campaign_type: str  # mammogram_recall, annual_exam_recall
    patient_ids: Optional[List[int]] = None


@router.post("/run")
def run_campaign(request: RunCampaignRequest, db: Session = Depends(get_db)):
    """Run a recall campaign - detect gaps and initiate outreach."""
    return run_recall_campaign(db, request.campaign_type, request.patient_ids)


@router.get("/care-gaps")
def get_care_gaps(db: Session = Depends(get_db)):
    """Get all current care gaps."""
    return get_all_care_gaps(db)


@router.get("")
def list_campaigns(db: Session = Depends(get_db)):
    """List all campaigns."""
    campaigns = db.query(Campaign).order_by(Campaign.started_at.desc()).all()
    return [{
        "id": c.id,
        "name": c.name,
        "campaign_type": c.campaign_type,
        "status": c.status,
        "total_patients": c.total_patients,
        "contacted": c.contacted,
        "scheduled": c.scheduled,
        "completed": c.completed,
        "started_at": c.started_at.isoformat(),
        "contact_rate": round(c.contacted / c.total_patients * 100, 1) if c.total_patients > 0 else 0,
        "schedule_rate": round(c.scheduled / c.total_patients * 100, 1) if c.total_patients > 0 else 0,
    } for c in campaigns]

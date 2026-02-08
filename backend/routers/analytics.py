from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import Patient, Campaign, OutreachAttempt, CareStatus, InterventionStatus
from engines.epds_workflow import get_epds_summary
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db)):
    """Main dashboard KPIs and metrics."""
    total_patients = db.query(Patient).count()

    # Mammogram metrics
    mammogram_compliant = db.query(Patient).filter(
        Patient.mammogram_care_status == CareStatus.COMPLIANT
    ).count()
    mammogram_scheduled = db.query(Patient).filter(
        Patient.mammogram_care_status == CareStatus.SCHEDULED
    ).count()
    mammogram_gap = db.query(Patient).filter(
        Patient.mammogram_care_status.in_([
            CareStatus.GAP_IDENTIFIED, CareStatus.OUTREACH_PENDING,
            CareStatus.CONTACTED, CareStatus.NO_SHOW, CareStatus.DECLINED,
        ])
    ).count()

    mammogram_compliance_rate = (mammogram_compliant / total_patients * 100) if total_patients > 0 else 0

    # Annual exam metrics
    exam_compliant = db.query(Patient).filter(
        Patient.annual_exam_care_status == CareStatus.COMPLIANT
    ).count()
    exam_gap = db.query(Patient).filter(
        Patient.annual_exam_care_status.in_([
            CareStatus.GAP_IDENTIFIED, CareStatus.OUTREACH_PENDING,
            CareStatus.CONTACTED, CareStatus.NO_SHOW, CareStatus.DECLINED,
        ])
    ).count()

    # EPDS metrics
    epds = get_epds_summary(db)

    # Outreach metrics
    total_outreach = db.query(OutreachAttempt).count()
    successful_outreach = db.query(OutreachAttempt).filter(
        OutreachAttempt.outcome.in_(["scheduled", "answered"])
    ).count()

    # Campaign metrics
    active_campaigns = db.query(Campaign).filter(Campaign.status == "active").count()

    # Revenue impact projections (scaled from 500 sample to 200k)
    scale_factor = 200000 / max(total_patients, 1)
    current_gap_patients = int(mammogram_gap * scale_factor)
    projected_closures = int(current_gap_patients * 0.5)  # 50% closure target
    revenue_per_patient = 270  # Average mammogram + follow-up revenue
    projected_revenue = projected_closures * revenue_per_patient

    return {
        "total_patients": total_patients,
        "scaled_total": 200000,

        "mammogram": {
            "compliant": mammogram_compliant,
            "scheduled": mammogram_scheduled,
            "gap": mammogram_gap,
            "compliance_rate": round(mammogram_compliance_rate, 1),
            "scaled_gap": current_gap_patients,
        },

        "annual_exam": {
            "compliant": exam_compliant,
            "gap": exam_gap,
            "compliance_rate": round(exam_compliant / total_patients * 100, 1) if total_patients > 0 else 0,
        },

        "epds": epds,

        "outreach": {
            "total_attempts": total_outreach,
            "successful": successful_outreach,
            "success_rate": round(successful_outreach / total_outreach * 100, 1) if total_outreach > 0 else 0,
        },

        "campaigns": {
            "active": active_campaigns,
        },

        "revenue_impact": {
            "current_gap_patients": current_gap_patients,
            "projected_closures_50pct": projected_closures,
            "revenue_per_patient": revenue_per_patient,
            "projected_annual_revenue": projected_revenue,
            "projected_bottom_line": int(projected_revenue * 0.30),
            "note": "Projections scaled from sample data to 200k patient population",
        },

        "status_breakdown": {
            "compliant": mammogram_compliant,
            "gap_identified": db.query(Patient).filter(Patient.mammogram_care_status == CareStatus.GAP_IDENTIFIED).count(),
            "outreach_pending": db.query(Patient).filter(Patient.mammogram_care_status == CareStatus.OUTREACH_PENDING).count(),
            "contacted": db.query(Patient).filter(Patient.mammogram_care_status == CareStatus.CONTACTED).count(),
            "scheduled": mammogram_scheduled,
            "completed": db.query(Patient).filter(Patient.mammogram_care_status == CareStatus.COMPLETED).count(),
            "no_show": db.query(Patient).filter(Patient.mammogram_care_status == CareStatus.NO_SHOW).count(),
            "declined": db.query(Patient).filter(Patient.mammogram_care_status == CareStatus.DECLINED).count(),
        },
    }

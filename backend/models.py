from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Enum as SQLEnum, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum


class CareStatus(str, enum.Enum):
    COMPLIANT = "compliant"
    GAP_IDENTIFIED = "gap_identified"
    OUTREACH_PENDING = "outreach_pending"
    CONTACTED = "contacted"
    SCHEDULED = "scheduled"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    NO_SHOW = "no_show"
    DECLINED = "declined"


class OutreachChannel(str, enum.Enum):
    SMS = "sms"
    VOICE = "voice"
    EMAIL = "email"
    HUMAN_ESCALATION = "human_escalation"


class OutreachOutcome(str, enum.Enum):
    PENDING = "pending"
    ANSWERED = "answered"
    VOICEMAIL = "voicemail"
    SCHEDULED = "scheduled"
    DECLINED = "declined"
    NO_ANSWER = "no_answer"
    CALLBACK_REQUESTED = "callback_requested"


class EPDSRiskLevel(str, enum.Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    CRITICAL = "critical"


class InterventionStatus(str, enum.Enum):
    NOT_NEEDED = "not_needed"
    PENDING_REFERRAL = "pending_referral"
    REFERRED = "referred"
    ENGAGED = "engaged"
    COMPLETED = "completed"
    LOST_TO_FOLLOWUP = "lost_to_followup"


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(DateTime, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String)
    preferred_language = Column(String, default="English")

    # Screening tracking
    last_mammogram = Column(DateTime, nullable=True)
    last_annual_exam = Column(DateTime, nullable=True)
    mammogram_care_status = Column(String, default=CareStatus.COMPLIANT)
    annual_exam_care_status = Column(String, default=CareStatus.COMPLIANT)

    # Pregnancy / EPDS
    is_pregnant = Column(Boolean, default=False)
    due_date = Column(DateTime, nullable=True)
    latest_epds_score = Column(Integer, nullable=True)
    epds_risk_level = Column(String, nullable=True)
    intervention_status = Column(String, default=InterventionStatus.NOT_NEEDED)

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    appointments = relationship("Appointment", back_populates="patient")
    epds_scores = relationship("EPDSScore", back_populates="patient")
    outreach_attempts = relationship("OutreachAttempt", back_populates="patient")

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def age(self):
        today = datetime.utcnow()
        return today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    appointment_type = Column(String, nullable=False)  # mammogram, annual_exam, behavioral_health
    scheduled_date = Column(DateTime, nullable=False)
    status = Column(String, default="scheduled")  # scheduled, confirmed, completed, no_show, cancelled
    provider = Column(String, nullable=True)
    location = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    patient = relationship("Patient", back_populates="appointments")


class EPDSScore(Base):
    __tablename__ = "epds_scores"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    score = Column(Integer, nullable=False)
    risk_level = Column(String, nullable=False)
    screening_date = Column(DateTime, default=datetime.utcnow)
    administered_by = Column(String, nullable=True)
    intervention_triggered = Column(Boolean, default=False)
    referral_made = Column(Boolean, default=False)
    referral_date = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)

    patient = relationship("Patient", back_populates="epds_scores")


class OutreachAttempt(Base):
    __tablename__ = "outreach_attempts"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=True)
    channel = Column(String, nullable=False)
    outreach_type = Column(String, nullable=False)  # mammogram_recall, annual_exam_recall, epds_followup
    outcome = Column(String, default=OutreachOutcome.PENDING)
    attempt_date = Column(DateTime, default=datetime.utcnow)
    transcript = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    duration_seconds = Column(Integer, nullable=True)

    patient = relationship("Patient", back_populates="outreach_attempts")
    campaign = relationship("Campaign", back_populates="outreach_attempts")


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    campaign_type = Column(String, nullable=False)  # mammogram_recall, annual_exam_recall, epds_intervention
    status = Column(String, default="active")  # active, paused, completed
    total_patients = Column(Integer, default=0)
    contacted = Column(Integer, default=0)
    scheduled = Column(Integer, default=0)
    completed = Column(Integer, default=0)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    outreach_attempts = relationship("OutreachAttempt", back_populates="campaign")

"""Generate realistic sample patient data for the CareGap AI prototype."""

import random
from datetime import datetime, timedelta
from database import engine, SessionLocal, Base
from models import Patient, EPDSScore, CareStatus, EPDSRiskLevel, InterventionStatus

# Realistic first/last names
FIRST_NAMES = [
    "Emma", "Olivia", "Ava", "Isabella", "Sophia", "Mia", "Charlotte", "Amelia",
    "Harper", "Evelyn", "Abigail", "Emily", "Elizabeth", "Sofia", "Avery",
    "Ella", "Scarlett", "Grace", "Victoria", "Riley", "Aria", "Lily", "Aubrey",
    "Zoey", "Penelope", "Lillian", "Addison", "Layla", "Natalie", "Camila",
    "Hannah", "Brooklyn", "Zoe", "Nora", "Leah", "Savannah", "Audrey", "Claire",
    "Eleanor", "Skylar", "Ellie", "Samantha", "Stella", "Paisley", "Violet",
    "Mila", "Allison", "Alexa", "Anna", "Hazel", "Aaliyah", "Ariana", "Genesis",
    "Mackenzie", "Kennedy", "Maya", "Madelyn", "Autumn", "Naomi", "Piper",
    "Maria", "Carmen", "Rosa", "Guadalupe", "Ana", "Patricia", "Yolanda",
    "Jennifer", "Jessica", "Ashley", "Stephanie", "Amanda", "Nicole", "Michelle",
    "Angela", "Christina", "Brenda", "Diana", "Laura", "Teresa", "Sandra",
]

LAST_NAMES = [
    "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
    "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson",
    "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson",
    "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson",
    "Walker", "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen",
    "Hill", "Flores", "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera",
    "Campbell", "Mitchell", "Carter", "Roberts", "Chen", "Kim", "Patel",
    "Shah", "Singh", "Wong", "Park", "Chung", "Yamamoto", "Tanaka",
]


def seed_database(num_patients: int = 500):
    """Generate sample patient data matching real-world distributions."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    patients = []
    now = datetime.utcnow()

    for i in range(num_patients):
        first_name = random.choice(FIRST_NAMES)
        last_name = random.choice(LAST_NAMES)
        age = random.randint(21, 65)
        dob = now - timedelta(days=age * 365 + random.randint(0, 364))

        # Mammogram compliance: ~35% are compliant (within 12 months)
        is_mammogram_compliant = random.random() < 0.35
        if is_mammogram_compliant:
            last_mammogram = now - timedelta(days=random.randint(30, 300))
            mammogram_status = CareStatus.COMPLIANT
        else:
            # Overdue: 13-36 months ago, or never
            if random.random() < 0.15:
                last_mammogram = None  # Never had one
            else:
                last_mammogram = now - timedelta(days=random.randint(400, 1100))
            mammogram_status = CareStatus.GAP_IDENTIFIED

        # Annual exam compliance: ~40% compliant
        is_exam_compliant = random.random() < 0.40
        if is_exam_compliant:
            last_annual_exam = now - timedelta(days=random.randint(30, 330))
            exam_status = CareStatus.COMPLIANT
        else:
            if random.random() < 0.1:
                last_annual_exam = None
            else:
                last_annual_exam = now - timedelta(days=random.randint(380, 900))
            exam_status = CareStatus.GAP_IDENTIFIED

        # Pregnancy: ~8% of patients are pregnant
        is_pregnant = random.random() < 0.08
        due_date = None
        epds_score = None
        epds_risk = None
        intervention_status = InterventionStatus.NOT_NEEDED

        if is_pregnant:
            due_date = now + timedelta(days=random.randint(14, 240))

            # 85% of pregnant patients have been screened
            if random.random() < 0.85:
                epds_score = _generate_epds_score()
                if epds_score >= 20:
                    epds_risk = EPDSRiskLevel.CRITICAL
                elif epds_score >= 13:
                    epds_risk = EPDSRiskLevel.HIGH
                elif epds_score >= 10:
                    epds_risk = EPDSRiskLevel.MODERATE
                else:
                    epds_risk = EPDSRiskLevel.LOW

                # Current intervention rate: only 35% of high-risk get interventions
                if epds_score >= 13:
                    if random.random() < 0.35:
                        intervention_status = random.choice([
                            InterventionStatus.ENGAGED,
                            InterventionStatus.COMPLETED,
                            InterventionStatus.REFERRED,
                        ])
                    else:
                        intervention_status = random.choice([
                            InterventionStatus.PENDING_REFERRAL,
                            InterventionStatus.LOST_TO_FOLLOWUP,
                            InterventionStatus.PENDING_REFERRAL,
                        ])

        phone = f"555-{random.randint(100, 999)}-{random.randint(1000, 9999)}"
        email = f"{first_name.lower()}.{last_name.lower()}{random.randint(1, 99)}@email.com"

        patient = Patient(
            first_name=first_name,
            last_name=last_name,
            date_of_birth=dob,
            phone=phone,
            email=email,
            last_mammogram=last_mammogram,
            last_annual_exam=last_annual_exam,
            mammogram_care_status=mammogram_status,
            annual_exam_care_status=exam_status,
            is_pregnant=is_pregnant,
            due_date=due_date,
            latest_epds_score=epds_score,
            epds_risk_level=epds_risk,
            intervention_status=intervention_status,
        )
        db.add(patient)
        patients.append(patient)

    db.flush()

    # Add EPDS score records for pregnant patients with scores
    for patient in patients:
        if patient.latest_epds_score is not None:
            score_record = EPDSScore(
                patient_id=patient.id,
                score=patient.latest_epds_score,
                risk_level=patient.epds_risk_level,
                screening_date=now - timedelta(days=random.randint(1, 30)),
                administered_by=random.choice(["Dr. Chen", "Dr. Rodriguez", "Nurse Williams", "Office Staff"]),
                intervention_triggered=patient.latest_epds_score >= 13,
                referral_made=patient.intervention_status in [
                    InterventionStatus.REFERRED,
                    InterventionStatus.ENGAGED,
                    InterventionStatus.COMPLETED,
                ],
            )
            db.add(score_record)

    db.commit()

    # Print summary
    total = len(patients)
    mammo_compliant = sum(1 for p in patients if p.mammogram_care_status == CareStatus.COMPLIANT)
    pregnant = sum(1 for p in patients if p.is_pregnant)
    high_risk = sum(1 for p in patients if p.latest_epds_score and p.latest_epds_score >= 13)
    engaged = sum(1 for p in patients if p.intervention_status in [
        InterventionStatus.ENGAGED, InterventionStatus.COMPLETED
    ])

    print(f"\n{'='*60}")
    print(f"  CareGap AI - Database Seeded Successfully")
    print(f"{'='*60}")
    print(f"  Total patients: {total}")
    print(f"")
    print(f"  MAMMOGRAM SCREENING:")
    print(f"    Compliant: {mammo_compliant} ({mammo_compliant/total*100:.1f}%)")
    print(f"    Care gap:  {total - mammo_compliant} ({(total-mammo_compliant)/total*100:.1f}%)")
    print(f"")
    print(f"  PERINATAL BEHAVIORAL HEALTH:")
    print(f"    Pregnant patients: {pregnant}")
    print(f"    EPDS high-risk (>=13): {high_risk}")
    if high_risk > 0:
        print(f"    Engaged in care: {engaged} ({engaged/high_risk*100:.1f}%)")
        print(f"    Intervention gap: {high_risk - engaged} ({(high_risk-engaged)/high_risk*100:.1f}%)")
    print(f"")
    print(f"  SCALED PROJECTIONS (200k patients):")
    scale = 200000 / total
    print(f"    Mammogram gap: ~{int((total-mammo_compliant)*scale):,} patients")
    print(f"    Projected revenue from 50% closure: ${int((total-mammo_compliant)*scale*0.5*270):,}")
    print(f"{'='*60}\n")

    db.close()


def _generate_epds_score() -> int:
    """Generate realistic EPDS score distribution.

    Real-world distribution:
    - ~70% score 0-9 (low risk)
    - ~15% score 10-12 (moderate)
    - ~12% score 13-19 (high)
    - ~3% score 20-30 (critical)
    """
    r = random.random()
    if r < 0.70:
        return random.randint(0, 9)
    elif r < 0.85:
        return random.randint(10, 12)
    elif r < 0.97:
        return random.randint(13, 19)
    else:
        return random.randint(20, 27)


if __name__ == "__main__":
    seed_database()

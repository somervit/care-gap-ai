import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Use in-memory SQLite for serverless (Vercel), file-based for local dev
IS_SERVERLESS = os.environ.get("VERCEL", False)
DATABASE_URL = "sqlite://" if IS_SERVERLESS else "sqlite:///./caregap.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

_seeded = False


def get_db():
    global _seeded
    if IS_SERVERLESS and not _seeded:
        _seed_serverless()
        _seeded = True
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _seed_serverless():
    """Auto-seed in-memory DB for serverless environments."""
    from models import Patient, EPDSScore  # noqa: avoid circular at module level
    Base.metadata.create_all(bind=engine)
    from seed_data import seed_database
    seed_database()

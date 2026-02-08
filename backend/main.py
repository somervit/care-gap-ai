from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import patients, analytics, campaigns, voice, epds

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CareGap AI",
    description="AI-powered patient management system for closing care gaps in women's healthcare",
    version="1.0.0",
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(patients.router)
app.include_router(analytics.router)
app.include_router(campaigns.router)
app.include_router(voice.router)
app.include_router(epds.router)


@app.get("/")
def root():
    return {
        "name": "CareGap AI",
        "version": "1.0.0",
        "description": "AI-powered patient management for women's healthcare",
        "modules": [
            "Mammogram & Annual Exam Recall",
            "EPDS Behavioral Health Workflow",
            "AI Voice Call Outreach",
            "Care Gap Detection & Analytics",
        ],
    }

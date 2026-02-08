"""Vercel serverless function entry point for CareGap AI backend."""
import sys
import os

# Add backend directory to Python path so bare imports (from models import ...) work
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend'))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

# Change working directory to backend so SQLite file paths resolve correctly
os.chdir(backend_dir)

from main import app  # noqa: E402

# Vercel expects the ASGI app to be named `app`

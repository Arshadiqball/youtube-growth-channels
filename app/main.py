"""FastAPI application entry point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.api.routes import router
from app.utils.logging import setup_logging
from app.config import settings
import os

# Setup logging
setup_logging()

# Create FastAPI app
app = FastAPI(
    title="YouTube Channel Audit & Growth Intelligence System",
    description="Production-level SaaS analytics backend for reverse-engineering YouTube channel success patterns",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Define static directory path
static_dir = os.path.join(os.path.dirname(__file__), "static")

# Include routers
app.include_router(router, prefix="/api/v1", tags=["analysis"])

# Mount static files (must be after routes to avoid conflicts)
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")


@app.get("/")
async def root():
    """Serve the frontend."""
    index_path = os.path.join(os.path.dirname(__file__), "static", "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path, media_type="text/html")
    return {
        "message": "YouTube Channel Audit & Growth Intelligence System",
        "version": "1.0.0",
        "docs": "/docs",
        "frontend": "Frontend files not found. Please ensure static files are in app/static/",
        "static_dir": static_dir,
        "index_path": index_path,
        "exists": os.path.exists(index_path) if 'index_path' in locals() else False
    }


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}


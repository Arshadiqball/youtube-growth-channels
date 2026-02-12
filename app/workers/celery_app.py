"""Celery application configuration."""
import multiprocessing
import platform
from celery import Celery
from app.config import settings

# Fix multiprocessing for macOS - must be at the very top
try:
    # Use spawn method on macOS to avoid fork issues
    if platform.system() == "Darwin":
        multiprocessing.set_start_method("spawn", force=True)
except RuntimeError:
    # Already set, ignore
    pass

# Determine broker URL
if settings.redis_url == "memory://":
    # For in-memory broker, use SQLAlchemy transport
    # This requires kombu with SQLAlchemy support
    broker_url = f"sqla+{settings.database_url}"
    backend_url = f"db+{settings.database_url}"
else:
    # Use Redis broker
    broker_url = settings.redis_url
    backend_url = settings.redis_url

celery_app = Celery(
    "youtube_audit",
    broker=broker_url,
    backend=backend_url,
    include=["app.workers.tasks", "app.workers.keyword_tasks", "app.workers.seo_tasks"]
)

# Determine worker pool based on platform
# macOS has fork issues, use solo pool for stability
if platform.system() == "Darwin":
    worker_pool = "solo"
else:
    worker_pool = "prefork"

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,  # 1 hour
    task_soft_time_limit=3300,  # 55 minutes
    worker_prefetch_multiplier=1,  # Prevent memory issues
    worker_max_tasks_per_child=10,  # Restart workers after 10 tasks to prevent memory leaks
    worker_max_memory_per_child=200000,  # 200MB per child to prevent memory corruption
    worker_pool=worker_pool,  # Use solo on macOS, prefork on Linux
)


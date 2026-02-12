"""Celery tasks for SEO analysis."""
import uuid
from datetime import datetime
from typing import Dict, Any, List
from app.workers.celery_app import celery_app
from app.services.seo_studio.seo_engine import SEOEngine
from app.services.youtube_service import YouTubeService
from app.services.competitor_analyzer import CompetitorAnalyzer
from app.models.database import SessionLocal
from app.models.seo_analysis import SEOAnalysisJob
from app.config import settings
from app.utils.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(bind=True, max_retries=3, time_limit=600, soft_time_limit=550)
def analyze_seo_task(
    job_id: str,
    title: str,
    description: str,
    tags: List[str],
    target_keyword: str,
    region: str = "US",
    channel_id: str = None,
    video_id: str = None
):
    """
    Background task to analyze SEO.
    
    Args:
        job_id: Job identifier
        title: Video title
        description: Video description
        tags: List of tags
        target_keyword: Target keyword
        region: Region code
        channel_id: Channel ID for channel-specific data
        video_id: Video ID (optional)
    """
    db = SessionLocal()
    
    try:
        # Update job status
        job = db.query(SEOAnalysisJob).filter(SEOAnalysisJob.id == job_id).first()
        if not job:
            logger.error("SEO analysis job not found", job_id=job_id)
            return
        
        job.status = "processing"
        job.started_at = datetime.utcnow()
        db.commit()
        
        # Initialize services
        seo_engine = SEOEngine()
        if not settings.youtube_api_key:
            logger.error("YouTube API key is not configured")
            raise ValueError("YouTube API key is not configured")
        youtube_service = YouTubeService(settings.youtube_api_key)
        
        # Get keyword data from Keyword Explorer (if available)
        keyword_data = None
        related_keywords = []
        competitor_tags = []
        
        try:
            # Try to get keyword data from recent analysis
            # In production, you'd query the keyword_analyses table
            # For now, we'll use the keyword to get related data
            pass
        except Exception as e:
            logger.warning("Could not fetch keyword data", error=str(e))
        
        # Get channel-specific data
        channel_data = None
        if channel_id:
            try:
                # Get channel info for authority score
                channel_info = youtube_service.get_channel_info(channel_id)
                if channel_info:
                    # Calculate simple authority score based on subscriber count
                    subscriber_count = channel_info.get('subscriber_count', 0)
                    authority_score = min((subscriber_count / 1000000) * 100, 100) if subscriber_count > 0 else 50
                    channel_data = {
                        'authority_score': authority_score,
                        'subscriber_count': subscriber_count
                    }
            except Exception as e:
                logger.warning("Could not fetch channel data", error=str(e))
        
        # Get competitor tags if channel_id provided
        if channel_id:
            try:
                # Get competitor tags from similar channels
                # This would analyze competitor channels in the same niche
                pass
            except Exception as e:
                logger.warning("Could not fetch competitor tags", error=str(e))
        
        # Perform SEO analysis
        seo_result = seo_engine.analyze_seo(
            title=title,
            description=description,
            tags=tags,
            target_keyword=target_keyword,
            region=region,
            keyword_data=keyword_data,
            channel_data=channel_data,
            related_keywords=related_keywords,
            competitor_tags=competitor_tags
        )
        
        # Update job
        job.status = "completed"
        job.completed_at = datetime.utcnow()
        job.result = seo_result
        db.commit()
        
        logger.info("SEO analysis completed", job_id=job_id, seo_score=seo_result.get('seo_score', 0))
        
    except Exception as e:
        logger.error("Error in SEO analysis task", job_id=job_id, error=str(e))
        if 'job' in locals():
            job.status = "failed"
            job.error_message = str(e)
            db.commit()
        raise
    
    finally:
        db.close()


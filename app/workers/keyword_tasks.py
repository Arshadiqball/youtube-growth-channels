"""Celery tasks for keyword analysis."""
import uuid
from datetime import datetime
from typing import Dict, Any, List
from app.workers.celery_app import celery_app
from app.services.keyword_engine import KeywordEngine
from app.services.youtube_scraper import YouTubeScraper
from app.services.scoring_engine import ScoringEngine
from app.services.trend_engine import TrendEngine
from app.services.serp_analyzer import SERPAnalyzer
from app.services.youtube_service import YouTubeService
from app.models.database import SessionLocal
from app.models.keyword import KeywordAnalysisJob
from app.config import settings
from app.utils.logging import get_logger

logger = get_logger(__name__)


@celery_app.task(bind=True, max_retries=3, time_limit=1800, soft_time_limit=1700)
def analyze_keyword_task(job_id: str, base_keyword: str, region: str = "US", filters: Dict[str, Any] = None):
    """
    Background task to analyze keywords.
    
    Args:
        job_id: Job identifier
        base_keyword: Base keyword to analyze
        region: Region code (default: US)
        filters: Optional filters (min_volume, max_competition, trending_only, long_tail_only)
    """
    db = SessionLocal()
    filters = filters or {}
    
    try:
        # Update job status
        job = db.query(KeywordAnalysisJob).filter(KeywordAnalysisJob.id == job_id).first()
        if not job:
            logger.error("Keyword analysis job not found", job_id=job_id)
            return
        
        job.status = "processing"
        job.started_at = datetime.utcnow()
        db.commit()
        
        # Initialize services
        if not settings.youtube_api_key:
            logger.error("YouTube API key is not configured")
            raise ValueError("YouTube API key is not configured")
        youtube_service = YouTubeService(settings.youtube_api_key)
        keyword_engine = KeywordEngine()
        youtube_scraper = YouTubeScraper(youtube_service)
        scoring_engine = ScoringEngine()
        trend_engine = TrendEngine(youtube_service)
        serp_analyzer = SERPAnalyzer()
        
        # Step 1: Discover keywords
        logger.info("Discovering keywords", base_keyword=base_keyword, job_id=job_id)
        import asyncio
        
        # Create or get event loop for async operations
        try:
            loop = asyncio.get_event_loop()
            if loop.is_closed():
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
        
        discovered_keywords = loop.run_until_complete(
            keyword_engine.discover_keywords(base_keyword, region)
        )
        
        # Step 2: Analyze each keyword (limit to 50 for performance and API quota)
        analyzed_keywords = []
        keywords_to_analyze = discovered_keywords[:50]
        
        for idx, kw_data in enumerate(keywords_to_analyze):
            try:
                keyword = kw_data['keyword']
                
                # Rate limiting: small delay between requests
                if idx > 0 and idx % 10 == 0:
                    import time
                    time.sleep(1)  # 1 second delay every 10 keywords
                
                # Search YouTube
                search_data = loop.run_until_complete(
                    youtube_scraper.search_keyword(keyword, max_results=50, region=region)
                )
                
                # Calculate scores
                metrics = search_data.get('metrics', {})
                volume_score = scoring_engine.calculate_volume_score({
                    'avg_views': metrics.get('avg_views', 0),
                    'total_results': search_data.get('total_results', 0),
                    'upload_frequency_30d': metrics.get('upload_frequency_30d', 0)
                })
                competition_score = scoring_engine.calculate_competition_score(metrics)
                opportunity_score = scoring_engine.calculate_opportunity_score(volume_score, competition_score)
                
                # Analyze trends
                trend_data = loop.run_until_complete(
                    trend_engine.analyze_trend(keyword, search_data)
                )
                
                # Analyze SERP
                serp_data = loop.run_until_complete(
                    serp_analyzer.analyze_serp(keyword, region)
                )
                
                # Combine results
                keyword_result = {
                    'keyword': keyword,
                    'word_count': kw_data.get('word_count', 0),
                    'is_long_tail': kw_data.get('is_long_tail', False),
                    'volume_score': volume_score,
                    'competition_score': competition_score,
                    'opportunity_score': opportunity_score,
                    'trend_score': trend_data.get('trend_score', 0.0),
                    'trend_velocity': trend_data.get('trend_velocity', 0.0),
                    'is_trending': trend_data.get('is_trending', False),
                    'youtube_rank_potential': serp_data.get('youtube_rank_potential', 0.0),
                    'google_rank_potential': serp_data.get('google_rank_potential', 0.0),
                    'metrics': search_data.get('metrics', {}),
                    'search_result_count': search_data.get('total_results', 0)
                }
                
                analyzed_keywords.append(keyword_result)
                
            except Exception as e:
                logger.warning("Error analyzing keyword", keyword=keyword, error=str(e))
                continue
        
        # Step 3: Apply filters
        filtered_keywords = _apply_filters(analyzed_keywords, filters)
        
        # Step 4: Sort and rank
        sorted_keywords = sorted(
            filtered_keywords,
            key=lambda x: x.get('opportunity_score', 0),
            reverse=True
        )
        
        # Step 5: Categorize
        top_opportunities = [k for k in sorted_keywords[:20] if k.get('opportunity_score', 0) > 50]
        trending_keywords = [k for k in sorted_keywords if k.get('is_trending', False)]
        long_tail_keywords = [k for k in sorted_keywords if k.get('is_long_tail', False)]
        
        # Prepare result
        result = {
            'base_keyword': base_keyword,
            'region': region,
            'total_keywords_analyzed': len(analyzed_keywords),
            'keywords': sorted_keywords,
            'top_opportunities': top_opportunities,
            'trending_keywords': trending_keywords,
            'long_tail_keywords': long_tail_keywords[:30],
            'analysis_date': datetime.utcnow().isoformat()
        }
        
        # Update job
        job.status = "completed"
        job.completed_at = datetime.utcnow()
        job.result = result
        db.commit()
        
        logger.info("Keyword analysis completed", job_id=job_id, keywords_analyzed=len(analyzed_keywords))
        
        # Cleanup
        try:
            loop.run_until_complete(keyword_engine.close())
            loop.run_until_complete(youtube_scraper.close())
            loop.run_until_complete(serp_analyzer.close())
        except Exception as cleanup_error:
            logger.warning("Error during cleanup", error=str(cleanup_error))
        
    except Exception as e:
        logger.error("Error in keyword analysis task", job_id=job_id, error=str(e))
        if 'job' in locals():
            job.status = "failed"
            job.error_message = str(e)
            db.commit()
        raise
    
    finally:
        db.close()


def _apply_filters(keywords: List[Dict[str, Any]], filters: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Apply filters to keyword list."""
    filtered = keywords
    
    # Min volume filter
    if 'min_volume' in filters:
        min_volume = float(filters['min_volume'])
        filtered = [k for k in filtered if k.get('volume_score', 0) >= min_volume]
    
    # Max competition filter
    if 'max_competition' in filters:
        max_comp = float(filters['max_competition'])
        filtered = [k for k in filtered if k.get('competition_score', 100) <= max_comp]
    
    # Trending only
    if filters.get('trending_only', False):
        filtered = [k for k in filtered if k.get('is_trending', False)]
    
    # Long-tail only
    if filters.get('long_tail_only', False):
        filtered = [k for k in filtered if k.get('is_long_tail', False)]
    
    return filtered


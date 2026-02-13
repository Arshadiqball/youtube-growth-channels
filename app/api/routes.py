"""FastAPI routes."""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Dict, Any
import uuid
from datetime import datetime

from app.schemas.requests import (
    AnalyzeChannelRequest, 
    KeywordExplorerRequest,
    SEOAnalysisRequest,
    SEOABTestRequest
)
from app.schemas.responses import (
    AnalysisJobResponse, 
    KeywordAnalysisJobResponse, 
    KeywordExplorerResult,
    SEOAnalysisJobResponse,
    SEOAnalysisResult,
    SEOABTestResult
)
from app.workers.tasks import analyze_channel_task
from app.workers.keyword_tasks import analyze_keyword_task
from app.workers.seo_tasks import analyze_seo_task
from app.services.seo_studio.seo_engine import SEOEngine
from app.models.database import SessionLocal
from app.models.channel import AnalysisJob, Video
from app.models.keyword import KeywordAnalysisJob
from app.models.seo_analysis import SEOAnalysisJob
from app.services.channel_video_analyzer import ChannelVideoAnalyzer
from app.services.revenue_engine import RevenueEngine
from app.services.performance_analytics import PerformanceAnalytics
from app.services.video_intelligence import VideoIntelligence
from app.services.niche_intelligence import NicheIntelligence
from app.services.monetization_modeling import MonetizationModeling
from app.services.geographic_intelligence import GeographicIntelligence
from app.services.risk_stability_analysis import RiskStabilityAnalysis
from app.services.competitive_intelligence import CompetitiveIntelligence
from app.services.advanced_modeling import AdvancedModeling
from app.utils.youtube_parser import extract_channel_id_from_url
from app.utils.logging import get_logger
from app.config import settings
from collections import defaultdict
from typing import List

logger = get_logger(__name__)

router = APIRouter()


def _calculate_upload_recommendations(videos_data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Calculate recommendations for best upload days and times based on historical performance."""
    if not videos_data:
        return {
            'best_days': [],
            'best_times': [],
            'best_days_for_shorts': [],
            'best_times_for_shorts': [],
            'best_days_for_long': [],
            'best_times_for_long': [],
            'insights': []
        }
    
    # Separate shorts and long-form videos
    shorts_videos = [v for v in videos_data if v.get('is_short', False)]
    long_videos = [v for v in videos_data if not v.get('is_short', False)]
    
    # Calculate best days (by average views)
    day_views = defaultdict(lambda: {'total_views': 0, 'count': 0})
    day_views_shorts = defaultdict(lambda: {'total_views': 0, 'count': 0})
    day_views_long = defaultdict(lambda: {'total_views': 0, 'count': 0})
    
    for video in videos_data:
        day = video.get('day_of_week', 'Unknown')
        views = video.get('view_count', 0)
        if day != 'Unknown':
            day_views[day]['total_views'] += views
            day_views[day]['count'] += 1
            
            if video.get('is_short', False):
                day_views_shorts[day]['total_views'] += views
                day_views_shorts[day]['count'] += 1
            else:
                day_views_long[day]['total_views'] += views
                day_views_long[day]['count'] += 1
    
    # Calculate average views per day
    day_avg_views = {
        day: data['total_views'] / data['count'] if data['count'] > 0 else 0
        for day, data in day_views.items()
    }
    day_avg_views_shorts = {
        day: data['total_views'] / data['count'] if data['count'] > 0 else 0
        for day, data in day_views_shorts.items()
    }
    day_avg_views_long = {
        day: data['total_views'] / data['count'] if data['count'] > 0 else 0
        for day, data in day_views_long.items()
    }
    
    # Get top 3 days by average views
    best_days = sorted(day_avg_views.items(), key=lambda x: x[1], reverse=True)[:3]
    best_days_shorts = sorted(day_avg_views_shorts.items(), key=lambda x: x[1], reverse=True)[:3] if day_avg_views_shorts else []
    best_days_long = sorted(day_avg_views_long.items(), key=lambda x: x[1], reverse=True)[:3] if day_avg_views_long else []
    
    # Calculate best hours (by average views)
    hour_views = defaultdict(lambda: {'total_views': 0, 'count': 0})
    hour_views_shorts = defaultdict(lambda: {'total_views': 0, 'count': 0})
    hour_views_long = defaultdict(lambda: {'total_views': 0, 'count': 0})
    
    for video in videos_data:
        hour = video.get('hour')
        views = video.get('view_count', 0)
        if hour is not None:
            hour_views[hour]['total_views'] += views
            hour_views[hour]['count'] += 1
            
            if video.get('is_short', False):
                hour_views_shorts[hour]['total_views'] += views
                hour_views_shorts[hour]['count'] += 1
            else:
                hour_views_long[hour]['total_views'] += views
                hour_views_long[hour]['count'] += 1
    
    # Calculate average views per hour
    hour_avg_views = {
        hour: data['total_views'] / data['count'] if data['count'] > 0 else 0
        for hour, data in hour_views.items()
    }
    hour_avg_views_shorts = {
        hour: data['total_views'] / data['count'] if data['count'] > 0 else 0
        for hour, data in hour_views_shorts.items()
    }
    hour_avg_views_long = {
        hour: data['total_views'] / data['count'] if data['count'] > 0 else 0
        for hour, data in hour_views_long.items()
    }
    
    # Get top 3 hours by average views
    best_hours = sorted(hour_avg_views.items(), key=lambda x: x[1], reverse=True)[:3]
    best_hours_shorts = sorted(hour_avg_views_shorts.items(), key=lambda x: x[1], reverse=True)[:3] if hour_avg_views_shorts else []
    best_hours_long = sorted(hour_avg_views_long.items(), key=lambda x: x[1], reverse=True)[:3] if hour_avg_views_long else []
    
    # Generate insights
    insights = []
    if best_days:
        top_day = best_days[0]
        avg_views = top_day[1]
        overall_avg = sum(day_avg_views.values()) / len(day_avg_views) if day_avg_views else 0
        if overall_avg > 0 and avg_views > overall_avg * 1.2:
            insights.append(f"Your videos perform {((avg_views / overall_avg - 1) * 100):.0f}% better on {top_day[0]}s compared to your channel average")
    
    if best_hours:
        top_hour = best_hours[0]
        insights.append(f"Uploading at {top_hour[0]:02d}:00 PKT has shown the best average view performance")
    
    if shorts_videos and long_videos:
        if best_days_shorts and best_days_long:
            if best_days_shorts[0][0] != best_days_long[0][0]:
                insights.append(f"Shorts perform best on {best_days_shorts[0][0]}s, while long-form videos perform best on {best_days_long[0][0]}s")
    
    return {
        'best_days': [{'day': day, 'avg_views': round(avg, 0)} for day, avg in best_days],
        'best_times': [{'hour': hour, 'time': f"{hour:02d}:00", 'avg_views': round(avg, 0)} for hour, avg in best_hours],
        'best_days_for_shorts': [{'day': day, 'avg_views': round(avg, 0)} for day, avg in best_days_shorts] if best_days_shorts else [],
        'best_times_for_shorts': [{'hour': hour, 'time': f"{hour:02d}:00", 'avg_views': round(avg, 0)} for hour, avg in best_hours_shorts] if best_hours_shorts else [],
        'best_days_for_long': [{'day': day, 'avg_views': round(avg, 0)} for day, avg in best_days_long] if best_days_long else [],
        'best_times_for_long': [{'hour': hour, 'time': f"{hour:02d}:00", 'avg_views': round(avg, 0)} for hour, avg in best_hours_long] if best_hours_long else [],
        'insights': insights
    }


@router.post("/analyze-channel", response_model=AnalysisJobResponse)
async def analyze_channel(request: AnalyzeChannelRequest) -> AnalysisJobResponse:
    """
    Submit a channel for analysis.
    
    Returns a job ID that can be used to check analysis status.
    """
    try:
        # Extract channel identifier from URL
        channel_identifier = extract_channel_id_from_url(request.channel_url)
        if not channel_identifier:
            raise HTTPException(
                status_code=400,
                detail="Could not extract channel identifier from URL"
            )
        
        # Create analysis job
        job_id = str(uuid.uuid4())
        db = SessionLocal()
        
        try:
            job = AnalysisJob(
                id=job_id,
                channel_id=channel_identifier,  # Will be updated with actual channel ID
                status="pending"
            )
            db.add(job)
            db.commit()
            db.refresh(job)
        finally:
            db.close()
        
        # Start background task
        analyze_channel_task.delay(job_id, request.channel_url)
        
        logger.info("Channel analysis job created", job_id=job_id, channel_url=request.channel_url)
        
        return AnalysisJobResponse(
            job_id=job_id,
            status="pending",
            created_at=datetime.utcnow()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to create analysis job", error=str(e))
        raise HTTPException(status_code=500, detail=f"Failed to create analysis job: {str(e)}")


@router.get("/analysis/{job_id}", response_model=AnalysisJobResponse)
async def get_analysis_status(job_id: str) -> AnalysisJobResponse:
    """Get analysis job status and results."""
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        return AnalysisJobResponse(
            job_id=job.id,
            status=job.status,
            channel_id=job.channel_id,
            created_at=job.created_at,
            completed_at=job.completed_at
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/result")
async def get_analysis_result(job_id: str) -> Dict[str, Any]:
    """Get analysis results for a completed job."""
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            raise HTTPException(
                status_code=400,
                detail=f"Analysis job is not completed. Status: {job.status}"
            )
        
        if not job.result:
            raise HTTPException(status_code=404, detail="Analysis results not available")
        
        return job.result
        
    finally:
        db.close()


@router.get("/analysis/{job_id}/top-videos/keywords")
async def get_channel_top_videos_keywords(job_id: str):
    """
    Get keyword insights from top 30 videos of an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            raise HTTPException(status_code=404, detail="Channel ID not found")
        
        # Get top 30 videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.view_count.desc()).limit(30).all()
        
        if not videos:
            raise HTTPException(status_code=404, detail="No videos found for this channel")
        
        # Convert to dict format
        videos_data = [{
            'id': v.id,
            'title': v.title,
            'description': v.description,
            'tags': v.tags if isinstance(v.tags, list) else [],
            'view_count': v.view_count,
            'like_count': v.like_count,
            'comment_count': v.comment_count,
            'published_at': v.published_at.isoformat() if v.published_at else None
        } for v in videos]
        
        # Analyze keywords
        from app.services.youtube_service import YouTubeService
        if not settings.youtube_api_key:
            raise HTTPException(
                status_code=500,
                detail="YouTube API key is not configured. Please set YOUTUBE_API_KEY in your .env file."
            )
        youtube_service = YouTubeService(settings.youtube_api_key)
        analyzer = ChannelVideoAnalyzer(youtube_service)
        
        keyword_insights = analyzer.extract_keywords_from_videos(videos_data)
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'videos_analyzed': len(videos_data),
            'keyword_insights': keyword_insights
        }
        
    finally:
        db.close()


@router.get("/analysis/{job_id}/top-videos/seo-patterns")
async def get_channel_top_videos_seo_patterns(job_id: str):
    """
    Get SEO patterns from top 30 videos of an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get top 30 videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.view_count.desc()).limit(30).all()
        
        if not videos:
            logger.warning("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404, 
                detail=f"No videos found for this channel. Found {len(videos)} videos."
            )
        
        logger.info("Found videos for SEO analysis", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert to dict format with full details
        videos_data = []
        for v in videos:
            try:
                # Calculate engagement rate
                engagement_rate = 0.0
                if v.view_count and v.view_count > 0:
                    total_engagement = (v.like_count or 0) + (v.comment_count or 0)
                    engagement_rate = (total_engagement / v.view_count) * 100
                
                videos_data.append({
                    'id': v.id,
                    'title': v.title or '',
                    'description': v.description or '',
                    'tags': v.tags if isinstance(v.tags, list) else (v.tags if v.tags else []),
                    'view_count': v.view_count or 0,
                    'like_count': v.like_count or 0,
                    'comment_count': v.comment_count or 0,
                    'engagement_rate': round(engagement_rate, 2),
                    'published_at': v.published_at.isoformat() if v.published_at else None,
                    'published_at_datetime': v.published_at,
                    'duration_seconds': v.duration_seconds or 0,
                    'thumbnail_url': v.thumbnail_url or '',
                    'is_short': bool(v.is_short) if v.is_short else False
                })
            except Exception as e:
                logger.warning("Error processing video", video_id=v.id, error=str(e))
                continue
        
        if not videos_data:
            raise HTTPException(
                status_code=404,
                detail="No valid videos found for SEO analysis"
            )
        
        # Analyze SEO patterns and perform full SEO analysis
        from app.services.youtube_service import YouTubeService
        if not settings.youtube_api_key:
            raise HTTPException(
                status_code=500,
                detail="YouTube API key is not configured. Please set YOUTUBE_API_KEY in your .env file."
            )
        youtube_service = YouTubeService(settings.youtube_api_key)
        analyzer = ChannelVideoAnalyzer(youtube_service)
        
        try:
            # Get SEO patterns
            seo_patterns = analyzer.extract_seo_patterns_from_videos(videos_data)
            
            # Perform comprehensive SEO analysis on all videos
            seo_analysis = analyzer.analyze_videos_seo(videos_data)
            
            logger.info("SEO analysis completed", 
                       job_id=job_id, 
                       videos_analyzed=len(videos_data),
                       avg_seo_score=seo_analysis.get('avg_seo_score', 0))
            
            # Add detailed video information with SEO scores
            detailed_videos = []
            # Create a map of video_id to SEO analysis for quick lookup
            seo_analysis_map = {}
            if seo_analysis and seo_analysis.get('detailed_analyses'):
                for analysis_item in seo_analysis['detailed_analyses']:
                    video_id = analysis_item.get('video_id')
                    if video_id:
                        seo_analysis_map[video_id] = analysis_item.get('analysis', {})
            
            for video_data in videos_data:
                video_id = video_data.get('id')
                video_seo = seo_analysis_map.get(video_id, {})
                
                detailed_videos.append({
                    **video_data,
                    'seo_score': video_seo.get('seo_score', 0),
                    'title_score': video_seo.get('title_score', 0),
                    'description_score': video_seo.get('description_score', 0),
                    'tag_score': video_seo.get('tag_score', 0),
                    'ranking_probability': video_seo.get('ranking_probability', 0)
                })
            
            return {
                'channel_id': channel_id,
                'job_id': job_id,
                'videos_analyzed': len(videos_data),
                'seo_patterns': seo_patterns,
                'seo_analysis': seo_analysis,
                'videos': detailed_videos  # Add full video details
            }
        except Exception as e:
            logger.error("Error during SEO analysis", job_id=job_id, error=str(e), exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"Error during SEO analysis: {str(e)}"
            )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in SEO patterns endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/short-videos")
async def get_short_videos(job_id: str):
    """
    Get all short videos from an analyzed channel with detailed metrics and SEO analysis.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get all short videos from database (is_short = 1)
        videos = db.query(Video).filter(
            Video.channel_id == channel_id,
            Video.is_short == 1
        ).order_by(Video.view_count.desc()).all()
        
        if not videos:
            logger.info("No short videos found for channel", channel_id=channel_id, job_id=job_id)
            return {
                'channel_id': channel_id,
                'job_id': job_id,
                'total_shorts': 0,
                'shorts': [],
                'summary': {
                    'total_videos': 0,
                    'total_views': 0,
                    'total_likes': 0,
                    'total_comments': 0,
                    'avg_views': 0,
                    'avg_engagement_rate': 0,
                    'avg_seo_score': 0
                }
            }
        
        logger.info("Found short videos for analysis", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert to dict format with full details
        videos_data = []
        total_views = 0
        total_likes = 0
        total_comments = 0
        total_engagement = 0
        
        for v in videos:
            try:
                # Calculate engagement rate
                engagement_rate = 0.0
                if v.view_count and v.view_count > 0:
                    total_engagement = (v.like_count or 0) + (v.comment_count or 0)
                    engagement_rate = (total_engagement / v.view_count) * 100
                
                # Format duration
                duration_seconds = v.duration_seconds or 0
                duration_formatted = f"{duration_seconds}s"
                
                videos_data.append({
                    'id': v.id,
                    'title': v.title or '',
                    'description': v.description or '',
                    'tags': v.tags if isinstance(v.tags, list) else (v.tags if v.tags else []),
                    'view_count': v.view_count or 0,
                    'like_count': v.like_count or 0,
                    'comment_count': v.comment_count or 0,
                    'engagement_rate': round(engagement_rate, 2),
                    'published_at': v.published_at.isoformat() if v.published_at else None,
                    'published_at_datetime': v.published_at,
                    'duration_seconds': duration_seconds,
                    'duration_formatted': duration_formatted,
                    'thumbnail_url': v.thumbnail_url or '',
                    'is_short': True,
                    'video_url': f"https://www.youtube.com/watch?v={v.id}"
                })
                
                total_views += v.view_count or 0
                total_likes += v.like_count or 0
                total_comments += v.comment_count or 0
                total_engagement += engagement_rate
                
            except Exception as e:
                logger.warning("Error processing video", video_id=v.id, error=str(e))
                continue
        
        if not videos_data:
            raise HTTPException(
                status_code=404,
                detail="No valid short videos found"
            )
        
        # Perform SEO analysis on short videos
        from app.services.youtube_service import YouTubeService
        if not settings.youtube_api_key:
            logger.warning("YouTube API key not configured")
            # Return data without SEO analysis
            return {
                'channel_id': channel_id,
                'job_id': job_id,
                'total_shorts': len(videos_data),
                'shorts': videos_data,
                'summary': {
                    'total_videos': len(videos_data),
                    'total_views': total_views,
                    'total_likes': total_likes,
                    'total_comments': total_comments,
                    'avg_views': round(total_views / len(videos_data), 2) if videos_data else 0,
                    'avg_engagement_rate': round(total_engagement / len(videos_data), 2) if videos_data else 0,
                    'avg_seo_score': 0
                }
            }
        
        youtube_service = YouTubeService(settings.youtube_api_key)
        analyzer = ChannelVideoAnalyzer(youtube_service)
        
        try:
            # Perform comprehensive SEO analysis on all short videos
            seo_analysis = analyzer.analyze_videos_seo(videos_data)
            
            logger.info("SEO analysis completed for short videos", 
                       job_id=job_id, 
                       videos_analyzed=len(videos_data),
                       avg_seo_score=seo_analysis.get('avg_seo_score', 0))
            
            # Add SEO scores to each video
            seo_analysis_map = {}
            if seo_analysis and seo_analysis.get('detailed_analyses'):
                for analysis_item in seo_analysis['detailed_analyses']:
                    video_id = analysis_item.get('video_id')
                    if video_id:
                        seo_analysis_map[video_id] = analysis_item.get('analysis', {})
            
            # Add SEO data to videos
            total_seo_score = 0
            for video_data in videos_data:
                video_id = video_data.get('id')
                video_seo = seo_analysis_map.get(video_id, {})
                
                seo_score = video_seo.get('seo_score', 0)
                video_data['seo_score'] = round(seo_score, 2)
                video_data['title_score'] = round(video_seo.get('title_score', 0), 2)
                video_data['description_score'] = round(video_seo.get('description_score', 0), 2)
                video_data['tag_score'] = round(video_seo.get('tag_score', 0), 2)
                video_data['ranking_probability'] = round(video_seo.get('ranking_probability', 0), 2)
                video_data['seo_improvements'] = video_seo.get('improvements', {}) or {}
                video_data['recommended_tags'] = video_seo.get('recommended_tags', []) or []
                
                total_seo_score += seo_score
            
            avg_seo_score = round(total_seo_score / len(videos_data), 2) if videos_data else 0
            
            return {
                'channel_id': channel_id,
                'job_id': job_id,
                'total_shorts': len(videos_data),
                'shorts': videos_data,
                'summary': {
                    'total_videos': len(videos_data),
                    'total_views': total_views,
                    'total_likes': total_likes,
                    'total_comments': total_comments,
                    'avg_views': round(total_views / len(videos_data), 2) if videos_data else 0,
                    'avg_engagement_rate': round(total_engagement / len(videos_data), 2) if videos_data else 0,
                    'avg_seo_score': avg_seo_score
                }
            }
        except Exception as e:
            logger.error("Error during SEO analysis for short videos", job_id=job_id, error=str(e), exc_info=True)
            # Add default SEO scores if SEO analysis failed
            for video_data in videos_data:
                if 'seo_score' not in video_data:
                    video_data['seo_score'] = 0
                    video_data['title_score'] = 0
                    video_data['description_score'] = 0
                    video_data['tag_score'] = 0
                    video_data['ranking_probability'] = 0
                    video_data['seo_improvements'] = {}
                    video_data['recommended_tags'] = []
            # Return data without SEO analysis if SEO fails
            return {
                'channel_id': channel_id,
                'job_id': job_id,
                'total_shorts': len(videos_data),
                'shorts': videos_data,
                'summary': {
                    'total_videos': len(videos_data),
                    'total_views': total_views,
                    'total_likes': total_likes,
                    'total_comments': total_comments,
                    'avg_views': round(total_views / len(videos_data), 2) if videos_data else 0,
                    'avg_engagement_rate': round(total_engagement / len(videos_data), 2) if videos_data else 0,
                    'avg_seo_score': 0
                }
            }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in short videos endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/growth-advisor")
async def get_growth_advisor(job_id: str):
    """
    Get comprehensive growth analysis and recommendations for a channel.
    Based on TubeBuddy best practices for channel growth.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.view_count.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Found videos for growth analysis", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert to dict format
        videos_data = []
        for v in videos:
            try:
                videos_data.append({
                    'id': v.id,
                    'title': v.title or '',
                    'description': v.description or '',
                    'tags': v.tags if isinstance(v.tags, list) else (v.tags if v.tags else []),
                    'view_count': v.view_count or 0,
                    'like_count': v.like_count or 0,
                    'comment_count': v.comment_count or 0,
                    'published_at': v.published_at.isoformat() if v.published_at else None,
                    'duration_seconds': v.duration_seconds or 0,
                    'thumbnail_url': v.thumbnail_url or '',
                    'is_short': bool(v.is_short) if v.is_short else False
                })
            except Exception as e:
                logger.warning("Error processing video", video_id=v.id, error=str(e))
                continue
        
        if not videos_data:
            raise HTTPException(
                status_code=404,
                detail="No valid videos found for growth analysis"
            )
        
        # Get analysis results
        analysis_results = job.result or {}
        
        # Perform growth analysis
        from app.services.growth_advisor import GrowthAdvisor
        growth_advisor = GrowthAdvisor()
        
        try:
            growth_analysis = growth_advisor.analyze_channel_growth(videos_data, analysis_results)
            
            logger.info("Growth analysis completed", 
                       job_id=job_id, 
                       growth_score=growth_analysis.get('growth_score', 0))
            
            return {
                'channel_id': channel_id,
                'job_id': job_id,
                'videos_analyzed': len(videos_data),
                'growth_analysis': growth_analysis
            }
        except Exception as e:
            logger.error("Error during growth analysis", job_id=job_id, error=str(e), exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"Error during growth analysis: {str(e)}"
            )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in growth advisor endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/upload-schedule")
async def get_upload_schedule(job_id: str):
    """
    Get upload schedule analysis and all videos with their upload times.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Found videos for upload schedule analysis", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Get analysis results for timing data
        analysis_results = job.result or {}
        timing_analysis = analysis_results.get('upload_timing', {})
        
        # Convert videos to dict format with timing information
        import pytz
        from datetime import datetime
        
        pkt = pytz.timezone('Asia/Karachi')
        utc = pytz.UTC
        
        videos_data = []
        for v in videos:
            try:
                # Parse published date
                published_at = v.published_at
                if published_at:
                    # Ensure UTC timezone
                    if published_at.tzinfo is None:
                        published_at_utc = utc.localize(published_at)
                    else:
                        published_at_utc = published_at.astimezone(utc)
                    
                    # Convert to Pakistan time
                    published_at_pkt = published_at_utc.astimezone(pkt)
                    
                    day_of_week = published_at_pkt.strftime('%A')
                    upload_time_pkt = published_at_pkt.strftime('%H:%M')
                    upload_date = published_at_pkt.strftime('%Y-%m-%d')
                    upload_datetime_full = published_at_pkt.strftime('%Y-%m-%d %H:%M:%S')
                    hour = published_at_pkt.hour
                else:
                    day_of_week = 'Unknown'
                    upload_time_pkt = 'Unknown'
                    upload_date = 'Unknown'
                    upload_datetime_full = 'Unknown'
                    hour = 0
                
                videos_data.append({
                    'id': v.id,
                    'title': v.title or '',
                    'thumbnail_url': v.thumbnail_url or '',
                    'view_count': v.view_count or 0,
                    'like_count': v.like_count or 0,
                    'comment_count': v.comment_count or 0,
                    'duration_seconds': v.duration_seconds or 0,
                    'is_short': bool(v.is_short) if v.is_short else False,
                    'video_type': 'Short' if v.is_short else 'Long',
                    'published_at_utc': published_at_utc.isoformat() if published_at else None,
                    'published_at_pkt': published_at_pkt.isoformat() if published_at else None,
                    'upload_date': upload_date,
                    'upload_time': upload_time_pkt,
                    'upload_datetime': upload_datetime_full,
                    'day_of_week': day_of_week,
                    'hour': hour,
                    'video_url': f"https://www.youtube.com/watch?v={v.id}"
                })
            except Exception as e:
                logger.warning("Error processing video for schedule", video_id=v.id, error=str(e))
                continue
        
        # Calculate day/hour breakdown
        from collections import Counter
        day_counts = Counter(v['day_of_week'] for v in videos_data if v['day_of_week'] != 'Unknown')
        hour_counts = Counter(v['hour'] for v in videos_data if v['hour'] is not None)
        
        # Get most active days
        most_active_days = [{'day': day, 'count': count} for day, count in day_counts.most_common(7)]
        
        # Get most active hours
        most_active_hours = [{'hour': hour, 'count': count, 'time': f"{hour:02d}:00"} 
                            for hour, count in hour_counts.most_common(24)]
        most_active_hours.sort(key=lambda x: x['count'], reverse=True)
        
        # Create day/hour breakdown matrix
        day_hour_matrix = {}
        days_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        for day in days_order:
            day_hour_matrix[day] = {}
            for hour in range(24):
                count = sum(1 for v in videos_data 
                          if v['day_of_week'] == day and v['hour'] == hour)
                day_hour_matrix[day][f"{hour:02d}:00"] = count
        
        # Calculate recommendations for best upload times
        recommendations = _calculate_upload_recommendations(videos_data)
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            'timing_summary': {
                'most_active_days': most_active_days,
                'most_active_hours': most_active_hours[:10],  # Top 10 hours
                'day_hour_breakdown': day_hour_matrix,
                'timezone': 'Asia/Karachi (PKT - UTC+5)',
                'best_upload_days': timing_analysis.get('best_upload_days', []),
                'best_upload_hours': timing_analysis.get('best_upload_hours', [])
            },
            'recommendations': recommendations,
            'videos': videos_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in upload schedule endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/revenue")
async def get_revenue_intelligence(job_id: str):
    """
    Get comprehensive revenue intelligence for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating revenue intelligence", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info for revenue engine
        channel_info = {
            'country': 'US',  # Default, could be extracted from channel data
            'niche': 'default'  # Default, could be analyzed from video content
        }
        
        # Initialize and run revenue engine
        revenue_engine = RevenueEngine(videos_data, channel_info)
        revenue_intelligence = revenue_engine.calculate_revenue_intelligence()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **revenue_intelligence
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in revenue intelligence endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/performance")
async def get_performance_analytics(job_id: str):
    """
    Get comprehensive performance analytics for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating performance analytics", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run performance analytics
        performance_engine = PerformanceAnalytics(videos_data, channel_info)
        performance_data = performance_engine.calculate_performance_analytics()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **performance_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in performance analytics endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/video-intelligence")
async def get_video_intelligence(job_id: str):
    """
    Get comprehensive video-level intelligence for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating video intelligence", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run video intelligence
        video_intelligence_engine = VideoIntelligence(videos_data, channel_info)
        intelligence_data = video_intelligence_engine.calculate_video_intelligence()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **intelligence_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in video intelligence endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/niche-intelligence")
async def get_niche_intelligence(job_id: str):
    """
    Get comprehensive niche intelligence for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating niche intelligence", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'description': v.description or '',
                'tags': v.tags if isinstance(v.tags, list) else (v.tags if v.tags else []),
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run niche intelligence
        niche_intelligence_engine = NicheIntelligence(videos_data, channel_info)
        intelligence_data = niche_intelligence_engine.calculate_niche_intelligence()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **intelligence_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in niche intelligence endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/monetization-modeling")
async def get_monetization_modeling(job_id: str):
    """
    Get comprehensive monetization modeling for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating monetization modeling", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run monetization modeling
        monetization_engine = MonetizationModeling(videos_data, channel_info)
        modeling_data = monetization_engine.calculate_monetization_modeling()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **modeling_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in monetization modeling endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/geographic-intelligence")
async def get_geographic_intelligence(job_id: str):
    """
    Get comprehensive geographic intelligence for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating geographic intelligence", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run geographic intelligence
        geo_engine = GeographicIntelligence(videos_data, channel_info)
        geo_data = geo_engine.calculate_geographic_intelligence()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **geo_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in geographic intelligence endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/risk-stability")
async def get_risk_stability_analysis(job_id: str):
    """
    Get comprehensive risk and stability analysis for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating risk and stability analysis", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'description': v.description or '',
                'tags': v.tags or '',
                'published_at': v.published_at.isoformat() if v.published_at else None,
                'duration_seconds': v.duration_seconds or 0,
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'thumbnail_url': v.thumbnail_url or '',
                'category_id': v.category_id or 0,
                'is_short': bool(v.is_short == 1),
            })
        
        # Prepare channel info
        channel_info = {
            'id': channel.id,
            'title': channel.title or '',
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0,
            'created_at': channel.created_at.isoformat() if channel.created_at else None,
            'country': 'US',  # Default
            'niche': 'default'  # Default
        }
        
        # Initialize and run risk stability analysis
        risk_stability_engine = RiskStabilityAnalysis(videos_data, channel_info)
        analysis_data = risk_stability_engine.calculate_risk_stability_analysis()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **analysis_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in risk & stability analysis endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/competitive-intelligence")
async def get_competitive_intelligence(job_id: str):
    """
    Get comprehensive competitive intelligence for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating competitive intelligence", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run competitive intelligence
        competitive_engine = CompetitiveIntelligence(videos_data, channel_info)
        competitive_data = competitive_engine.calculate_competitive_intelligence()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **competitive_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in competitive intelligence endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.get("/analysis/{job_id}/advanced-modeling")
async def get_advanced_modeling(job_id: str):
    """
    Get comprehensive advanced modeling and transparency for an analyzed channel.
    """
    db = SessionLocal()
    
    try:
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        
        if not job:
            logger.warning("Analysis job not found", job_id=job_id)
            raise HTTPException(status_code=404, detail="Analysis job not found")
        
        if job.status != "completed":
            logger.warning("Analysis job not completed", job_id=job_id, status=job.status)
            raise HTTPException(
                status_code=400,
                detail=f"Channel analysis is not completed. Status: {job.status}"
            )
        
        # Get channel ID
        channel_id = job.channel_id
        if not channel_id:
            logger.warning("Channel ID not found in job", job_id=job_id)
            raise HTTPException(status_code=404, detail="Channel ID not found in analysis job")
        
        # Get channel info
        from app.models.channel import Channel
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        
        if not channel:
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Get all videos from database
        videos = db.query(Video).filter(
            Video.channel_id == channel_id
        ).order_by(Video.published_at.desc()).all()
        
        if not videos:
            logger.info("No videos found for channel", channel_id=channel_id, job_id=job_id)
            raise HTTPException(
                status_code=404,
                detail="No videos found for this channel"
            )
        
        logger.info("Calculating advanced modeling", 
                   job_id=job_id, 
                   channel_id=channel_id, 
                   video_count=len(videos))
        
        # Convert videos to dict format
        videos_data = []
        for v in videos:
            videos_data.append({
                'id': v.id,
                'title': v.title or '',
                'view_count': v.view_count or 0,
                'like_count': v.like_count or 0,
                'comment_count': v.comment_count or 0,
                'published_at': v.published_at.isoformat() if v.published_at else None,
                'duration_seconds': v.duration_seconds or 0,
                'is_short': bool(v.is_short == 1),
                'category_id': v.category_id or 0
            })
        
        # Prepare channel info
        channel_info = {
            'subscriber_count': channel.subscriber_count or 0,
            'view_count': channel.view_count or 0,
            'video_count': channel.video_count or 0
        }
        
        # Initialize and run advanced modeling
        advanced_modeling_engine = AdvancedModeling(videos_data, channel_info)
        modeling_data = advanced_modeling_engine.calculate_advanced_modeling()
        
        return {
            'channel_id': channel_id,
            'job_id': job_id,
            'total_videos': len(videos_data),
            **modeling_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Unexpected error in advanced modeling endpoint", job_id=job_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    finally:
        db.close()


@router.post("/keyword-explorer", response_model=KeywordAnalysisJobResponse)
async def explore_keywords(request: KeywordExplorerRequest) -> KeywordAnalysisJobResponse:
    """
    Submit a keyword for exploration and analysis.
    
    Returns a job ID that can be used to check analysis status.
    """
    try:
        # Create analysis job
        job_id = str(uuid.uuid4())
        db = SessionLocal()
        
        try:
            job = KeywordAnalysisJob(
                id=job_id,
                base_keyword=request.keyword,
                region=request.region,
                status="pending",
                filters=request.filters or {}
            )
            db.add(job)
            db.commit()
            db.refresh(job)
        finally:
            db.close()
        
        # Start background task
        analyze_keyword_task.delay(job_id, request.keyword, request.region, request.filters or {})
        
        logger.info("Keyword exploration job created", job_id=job_id, keyword=request.keyword)
        
        return KeywordAnalysisJobResponse(
            job_id=job_id,
            status="pending",
            base_keyword=request.keyword,
            region=request.region,
            created_at=datetime.utcnow()
        )
        
    except Exception as e:
        logger.error("Failed to create keyword exploration job", error=str(e))
        raise HTTPException(status_code=500, detail=f"Failed to create keyword exploration job: {str(e)}")


@router.get("/keyword-explorer/{job_id}", response_model=KeywordAnalysisJobResponse)
async def get_keyword_job_status(job_id: str) -> KeywordAnalysisJobResponse:
    """Get keyword exploration job status."""
    db = SessionLocal()
    
    try:
        job = db.query(KeywordAnalysisJob).filter(KeywordAnalysisJob.id == job_id).first()
        
        if not job:
            raise HTTPException(status_code=404, detail="Keyword exploration job not found")
        
        return KeywordAnalysisJobResponse(
            job_id=job.id,
            status=job.status,
            base_keyword=job.base_keyword,
            region=job.region,
            created_at=job.created_at,
            completed_at=job.completed_at
        )
    finally:
        db.close()


@router.get("/keyword-explorer/{job_id}/result")
async def get_keyword_result(job_id: str) -> KeywordExplorerResult:
    """Get keyword exploration results for a completed job."""
    db = SessionLocal()
    
    try:
        job = db.query(KeywordAnalysisJob).filter(KeywordAnalysisJob.id == job_id).first()
        
        if not job:
            raise HTTPException(status_code=404, detail="Keyword exploration job not found")
        
        if job.status != "completed":
            raise HTTPException(
                status_code=400,
                detail=f"Keyword exploration job is not completed. Status: {job.status}"
            )
        
        if not job.result:
            raise HTTPException(status_code=404, detail="Keyword exploration results not available")
        
        return job.result
        
    finally:
        db.close()


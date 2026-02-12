"""Celery background tasks."""
import multiprocessing
import platform

# Ensure safe multiprocessing start method (must be before Celery imports)
# This prevents SIGSEGV crashes on macOS
try:
    if platform.system() == "Darwin":
        multiprocessing.set_start_method("spawn", force=True)
except RuntimeError:
    # Already set, ignore
    pass

from app.workers.celery_app import celery_app
from app.services.youtube_service import YouTubeService
from app.services.timing_analysis import TimingAnalysis
from app.services.frequency_analysis import FrequencyAnalysis
from app.services.metadata_miner import MetadataMiner
from app.services.clustering_engine import ClusteringEngine
from app.services.engagement_model import EngagementModel
from app.services.thumbnail_analyzer import ThumbnailAnalyzer
from app.services.shorts_long_comparison import ShortsLongComparison
from app.services.ranking_signals import RankingSignals
from app.services.strategy_generator import StrategyGenerator
from app.services.report_generator import ReportGenerator
from app.models.database import SessionLocal
from app.models.channel import Channel, Video, AnalysisJob
from app.config import settings
from app.utils.youtube_parser import extract_channel_id_from_url
from app.utils.logging import get_logger
from datetime import datetime
import uuid

logger = get_logger(__name__)


@celery_app.task(bind=True, max_retries=3)
def analyze_channel_task(self, job_id: str, channel_url: str):
    """Background task to analyze a YouTube channel."""
    db = SessionLocal()
    
    try:
        # Update job status
        job = db.query(AnalysisJob).filter(AnalysisJob.id == job_id).first()
        if not job:
            logger.error("Analysis job not found", job_id=job_id)
            return
        
        job.status = "processing"
        db.commit()
        
        logger.info("Starting channel analysis", job_id=job_id, channel_url=channel_url)
        
        # Initialize YouTube service
        if not settings.youtube_api_key:
            raise ValueError(
                "YouTube API key is required. Please set YOUTUBE_API_KEY in your .env file. "
                "Get an API key from: https://console.cloud.google.com/"
            )
        youtube_service = YouTubeService(settings.youtube_api_key)
        
        # Extract channel identifier
        channel_identifier = extract_channel_id_from_url(channel_url)
        if not channel_identifier:
            raise ValueError("Could not extract channel identifier from URL")
        
        # If it's a handle (starts with @), get the channel ID
        if channel_identifier.startswith('@'):
            try:
                channel_id = youtube_service.get_channel_id_from_handle(channel_identifier)
            except Exception as e:
                logger.warning("Failed to get channel ID from handle, using identifier", 
                             identifier=channel_identifier, error=str(e))
                channel_id = channel_identifier
        else:
            channel_id = channel_identifier
        
        # Get channel info
        channel_info = youtube_service.get_channel_info(channel_id)
        job.channel_id = channel_info['id']
        db.commit()
        
        # Check if channel exists in DB
        channel = db.query(Channel).filter(Channel.id == channel_info['id']).first()
        if not channel:
            channel = Channel(
                id=channel_info['id'],
                title=channel_info['title'],
                description=channel_info.get('description', ''),
                custom_url=channel_info.get('custom_url'),
                subscriber_count=channel_info.get('subscriber_count', 0),
                video_count=channel_info.get('video_count', 0),
                view_count=channel_info.get('view_count', 0),
            )
            db.add(channel)
            db.commit()
        else:
            # Update channel info
            channel.title = channel_info['title']
            channel.subscriber_count = channel_info.get('subscriber_count', 0)
            channel.video_count = channel_info.get('video_count', 0)
            channel.view_count = channel_info.get('view_count', 0)
            db.commit()
        
        # Fetch videos
        logger.info("Fetching videos", channel_id=channel_id)
        videos_data = youtube_service.get_channel_videos(
            channel_id,
            max_results=settings.max_videos_to_analyze
        )
        
        # Store videos in database
        for video_data in videos_data:
            video = db.query(Video).filter(Video.id == video_data['id']).first()
            if not video:
                from datetime import datetime as dt
                video = Video(
                    id=video_data['id'],
                    channel_id=channel_id,
                    title=video_data['title'],
                    description=video_data.get('description', ''),
                    tags=video_data.get('tags', []),
                    published_at=dt.fromisoformat(video_data['published_at'].replace('Z', '+00:00')),
                    duration_seconds=video_data.get('duration_seconds', 0),
                    view_count=video_data.get('view_count', 0),
                    like_count=video_data.get('like_count', 0),
                    comment_count=video_data.get('comment_count', 0),
                    thumbnail_url=video_data.get('thumbnail_url', ''),
                    category_id=video_data.get('category_id', 0),
                    is_short=video_data.get('is_short', 0),
                )
                db.add(video)
        
        db.commit()
        logger.info("Videos stored", count=len(videos_data))
        
        # Run analyses
        logger.info("Running analyses")
        
        try:
            timing_analysis = TimingAnalysis(videos_data).analyze()
        except Exception as e:
            logger.error("Timing analysis failed", error=str(e))
            timing_analysis = {}
        
        try:
            frequency_analysis = FrequencyAnalysis(videos_data).analyze()
        except Exception as e:
            logger.error("Frequency analysis failed", error=str(e))
            frequency_analysis = {}
        
        try:
            metadata_analysis = MetadataMiner(videos_data).analyze()
        except Exception as e:
            logger.error("Metadata analysis failed", error=str(e))
            metadata_analysis = {}
        
        try:
            topic_clusters = ClusteringEngine(videos_data, n_clusters=5).analyze()
        except Exception as e:
            logger.error("Clustering failed", error=str(e))
            topic_clusters = []
        
        try:
            engagement_analysis = EngagementModel(videos_data).analyze()
        except Exception as e:
            logger.error("Engagement analysis failed", error=str(e))
            engagement_analysis = {}
        
        try:
            shorts_long_comparison = ShortsLongComparison(videos_data).analyze()
        except Exception as e:
            logger.error("Shorts/Long comparison failed", error=str(e))
            shorts_long_comparison = {}
        
        # Thumbnail analysis can cause segfaults - wrap in try/except and make it optional
        try:
            thumbnail_analysis = ThumbnailAnalyzer(videos_data).analyze()
        except (SystemError, MemoryError, OSError) as e:
            logger.error("Thumbnail analysis failed (possibly segfault)", error=str(e))
            thumbnail_analysis = {
                'dominant_colors': [],
                'face_presence_rate': 0.0,
                'text_density_avg': 0.0,
                'brightness_avg': 0.0,
                'contrast_avg': 0.0,
            }
        except Exception as e:
            logger.error("Thumbnail analysis failed", error=str(e))
            thumbnail_analysis = {
                'dominant_colors': [],
                'face_presence_rate': 0.0,
                'text_density_avg': 0.0,
                'brightness_avg': 0.0,
                'contrast_avg': 0.0,
            }
        
        try:
            ranking_signals = RankingSignals(videos_data).analyze()
        except Exception as e:
            logger.error("Ranking signals analysis failed", error=str(e))
            ranking_signals = {}
        
        # Generate strategy
        strategy_blueprint = StrategyGenerator(
            timing_analysis,
            frequency_analysis,
            metadata_analysis,
            topic_clusters,
            engagement_analysis,
            shorts_long_comparison,
            thumbnail_analysis,
            ranking_signals,
        ).generate()
        
        # Generate charts and report
        logger.info("Generating charts and report")
        report_generator = ReportGenerator(
            channel_info,
            videos_data,
            timing_analysis,
            frequency_analysis,
            metadata_analysis,
            topic_clusters,
            engagement_analysis,
            shorts_long_comparison,
            thumbnail_analysis,
            ranking_signals,
            strategy_blueprint,
        )
        
        charts = report_generator.generate_charts()
        
        # Compile results
        result = {
            "channel_id": channel_id,
            "channel_title": channel_info['title'],
            "videos_analyzed": len(videos_data),
            "analysis_date": datetime.utcnow().isoformat(),
            "upload_timing": timing_analysis,
            "publishing_frequency": frequency_analysis,
            "metadata": metadata_analysis,
            "topic_clusters": topic_clusters,
            "engagement": engagement_analysis,
            "shorts_vs_long": shorts_long_comparison,
            "thumbnails": thumbnail_analysis,
            "ranking_signals": ranking_signals,
            "strategy_blueprint": strategy_blueprint,
            "charts": charts,
        }
        
        # Update job with results
        job.status = "completed"
        job.result = result
        job.completed_at = datetime.utcnow()
        db.commit()
        
        logger.info("Analysis completed", job_id=job_id)
        
    except Exception as e:
        logger.error("Analysis failed", job_id=job_id, error=str(e), exc_info=True)
        
        # Update job with error
        job.status = "failed"
        job.error_message = str(e)
        db.commit()
        
        # Retry if not max retries
        if self.request.retries < self.max_retries:
            raise self.retry(exc=e)
        
    finally:
        db.close()


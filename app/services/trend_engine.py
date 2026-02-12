"""Trending keyword detection engine."""
from typing import Dict, Any, List
from datetime import datetime, timedelta
from app.utils.logging import get_logger

logger = get_logger(__name__)


class TrendEngine:
    """Detect trending keywords and calculate trend scores."""
    
    def __init__(self, youtube_service):
        self.youtube_service = youtube_service
    
    async def analyze_trend(
        self, 
        keyword: str, 
        search_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Analyze if a keyword is trending.
        
        Returns:
            Dictionary with trend_score, trend_velocity, is_trending
        """
        try:
            # Get upload frequency for different time periods
            upload_freq_7d = await self._get_upload_frequency(keyword, days=7)
            upload_freq_30d = search_data.get('metrics', {}).get('upload_frequency_30d', 0) or 0
            
            # Calculate trend velocity
            if upload_freq_30d > 0:
                velocity = (upload_freq_7d / (upload_freq_30d / 30 * 7)) if upload_freq_30d > 0 else 0
            else:
                velocity = upload_freq_7d / 7 if upload_freq_7d > 0 else 0
            
            # Calculate trend score (0-100)
            trend_score = self._calculate_trend_score(upload_freq_7d, upload_freq_30d, velocity)
            
            # Determine if trending (velocity > 1.5 or recent spike)
            is_trending = velocity > 1.5 or upload_freq_7d > 10
            
            return {
                'trend_score': trend_score,
                'trend_velocity': round(velocity, 2),
                'is_trending': is_trending,
                'upload_frequency_7d': upload_freq_7d,
                'upload_frequency_30d': upload_freq_30d
            }
            
        except Exception as e:
            logger.error("Error analyzing trend", keyword=keyword, error=str(e))
            return {
                'trend_score': 0.0,
                'trend_velocity': 0.0,
                'is_trending': False,
                'upload_frequency_7d': 0,
                'upload_frequency_30d': 0
            }
    
    async def _get_upload_frequency(self, keyword: str, days: int = 7) -> int:
        """Get upload frequency for a specific time period."""
        try:
            # Search for recent videos
            request = self.youtube_service.youtube.search().list(
                part='id,snippet',
                q=keyword,
                type='video',
                maxResults=50,
                order='date',
                publishedAfter=(datetime.utcnow() - timedelta(days=days)).isoformat() + 'Z'
            )
            
            response = self.youtube_service._make_request(request)
            return len(response.get('items', []))
            
        except Exception as e:
            logger.warning("Error getting upload frequency", keyword=keyword, error=str(e))
            return 0
    
    def _calculate_trend_score(
        self, 
        upload_freq_7d: int, 
        upload_freq_30d: int, 
        velocity: float
    ) -> float:
        """Calculate trend score based on upload patterns."""
        try:
            # Base score from recent uploads
            recent_score = min(upload_freq_7d / 20.0, 1.0) * 50  # Max 50 points
            
            # Velocity score
            velocity_score = min(velocity / 3.0, 1.0) * 50  # Max 50 points
            
            trend_score = recent_score + velocity_score
            
            return round(min(trend_score, 100), 2)
            
        except Exception as e:
            logger.error("Error calculating trend score", error=str(e))
            return 0.0


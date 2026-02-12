"""YouTube data scraper for keyword analysis."""
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import httpx
from app.services.youtube_service import YouTubeService
from app.utils.logging import get_logger

logger = get_logger(__name__)


class YouTubeScraper:
    """Scrape YouTube data for keyword analysis."""
    
    def __init__(self, youtube_service: YouTubeService):
        self.youtube_service = youtube_service
        self.client = httpx.AsyncClient(timeout=30.0)
    
    async def search_keyword(
        self, 
        keyword: str, 
        max_results: int = 50,
        region: str = "US"
    ) -> Dict[str, Any]:
        """
        Search YouTube for a keyword and return analysis data.
        
        Returns:
            Dictionary with search results, video data, and metrics
        """
        try:
            # Search for videos
            search_results = self._search_videos(keyword, max_results, region)
            
            if not search_results or len(search_results) == 0:
                return self._empty_result(keyword)
            
            # Get detailed video information
            video_ids = [item['id']['videoId'] for item in search_results if 'videoId' in item.get('id', {})]
            
            if not video_ids:
                return self._empty_result(keyword)
            
            # Fetch video details
            videos = self.youtube_service.get_videos_details(video_ids[:max_results])
            
            if not videos:
                return self._empty_result(keyword)
            
            # Calculate metrics
            metrics = self._calculate_metrics(videos, keyword)
            
            return {
                'keyword': keyword,
                'total_results': len(search_results),
                'videos_analyzed': len(videos),
                'videos': videos[:10],  # Top 10 for detailed analysis
                'metrics': metrics,
                'search_date': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error("Error searching keyword", keyword=keyword, error=str(e))
            return self._empty_result(keyword)
    
    async def _search_videos(self, keyword: str, max_results: int, region: str) -> List[Dict[str, Any]]:
        """Search YouTube videos using the API."""
        try:
            request = self.youtube_service.youtube.search().list(
                part='id,snippet',
                q=keyword,
                type='video',
                maxResults=min(max_results, 50),
                regionCode=region,
                order='relevance'
            )
            
            response = self.youtube_service._make_request(request)
            return response.get('items', [])
            
        except Exception as e:
            logger.error("Error in YouTube search", keyword=keyword, error=str(e))
            return []
    
    def _calculate_metrics(self, videos: List[Dict[str, Any]], keyword: str) -> Dict[str, Any]:
        """Calculate metrics from video data."""
        if not videos:
            return {
                'avg_views': 0.0,
                'avg_likes': 0.0,
                'avg_comments': 0.0,
                'avg_subscribers': 0.0,
                'keyword_in_title_count': 0,
                'keyword_in_tags_count': 0,
                'upload_frequency_30d': 0,
                'avg_engagement_rate': 0.0
            }
        
        keyword_lower = keyword.lower()
        total_views = 0
        total_likes = 0
        total_comments = 0
        keyword_in_title = 0
        keyword_in_tags = 0
        
        # Count recent uploads (last 30 days)
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        recent_uploads = 0
        
        for video in videos:
            views = video.get('view_count', 0)
            likes = video.get('like_count', 0)
            comments = video.get('comment_count', 0)
            
            total_views += views
            total_likes += likes
            total_comments += comments
            
            # Check keyword in title
            title = video.get('title', '').lower()
            if keyword_lower in title:
                keyword_in_title += 1
            
            # Check keyword in tags
            tags = [tag.lower() for tag in video.get('tags', [])]
            if any(keyword_lower in tag for tag in tags):
                keyword_in_tags += 1
            
            # Check upload date
            try:
                published_at = datetime.fromisoformat(
                    video.get('published_at', '').replace('Z', '+00:00')
                )
                if published_at >= thirty_days_ago:
                    recent_uploads += 1
            except:
                pass
        
        video_count = len(videos)
        avg_views = total_views / video_count if video_count > 0 else 0
        avg_likes = total_likes / video_count if video_count > 0 else 0
        avg_comments = total_comments / video_count if video_count > 0 else 0
        
        # Calculate engagement rate
        avg_engagement_rate = 0.0
        if avg_views > 0:
            avg_engagement_rate = ((avg_likes + avg_comments) / avg_views)
        
        return {
            'avg_views': float(avg_views),
            'avg_likes': float(avg_likes),
            'avg_comments': float(avg_comments),
            'keyword_in_title_count': keyword_in_title,
            'keyword_in_title_ratio': keyword_in_title / video_count if video_count > 0 else 0.0,
            'keyword_in_tags_count': keyword_in_tags,
            'keyword_in_tags_ratio': keyword_in_tags / video_count if video_count > 0 else 0.0,
            'upload_frequency_30d': recent_uploads,
            'avg_engagement_rate': float(avg_engagement_rate)
        }
    
    def _empty_result(self, keyword: str) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'keyword': keyword,
            'total_results': 0,
            'videos_analyzed': 0,
            'videos': [],
            'metrics': {
                'avg_views': 0.0,
                'avg_likes': 0.0,
                'avg_comments': 0.0,
                'keyword_in_title_ratio': 0.0,
                'keyword_in_tags_ratio': 0.0,
                'upload_frequency_30d': 0,
                'avg_engagement_rate': 0.0
            },
            'search_date': datetime.utcnow().isoformat()
        }
    
    async def close(self):
        """Close HTTP client."""
        await self.client.aclose()


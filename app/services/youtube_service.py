"""YouTube Data API v3 service with rate limiting and retry logic."""
import asyncio
from typing import List, Dict, Optional, Any
from datetime import datetime
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from cachetools import TTLCache
import time

from app.config import settings
from app.utils.logging import get_logger

logger = get_logger(__name__)

# Cache for API responses (5 minute TTL)
cache = TTLCache(maxsize=1000, ttl=300)


class YouTubeService:
    """YouTube Data API service with rate limiting."""
    
    def __init__(self, api_key: str):
        if not api_key or api_key == "your_youtube_api_key_here":
            raise ValueError(
                "YouTube API key is required. Please set YOUTUBE_API_KEY in your .env file. "
                "Get an API key from: https://console.cloud.google.com/"
            )
        self.api_key = api_key
        self.youtube = build('youtube', 'v3', developerKey=api_key)
        self.last_request_time = 0
        self.min_request_interval = 0.1  # 100ms between requests to respect rate limits
        
    def _rate_limit(self):
        """Enforce rate limiting."""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        if time_since_last < self.min_request_interval:
            time.sleep(self.min_request_interval - time_since_last)
        self.last_request_time = time.time()
    
    def _make_request(self, request):
        """Make API request with retry logic."""
        self._rate_limit()
        
        # Manual retry logic to avoid decorator issues with HttpRequest objects
        max_retries = 3
        for attempt in range(max_retries):
            try:
                return request.execute()
            except HttpError as e:
                if e.resp.status == 403:
                    logger.error("YouTube API quota exceeded or access denied", error=str(e))
                    raise
                elif e.resp.status == 404:
                    logger.warning("Resource not found", error=str(e))
                    raise
                else:
                    if attempt < max_retries - 1:
                        wait_time = 2 ** attempt
                        logger.warning(
                            "API request failed, retrying",
                            error=str(e),
                            status=e.resp.status,
                            attempt=attempt + 1,
                            wait_seconds=wait_time
                        )
                        time.sleep(wait_time)
                    else:
                        logger.error("API request failed after retries", error=str(e), status=e.resp.status)
                        raise
            except Exception as e:
                if attempt < max_retries - 1:
                    wait_time = 2 ** attempt
                    logger.warning(
                        "Unexpected error in API request, retrying",
                        error=str(e),
                        error_type=type(e).__name__,
                        attempt=attempt + 1,
                        wait_seconds=wait_time
                    )
                    time.sleep(wait_time)
                else:
                    logger.error("Unexpected error in API request after retries", error=str(e), error_type=type(e).__name__)
                    raise
        
        # Should never reach here, but just in case
        raise Exception("Failed to execute request after retries")
    
    def get_channel_info(self, channel_id: str) -> Dict[str, Any]:
        """Get channel information."""
        cache_key = f"channel_{channel_id}"
        if cache_key in cache:
            return cache[cache_key]
        
        response = None
        
        # If it's a handle (starts with @), get the actual channel ID first
        if channel_id.startswith('@'):
            try:
                actual_channel_id = self.get_channel_id_from_handle(channel_id)
                # Now use the actual channel ID
                request = self.youtube.channels().list(
                    part='snippet,statistics,contentDetails',
                    id=actual_channel_id
                )
                response = self._make_request(request)
            except Exception as e:
                logger.warning("Failed to get channel ID from handle", handle=channel_id, error=str(e))
        
        # If not a handle or handle lookup failed, try as channel ID
        if not response or not response.get('items'):
            try:
                request = self.youtube.channels().list(
                    part='snippet,statistics,contentDetails',
                    id=channel_id
                )
                response = self._make_request(request)
            except Exception as e:
                logger.warning("Failed to get channel by ID", channel_id=channel_id, error=str(e))
        
        # If still not found, try as username (legacy API)
        if not response or not response.get('items'):
            try:
                request = self.youtube.channels().list(
                    part='snippet,statistics,contentDetails',
                    forUsername=channel_id
                )
                response = self._make_request(request)
            except Exception as e:
                logger.warning("Failed to get channel by username", username=channel_id, error=str(e))
        
        # If still not found, try searching for it as a handle (without @)
        if not response or not response.get('items'):
            try:
                # Try with @ prefix
                handle_with_at = f"@{channel_id}" if not channel_id.startswith('@') else channel_id
                actual_channel_id = self.get_channel_id_from_handle(handle_with_at)
                request = self.youtube.channels().list(
                    part='snippet,statistics,contentDetails',
                    id=actual_channel_id
                )
                response = self._make_request(request)
            except Exception as e:
                logger.warning("Failed to get channel by handle search", handle=channel_id, error=str(e))
        
        if not response or not response.get('items'):
            raise ValueError(f"Channel not found: {channel_id}")
        
        channel_data = response['items'][0]
        result = {
            'id': channel_data['id'],
            'title': channel_data['snippet']['title'],
            'description': channel_data['snippet'].get('description', ''),
            'custom_url': channel_data['snippet'].get('customUrl'),
            'subscriber_count': int(channel_data['statistics'].get('subscriberCount', 0)),
            'video_count': int(channel_data['statistics'].get('videoCount', 0)),
            'view_count': int(channel_data['statistics'].get('viewCount', 0)),
        }
        
        cache[cache_key] = result
        return result
    
    def get_channel_id_from_handle(self, handle: str) -> str:
        """Get channel ID from handle (e.g., @channelname)."""
        # Remove @ if present
        handle = handle.lstrip('@')
        
        try:
            request = self.youtube.search().list(
                part='snippet',
                q=handle,
                type='channel',
                maxResults=1
            )
            response = self._make_request(request)
            
            if response.get('items'):
                return response['items'][0]['snippet']['channelId']
            
            raise ValueError(f"Channel handle not found: {handle}")
        except Exception as e:
            logger.error("Failed to get channel ID from handle", handle=handle, error=str(e))
            raise
    
    def get_channel_videos(
        self, 
        channel_id: str, 
        max_results: Optional[int] = None,
        published_after: Optional[datetime] = None
    ) -> List[Dict[str, Any]]:
        """Fetch videos from a channel. If max_results is None, fetches all videos."""
        all_videos = []
        next_page_token = None
        
        try:
            # First, get uploads playlist ID
            channel_info = self.get_channel_info(channel_id)
            request = self.youtube.channels().list(
                part='contentDetails',
                id=channel_id
            )
            response = self._make_request(request)
            
            if not response.get('items'):
                raise ValueError(f"Channel not found: {channel_id}")
            
            uploads_playlist_id = response['items'][0]['contentDetails']['relatedPlaylists']['uploads']
            
            # Fetch videos from uploads playlist
            # Continue until no more pages or max_results is reached (if specified)
            while True:
                # Determine how many results to request in this page
                if max_results is None:
                    # Fetch all videos - request max 50 per page (YouTube API limit)
                    page_max_results = 50
                else:
                    # Fetch up to max_results, but no more than remaining needed
                    remaining = max_results - len(all_videos)
                    if remaining <= 0:
                        break
                    page_max_results = min(50, remaining)  # YouTube API max is 50 per page
                
                request = self.youtube.playlistItems().list(
                    part='snippet,contentDetails',
                    playlistId=uploads_playlist_id,
                    maxResults=page_max_results,
                    pageToken=next_page_token
                )
                response = self._make_request(request)
                
                video_ids = [item['contentDetails']['videoId'] for item in response.get('items', [])]
                
                if not video_ids:
                    break
                
                # Get detailed video information
                videos_data = self.get_videos_details(video_ids)
                all_videos.extend(videos_data)
                
                next_page_token = response.get('nextPageToken')
                if not next_page_token:
                    # No more pages available
                    break
                
                # Filter by published_after if specified (do this after each page to save memory)
                if published_after:
                    all_videos = [
                        v for v in all_videos 
                        if datetime.fromisoformat(v['published_at'].replace('Z', '+00:00')) >= published_after
                    ]
            
            logger.info("Fetched videos from channel", 
                       channel_id=channel_id, 
                       count=len(all_videos),
                       max_requested=max_results)
            
            # If max_results was specified, return only that many
            if max_results is not None:
                return all_videos[:max_results]
            return all_videos
            
        except Exception as e:
            logger.error("Failed to fetch channel videos", 
                        channel_id=channel_id, 
                        error=str(e))
            raise
    
    def get_videos_details(self, video_ids: List[str]) -> List[Dict[str, Any]]:
        """Get detailed information for multiple videos."""
        if not video_ids:
            return []
        
        all_videos = []
        # Process in batches of 50 (API limit)
        for i in range(0, len(video_ids), 50):
            batch = video_ids[i:i+50]
            
            try:
                request = self.youtube.videos().list(
                    part='snippet,statistics,contentDetails',
                    id=','.join(batch)
                )
                response = self._make_request(request)
                
                for item in response.get('items', []):
                    duration_str = item['contentDetails'].get('duration', 'PT0S')
                    duration_seconds = self._parse_duration(duration_str)
                    
                    video_data = {
                        'id': item['id'],
                        'title': item['snippet']['title'],
                        'description': item['snippet'].get('description', ''),
                        'tags': item['snippet'].get('tags', []),
                        'published_at': item['snippet']['publishedAt'],
                        'duration_seconds': duration_seconds,
                        'view_count': int(item['statistics'].get('viewCount', 0)),
                        'like_count': int(item['statistics'].get('likeCount', 0)),
                        'comment_count': int(item['statistics'].get('commentCount', 0)),
                        'thumbnail_url': item['snippet']['thumbnails'].get('high', {}).get('url', ''),
                        'category_id': int(item['snippet'].get('categoryId', 0)),
                        'is_short': 1 if duration_seconds <= 60 else 0,
                    }
                    all_videos.append(video_data)
                    
            except Exception as e:
                logger.warning("Failed to fetch video details for batch", 
                             batch_size=len(batch), 
                             error=str(e))
                continue
        
        return all_videos
    
    @staticmethod
    def _parse_duration(duration_str: str) -> int:
        """Parse ISO 8601 duration string to seconds."""
        import re
        pattern = r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?'
        match = re.match(pattern, duration_str)
        if not match:
            return 0
        
        hours = int(match.group(1) or 0)
        minutes = int(match.group(2) or 0)
        seconds = int(match.group(3) or 0)
        
        return hours * 3600 + minutes * 60 + seconds


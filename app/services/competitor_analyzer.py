"""Competitor keyword analysis."""
from typing import List, Dict, Any
from collections import Counter
import re
from app.services.youtube_service import YouTubeService
from app.utils.logging import get_logger

logger = get_logger(__name__)


class CompetitorAnalyzer:
    """Analyze competitor channels for keyword insights."""
    
    def __init__(self, youtube_service: YouTubeService):
        self.youtube_service = youtube_service
    
    async def analyze_channel_keywords(
        self, 
        channel_url: str, 
        max_videos: int = 50
    ) -> Dict[str, Any]:
        """
        Analyze keywords used by a competitor channel.
        
        Returns:
            Dictionary with keyword frequency, top keywords, and insights
        """
        try:
            # Get channel ID
            channel_id = extract_channel_id_from_url(channel_url)
            if not channel_id:
                # Try to resolve handle
                if channel_url.startswith('@') or '@' in channel_url:
                    channel_id = self.youtube_service.get_channel_id_from_handle(channel_url)
                else:
                    raise ValueError(f"Could not extract channel ID from: {channel_url}")
            
            # Fetch channel videos
            videos = self.youtube_service.get_channel_videos(
                channel_id, 
                max_results=max_videos
            )
            
            if not videos:
                return self._empty_result()
            
            # Extract keywords
            title_keywords = self._extract_title_keywords(videos)
            tag_keywords = self._extract_tag_keywords(videos)
            description_keywords = self._extract_description_keywords(videos)
            
            # Combine and rank
            all_keywords = self._combine_keywords(title_keywords, tag_keywords, description_keywords)
            
            # Identify high-performing keywords
            high_performers = self._identify_high_performers(videos, all_keywords)
            
            # Find underserved keywords
            underserved = self._find_underserved_keywords(videos, all_keywords)
            
            return {
                'channel_id': channel_id,
                'videos_analyzed': len(videos),
                'top_keywords': all_keywords[:50],
                'title_keywords': title_keywords[:30],
                'tag_keywords': tag_keywords[:30],
                'description_keywords': description_keywords[:30],
                'high_performing_keywords': high_performers[:20],
                'underserved_keywords': underserved[:20],
                'total_unique_keywords': len(all_keywords)
            }
            
        except Exception as e:
            logger.error("Error analyzing competitor keywords", channel_url=channel_url, error=str(e))
            return self._empty_result()
    
    def _extract_title_keywords(self, videos: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Extract and count keywords from video titles."""
        all_keywords = []
        
        for video in videos:
            title = video.get('title', '')
            words = self._extract_words(title)
            all_keywords.extend(words)
        
        # Count and rank
        counter = Counter(all_keywords)
        return [
            {'keyword': kw, 'count': count, 'frequency': count / len(videos)}
            for kw, count in counter.most_common(100)
        ]
    
    def _extract_tag_keywords(self, videos: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Extract and count keywords from video tags."""
        all_keywords = []
        
        for video in videos:
            tags = video.get('tags', [])
            for tag in tags:
                words = self._extract_words(tag)
                all_keywords.extend(words)
        
        counter = Counter(all_keywords)
        return [
            {'keyword': kw, 'count': count, 'frequency': count / len(videos)}
            for kw, count in counter.most_common(100)
        ]
    
    def _extract_description_keywords(self, videos: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Extract keywords from video descriptions (first 500 chars)."""
        all_keywords = []
        
        for video in videos:
            description = video.get('description', '')[:500]  # First 500 chars
            words = self._extract_words(description)
            all_keywords.extend(words)
        
        counter = Counter(all_keywords)
        return [
            {'keyword': kw, 'count': count, 'frequency': count / len(videos)}
            for kw, count in counter.most_common(100)
        ]
    
    def _extract_words(self, text: str) -> List[str]:
        """Extract meaningful words from text."""
        if not text:
            return []
        
        # Remove special characters, keep alphanumeric and spaces
        cleaned = re.sub(r'[^\w\s]', ' ', text.lower())
        
        # Split into words
        words = cleaned.split()
        
        # Filter stop words and short words
        stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
            'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
            'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that',
            'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'how',
            'what', 'when', 'where', 'why', 'which', 'who'
        }
        
        filtered = [w for w in words if len(w) > 2 and w not in stop_words]
        
        # Also include 2-3 word phrases
        phrases = []
        for i in range(len(filtered) - 1):
            phrases.append(f"{filtered[i]} {filtered[i+1]}")
        for i in range(len(filtered) - 2):
            phrases.append(f"{filtered[i]} {filtered[i+1]} {filtered[i+2]}")
        
        return filtered + phrases
    
    def _combine_keywords(
        self, 
        title_kw: List[Dict], 
        tag_kw: List[Dict], 
        desc_kw: List[Dict]
    ) -> List[Dict[str, Any]]:
        """Combine keywords from all sources with weighted scoring."""
        keyword_scores = {}
        
        # Weight: titles > tags > descriptions
        for kw_data in title_kw:
            kw = kw_data['keyword']
            keyword_scores[kw] = keyword_scores.get(kw, 0) + kw_data['count'] * 3
        
        for kw_data in tag_kw:
            kw = kw_data['keyword']
            keyword_scores[kw] = keyword_scores.get(kw, 0) + kw_data['count'] * 2
        
        for kw_data in desc_kw:
            kw = kw_data['keyword']
            keyword_scores[kw] = keyword_scores.get(kw, 0) + kw_data['count'] * 1
        
        # Sort by score
        sorted_keywords = sorted(
            keyword_scores.items(), 
            key=lambda x: x[1], 
            reverse=True
        )
        
        return [
            {'keyword': kw, 'score': score}
            for kw, score in sorted_keywords
        ]
    
    def _identify_high_performers(
        self, 
        videos: List[Dict[str, Any]], 
        keywords: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """Identify keywords that appear in high-performing videos."""
        # Sort videos by views
        sorted_videos = sorted(videos, key=lambda v: v.get('view_count', 0), reverse=True)
        top_10_percent = sorted_videos[:max(1, len(sorted_videos) // 10)]
        
        # Extract keywords from top performers
        top_keywords = []
        for video in top_10_percent:
            title = video.get('title', '').lower()
            tags = [t.lower() for t in video.get('tags', [])]
            
            for kw_data in keywords[:50]:  # Check top 50 keywords
                kw = kw_data['keyword'].lower()
                if kw in title or any(kw in tag for tag in tags):
                    top_keywords.append({
                        'keyword': kw_data['keyword'],
                        'video_views': video.get('view_count', 0),
                        'video_id': video.get('id')
                    })
        
        # Deduplicate and sort
        seen = set()
        unique = []
        for item in top_keywords:
            if item['keyword'] not in seen:
                seen.add(item['keyword'])
                unique.append(item)
        
        return sorted(unique, key=lambda x: x['video_views'], reverse=True)
    
    def _find_underserved_keywords(
        self, 
        videos: List[Dict[str, Any]], 
        keywords: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """Find keywords that are used but have low-performing videos."""
        # Sort videos by views
        sorted_videos = sorted(videos, key=lambda v: v.get('view_count', 0))
        bottom_50_percent = sorted_videos[:len(sorted_videos) // 2]
        
        # Find keywords in low performers
        underserved = []
        for video in bottom_50_percent:
            title = video.get('title', '').lower()
            for kw_data in keywords[:30]:
                kw = kw_data['keyword'].lower()
                if kw in title and video.get('view_count', 0) < 10000:
                    underserved.append({
                        'keyword': kw_data['keyword'],
                        'video_views': video.get('view_count', 0),
                        'opportunity': 'Low competition, potential for improvement'
                    })
        
        return underserved[:20]
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'channel_id': None,
            'videos_analyzed': 0,
            'top_keywords': [],
            'title_keywords': [],
            'tag_keywords': [],
            'description_keywords': [],
            'high_performing_keywords': [],
            'underserved_keywords': [],
            'total_unique_keywords': 0
        }


"""Shorts vs Long-form video comparison analysis."""
import pandas as pd
import numpy as np
from typing import List, Dict, Any
from app.utils.logging import get_logger

logger = get_logger(__name__)


class ShortsLongComparison:
    """Compare Shorts vs Long-form video strategies."""
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
        self.df = self._prepare_dataframe()
    
    def _prepare_dataframe(self) -> pd.DataFrame:
        """Prepare DataFrame from video data."""
        data = []
        for video in self.videos:
            duration = video.get('duration_seconds', 0)
            views = video.get('view_count', 0)
            likes = video.get('like_count', 0)
            comments = video.get('comment_count', 0)
            is_short = video.get('is_short', 0)
            
            if duration > 0:
                view_efficiency = views / (duration / 60)  # views per minute
            else:
                view_efficiency = 0
            
            engagement = likes + comments
            engagement_rate = engagement / views if views > 0 else 0
            
            data.append({
                'video_id': video.get('id'),
                'is_short': is_short,
                'views': views,
                'duration_seconds': duration,
                'view_efficiency': view_efficiency,
                'engagement': engagement,
                'engagement_rate': engagement_rate,
                'title': video.get('title', ''),
                'tags': video.get('tags', []),
            })
        
        return pd.DataFrame(data)
    
    def analyze(self) -> Dict[str, Any]:
        """Perform complete comparison analysis."""
        if self.df.empty:
            return self._empty_result()
        
        shorts_df = self.df[self.df['is_short'] == 1]
        long_df = self.df[self.df['is_short'] == 0]
        
        return {
            'shorts_view_efficiency': self._calculate_view_efficiency(shorts_df),
            'long_view_efficiency': self._calculate_view_efficiency(long_df),
            'shorts_avg_views': float(shorts_df['views'].mean()) if not shorts_df.empty else 0.0,
            'long_avg_views': float(long_df['views'].mean()) if not long_df.empty else 0.0,
            'shorts_avg_engagement_rate': float(shorts_df['engagement_rate'].mean()) if not shorts_df.empty else 0.0,
            'long_avg_engagement_rate': float(long_df['engagement_rate'].mean()) if not long_df.empty else 0.0,
            'topic_differences': self._analyze_topic_differences(shorts_df, long_df),
            'timing_differences': self._analyze_timing_differences(),
        }
    
    def _calculate_view_efficiency(self, df: pd.DataFrame) -> float:
        """Calculate views per minute efficiency."""
        if df.empty:
            return 0.0
        
        efficiencies = df['view_efficiency'].replace([np.inf, -np.inf], 0)
        return float(efficiencies.mean())
    
    def _analyze_topic_differences(self, shorts_df: pd.DataFrame, long_df: pd.DataFrame) -> Dict[str, Any]:
        """Analyze topic differences between Shorts and Long-form."""
        from collections import Counter
        
        # Extract keywords from titles
        shorts_keywords = self._extract_keywords_from_titles(shorts_df)
        long_keywords = self._extract_keywords_from_titles(long_df)
        
        # Get unique keywords
        shorts_unique = set(shorts_keywords) - set(long_keywords)
        long_unique = set(long_keywords) - set(shorts_keywords)
        
        return {
            'shorts_unique_keywords': list(shorts_unique)[:10],
            'long_unique_keywords': list(long_unique)[:10],
            'common_keywords': list(set(shorts_keywords) & set(long_keywords))[:10],
        }
    
    def _extract_keywords_from_titles(self, df: pd.DataFrame) -> List[str]:
        """Extract keywords from video titles."""
        import re
        from collections import Counter
        
        stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
            'this', 'that', 'i', 'you', 'he', 'she', 'it', 'we', 'they'
        }
        
        all_words = []
        for title in df['title'].dropna():
            words = re.findall(r'\b[a-z]+\b', title.lower())
            all_words.extend([w for w in words if w not in stop_words and len(w) > 2])
        
        counter = Counter(all_words)
        return [word for word, _ in counter.most_common(20)]
    
    def _analyze_timing_differences(self) -> Dict[str, Any]:
        """Analyze timing differences between Shorts and Long-form."""
        # This would require publish time data
        # For now, return placeholder
        return {
            'shorts_preferred_days': [],
            'long_preferred_days': [],
            'shorts_preferred_hours': [],
            'long_preferred_hours': [],
        }
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'shorts_view_efficiency': 0.0,
            'long_view_efficiency': 0.0,
            'shorts_avg_views': 0.0,
            'long_avg_views': 0.0,
            'shorts_avg_engagement_rate': 0.0,
            'long_avg_engagement_rate': 0.0,
            'topic_differences': {},
            'timing_differences': {},
        }


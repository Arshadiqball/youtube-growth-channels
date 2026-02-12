"""Ranking pattern signals analysis."""
import pandas as pd
import numpy as np
from typing import List, Dict, Any
from collections import Counter
from app.utils.logging import get_logger

logger = get_logger(__name__)


class RankingSignals:
    """Identify ranking pattern signals."""
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
        self.df = self._prepare_dataframe()
    
    def _prepare_dataframe(self) -> pd.DataFrame:
        """Prepare DataFrame from video data."""
        data = []
        for video in self.videos:
            data.append({
                'video_id': video.get('id'),
                'views': video.get('view_count', 0),
                'likes': video.get('like_count', 0),
                'comments': video.get('comment_count', 0),
                'title': video.get('title', ''),
                'description': video.get('description', ''),
                'tags': video.get('tags', []),
                'published_at': video.get('published_at', ''),
                'duration_seconds': video.get('duration_seconds', 0),
            })
        
        return pd.DataFrame(data)
    
    def analyze(self) -> Dict[str, Any]:
        """Perform ranking signals analysis."""
        if self.df.empty:
            return self._empty_result()
        
        # Calculate baseline
        baseline_views = float(self.df['views'].median())
        
        # Identify top performers (top 10%)
        top_percentile = self.df['views'].quantile(0.90)
        top_performers = self.df[self.df['views'] >= top_percentile]
        
        # Analyze patterns
        return {
            'top_performers_metadata_similarities': self._analyze_metadata_similarities(top_performers),
            'top_performers_publish_times': self._analyze_publish_times(top_performers),
            'overperforming_video_patterns': self._identify_overperforming_patterns(),
            'baseline_views': baseline_views,
        }
    
    def _analyze_metadata_similarities(self, top_performers: pd.DataFrame) -> Dict[str, Any]:
        """Analyze metadata similarities among top performers."""
        if top_performers.empty:
            return {}
        
        # Title length
        top_performers['title_length'] = top_performers['title'].str.len()
        avg_title_length = float(top_performers['title_length'].mean())
        
        # Common words in titles
        all_titles = ' '.join(top_performers['title'].dropna().tolist()).lower()
        words = all_titles.split()
        word_counter = Counter(words)
        common_words = [word for word, count in word_counter.most_common(10) if len(word) > 3]
        
        # Tag patterns
        all_tags = []
        for tags in top_performers['tags'].dropna():
            if isinstance(tags, list):
                all_tags.extend(tags)
        tag_counter = Counter(all_tags)
        common_tags = [tag for tag, _ in tag_counter.most_common(10)]
        
        return {
            'avg_title_length': avg_title_length,
            'common_words': common_words,
            'common_tags': common_tags,
        }
    
    def _analyze_publish_times(self, top_performers: pd.DataFrame) -> List[str]:
        """Analyze publish times of top performers."""
        if top_performers.empty:
            return []
        
        try:
            from datetime import datetime
            publish_times = []
            for pub_at in top_performers['published_at'].dropna():
                try:
                    dt = datetime.fromisoformat(pub_at.replace('Z', '+00:00'))
                    publish_times.append(dt.strftime('%A %H:00'))
                except Exception:
                    continue
            
            time_counter = Counter(publish_times)
            return [time for time, _ in time_counter.most_common(5)]
        except Exception as e:
            logger.warning("Failed to analyze publish times", error=str(e))
            return []
    
    def _identify_overperforming_patterns(self) -> List[Dict[str, Any]]:
        """Identify patterns in overperforming videos."""
        if self.df.empty:
            return []
        
        baseline = self.df['views'].median()
        overperformers = self.df[self.df['views'] > baseline * 2]  # 2x baseline
        
        if overperformers.empty:
            return []
        
        patterns = []
        
        # Pattern: High engagement rate
        overperformers['engagement_rate'] = (
            (overperformers['likes'] + overperformers['comments']) / 
            overperformers['views'].replace(0, 1)
        )
        high_engagement = overperformers[overperformers['engagement_rate'] > 
                                        overperformers['engagement_rate'].quantile(0.75)]
        
        if not high_engagement.empty:
            patterns.append({
                'pattern': 'high_engagement_rate',
                'description': f"Videos with engagement rate > {high_engagement['engagement_rate'].quantile(0.75):.4f}",
                'count': len(high_engagement),
            })
        
        # Pattern: Optimal duration
        if 'duration_seconds' in overperformers.columns:
            optimal_duration = overperformers['duration_seconds'].median()
            patterns.append({
                'pattern': 'optimal_duration',
                'description': f"Median duration: {optimal_duration:.0f} seconds",
                'count': len(overperformers),
            })
        
        return patterns
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'top_performers_metadata_similarities': {},
            'top_performers_publish_times': [],
            'overperforming_video_patterns': [],
            'baseline_views': 0.0,
        }


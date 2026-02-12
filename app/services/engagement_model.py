"""Engagement analysis and modeling."""
import pandas as pd
import numpy as np
from typing import List, Dict, Any
from collections import Counter
import re
from app.utils.logging import get_logger

logger = get_logger(__name__)


class EngagementModel:
    """Analyze engagement patterns and mechanics."""
    
    QUESTION_WORDS = ['what', 'why', 'how', 'when', 'where', 'who', 'which', 'whose', 'whom']
    CTA_PHRASES = [
        'subscribe', 'like', 'comment', 'share', 'watch', 'check out',
        'click here', 'link in description', 'follow', 'join', 'hit the bell',
        'turn on notifications', 'smash that like button'
    ]
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
    
    def analyze(self) -> Dict[str, Any]:
        """Perform complete engagement analysis."""
        if not self.videos:
            return self._empty_result()
        
        return {
            'avg_like_rate': self._calculate_like_rate(),
            'avg_comment_rate': self._calculate_comment_rate(),
            'engagement_velocity': self._calculate_engagement_velocity(),
            'question_in_title_frequency': self._detect_questions_in_titles(),
            'cta_phrases_frequency': self._detect_cta_phrases(),
            'top_cta_phrases': self._get_top_cta_phrases(),
        }
    
    def _calculate_like_rate(self) -> float:
        """Calculate average like rate (likes/views)."""
        rates = []
        for video in self.videos:
            views = video.get('view_count', 0)
            likes = video.get('like_count', 0)
            if views > 0:
                rates.append(likes / views)
        
        return float(np.mean(rates)) if rates else 0.0
    
    def _calculate_comment_rate(self) -> float:
        """Calculate average comment rate (comments/views)."""
        rates = []
        for video in self.videos:
            views = video.get('view_count', 0)
            comments = video.get('comment_count', 0)
            if views > 0:
                rates.append(comments / views)
        
        return float(np.mean(rates)) if rates else 0.0
    
    def _calculate_engagement_velocity(self) -> Dict[str, float]:
        """Calculate engagement velocity metrics."""
        if not self.videos:
            return {}
        
        df = pd.DataFrame(self.videos)
        
        # Calculate engagement per video
        df['engagement'] = df['like_count'] + df['comment_count']
        df['engagement_rate'] = df['engagement'] / df['view_count'].replace(0, 1)
        
        # Sort by publish date (if available)
        try:
            from datetime import datetime
            df['published_at'] = pd.to_datetime(
                [v.get('published_at', '') for v in self.videos],
                errors='coerce'
            )
            df = df.sort_values('published_at')
            
            # Calculate velocity (change over time)
            if len(df) > 1:
                engagement_trend = np.polyfit(range(len(df)), df['engagement_rate'], 1)[0]
            else:
                engagement_trend = 0.0
        except Exception:
            engagement_trend = 0.0
        
        return {
            'avg_engagement_rate': float(df['engagement_rate'].mean()),
            'engagement_trend': float(engagement_trend),
            'high_engagement_threshold': float(df['engagement_rate'].quantile(0.75)),
        }
    
    def _detect_questions_in_titles(self) -> float:
        """Detect frequency of questions in titles."""
        if not self.videos:
            return 0.0
        
        question_count = 0
        total_titles = 0
        
        for video in self.videos:
            title = video.get('title', '')
            if not title:
                continue
            
            total_titles += 1
            
            # Check for question mark
            if '?' in title:
                question_count += 1
                continue
            
            # Check for question words at start
            title_lower = title.lower().strip()
            first_word = title_lower.split()[0] if title_lower.split() else ''
            if first_word in self.QUESTION_WORDS:
                question_count += 1
        
        return question_count / total_titles if total_titles > 0 else 0.0
    
    def _detect_cta_phrases(self) -> float:
        """Detect CTA phrases in descriptions."""
        if not self.videos:
            return 0.0
        
        cta_count = 0
        total_descriptions = 0
        
        for video in self.videos:
            description = video.get('description', '')
            if not description:
                continue
            
            total_descriptions += 1
            desc_lower = description.lower()
            
            for phrase in self.CTA_PHRASES:
                if phrase in desc_lower:
                    cta_count += 1
                    break  # Count once per video
        
        return cta_count / total_descriptions if total_descriptions > 0 else 0.0
    
    def _get_top_cta_phrases(self) -> List[str]:
        """Get most common CTA phrases."""
        if not self.videos:
            return []
        
        cta_counter = Counter()
        
        for video in self.videos:
            description = video.get('description', '')
            if not description:
                continue
            
            desc_lower = description.lower()
            found_phrases = set()
            
            for phrase in self.CTA_PHRASES:
                if phrase in desc_lower and phrase not in found_phrases:
                    cta_counter[phrase] += 1
                    found_phrases.add(phrase)
        
        return [phrase for phrase, _ in cta_counter.most_common(10)]
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'avg_like_rate': 0.0,
            'avg_comment_rate': 0.0,
            'engagement_velocity': {},
            'question_in_title_frequency': 0.0,
            'cta_phrases_frequency': 0.0,
            'top_cta_phrases': [],
        }


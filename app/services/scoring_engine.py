"""Scoring engine for keyword analysis."""
from typing import Dict, Any
import math
from app.utils.logging import get_logger

logger = get_logger(__name__)


class ScoringEngine:
    """Calculate various scores for keywords."""
    
    @staticmethod
    def calculate_volume_score(data: Dict[str, Any]) -> float:
        """
        Calculate search volume score (0-100).
        
        Uses:
        - Average views of top 10 videos
        - Total search result count
        - Upload frequency in last 30 days
        """
        try:
            avg_views = data.get('avg_views', 0) or 0
            total_results = data.get('total_results', 0) or 0
            upload_freq_30d = data.get('upload_frequency_30d', 0) or 0
            
            # Normalize each component (0-1)
            # Views: log scale, max ~10M views = 1.0
            views_score = min(math.log10(avg_views + 1) / 7.0, 1.0) if avg_views > 0 else 0
            
            # Results: log scale, max ~1B results = 1.0
            results_score = min(math.log10(total_results + 1) / 9.0, 1.0) if total_results > 0 else 0
            
            # Upload frequency: linear, max 100 uploads/month = 1.0
            upload_score = min(upload_freq_30d / 100.0, 1.0)
            
            # Weighted combination
            volume_score = (
                views_score * 0.5 +
                results_score * 0.3 +
                upload_score * 0.2
            ) * 100
            
            return round(volume_score, 2)
            
        except Exception as e:
            logger.error("Error calculating volume score", error=str(e))
            return 0.0
    
    @staticmethod
    def calculate_competition_score(data: Dict[str, Any]) -> float:
        """
        Calculate competition score (0-100).
        
        Higher score = more competition.
        
        Uses:
        - Average views of top videos
        - Keyword in title ratio
        - Keyword in tags ratio
        - Average engagement rate
        - Upload frequency
        """
        try:
            avg_views = data.get('avg_views', 0) or 0
            keyword_in_title_ratio = data.get('keyword_in_title_ratio', 0) or 0
            keyword_in_tags_ratio = data.get('keyword_in_tags_ratio', 0) or 0
            avg_engagement = data.get('avg_engagement_rate', 0) or 0
            upload_freq = data.get('upload_frequency_30d', 0) or 0
            
            # Normalize each component
            # High views = high competition
            views_comp = min(math.log10(avg_views + 1) / 7.0, 1.0) if avg_views > 0 else 0
            
            # High keyword usage = high competition
            title_comp = keyword_in_title_ratio
            tags_comp = keyword_in_tags_ratio
            
            # High engagement = high competition
            engagement_comp = min(avg_engagement * 10, 1.0)  # Scale engagement rate
            
            # High upload frequency = high competition
            upload_comp = min(upload_freq / 50.0, 1.0)
            
            # Weighted combination
            competition_score = (
                views_comp * 0.35 +
                title_comp * 0.25 +
                tags_comp * 0.15 +
                engagement_comp * 0.15 +
                upload_comp * 0.10
            ) * 100
            
            return round(competition_score, 2)
            
        except Exception as e:
            logger.error("Error calculating competition score", error=str(e))
            return 50.0  # Default to medium competition
    
    @staticmethod
    def calculate_opportunity_score(volume_score: float, competition_score: float) -> float:
        """
        Calculate opportunity score.
        
        Higher score = better opportunity.
        
        Formula: (volume * 0.6) - (competition * 0.4)
        """
        try:
            opportunity = (volume_score * 0.6) - (competition_score * 0.4)
            
            # Normalize to 0-100
            opportunity = max(0, min(100, opportunity))
            
            return round(opportunity, 2)
            
        except Exception as e:
            logger.error("Error calculating opportunity score", error=str(e))
            return 0.0
    
    @staticmethod
    def calculate_niche_difficulty(data: Dict[str, Any]) -> float:
        """
        Calculate niche difficulty score (0-100).
        
        Higher = more difficult niche.
        """
        try:
            competition = ScoringEngine.calculate_competition_score(data)
            avg_views = data.get('avg_views', 0) or 0
            
            # High competition + high views = difficult niche
            views_factor = min(math.log10(avg_views + 1) / 7.0, 1.0) if avg_views > 0 else 0
            
            difficulty = (competition * 0.7 + views_factor * 100 * 0.3)
            
            return round(difficulty, 2)
            
        except Exception as e:
            logger.error("Error calculating niche difficulty", error=str(e))
            return 50.0


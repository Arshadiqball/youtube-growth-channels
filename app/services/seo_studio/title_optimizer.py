"""Title optimization engine."""
import re
from typing import Dict, Any, List
from app.utils.logging import get_logger

logger = get_logger(__name__)


class TitleOptimizer:
    """Optimize YouTube video titles for SEO and CTR."""
    
    CTR_POWER_WORDS = [
        'ultimate', 'complete', 'best', 'top', 'amazing', 'incredible', 'shocking',
        'secret', 'hidden', 'exposed', 'revealed', 'proven', 'guaranteed', 'instant',
        'easy', 'simple', 'quick', 'fast', 'free', 'new', 'latest', '2024', '2025',
        'tutorial', 'guide', 'tips', 'tricks', 'hacks', 'mistakes', 'avoid',
        'beginner', 'advanced', 'expert', 'professional', 'master', 'learn'
    ]
    
    STOP_WORDS = {
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
        'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
        'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would'
    }
    
    def optimize_title(
        self, 
        title: str, 
        target_keyword: str,
        channel_data: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        Analyze and optimize title.
        
        Returns:
            Dictionary with score, suggestions, and optimized title
        """
        try:
            title_lower = title.lower()
            keyword_lower = target_keyword.lower()
            
            # Calculate scores
            exact_match_score = self._check_exact_match(title, target_keyword)
            keyword_position_score = self._check_keyword_position(title, target_keyword)
            length_score = self._check_length(title)
            power_words_score = self._check_power_words(title)
            redundancy_score = self._check_redundancy(title)
            stopword_score = self._check_stopwords(title)
            
            # Weighted total score
            title_score = (
                exact_match_score * 0.30 +
                keyword_position_score * 0.25 +
                length_score * 0.15 +
                power_words_score * 0.15 +
                (100 - redundancy_score) * 0.10 +
                (100 - stopword_score) * 0.05
            )
            
            # Generate suggestions
            suggestions = self._generate_suggestions(
                title, target_keyword, exact_match_score, keyword_position_score,
                length_score, power_words_score, redundancy_score, stopword_score
            )
            
            # Generate optimized title
            optimized_title = self._generate_optimized_title(
                title, target_keyword, channel_data
            )
            
            return {
                'title_score': round(title_score, 2),
                'current_title': title,
                'optimized_title': optimized_title,
                'suggestions': suggestions,
                'metrics': {
                    'exact_match': exact_match_score > 70,
                    'keyword_position': self._get_keyword_position(title, target_keyword),
                    'length': len(title),
                    'optimal_length': 50 <= len(title) <= 65,
                    'power_words_count': self._count_power_words(title),
                    'redundancy_issues': redundancy_score > 30
                }
            }
            
        except Exception as e:
            logger.error("Error optimizing title", error=str(e))
            return self._empty_result(title, target_keyword)
    
    def _check_exact_match(self, title: str, keyword: str) -> float:
        """Check if keyword appears in title (exact or partial)."""
        title_lower = title.lower()
        keyword_lower = keyword.lower()
        
        # Exact match
        if keyword_lower in title_lower:
            return 100.0
        
        # Partial match (all words present)
        keyword_words = set(keyword_lower.split())
        title_words = set(title_lower.split())
        
        if keyword_words.issubset(title_words):
            return 80.0
        
        # Some words match
        matches = len(keyword_words.intersection(title_words))
        if matches > 0:
            return (matches / len(keyword_words)) * 60.0
        
        return 0.0
    
    def _check_keyword_position(self, title: str, keyword: str) -> float:
        """Check keyword position (front-loaded is better)."""
        title_lower = title.lower()
        keyword_lower = keyword.lower()
        
        if keyword_lower not in title_lower:
            return 0.0
        
        keyword_pos = title_lower.find(keyword_lower)
        title_length = len(title)
        
        # Front-loaded (first 30% of title)
        if keyword_pos < title_length * 0.3:
            return 100.0
        # Middle (30-70%)
        elif keyword_pos < title_length * 0.7:
            return 60.0
        # Back-loaded
        else:
            return 30.0
    
    def _check_length(self, title: str) -> float:
        """Check title length (50-65 chars optimal)."""
        length = len(title)
        
        if 50 <= length <= 65:
            return 100.0
        elif 40 <= length < 50:
            return 80.0
        elif 65 < length <= 70:
            return 80.0
        elif 30 <= length < 40:
            return 60.0
        elif 70 < length <= 100:
            return 60.0
        else:
            return 30.0
    
    def _check_power_words(self, title: str) -> float:
        """Check for CTR power words."""
        title_lower = title.lower()
        power_word_count = sum(1 for word in self.CTR_POWER_WORDS if word in title_lower)
        
        # 1-2 power words is optimal
        if power_word_count == 1 or power_word_count == 2:
            return 100.0
        elif power_word_count == 0:
            return 40.0
        elif power_word_count == 3:
            return 80.0
        else:
            return 50.0  # Too many can look spammy
    
    def _check_redundancy(self, title: str) -> float:
        """Check for redundant words/phrases."""
        words = title.lower().split()
        word_counts = {}
        
        for word in words:
            word_counts[word] = word_counts.get(word, 0) + 1
        
        # Count repeated words
        repeated = sum(count - 1 for count in word_counts.values() if count > 1)
        redundancy_score = (repeated / len(words)) * 100 if words else 0
        
        return min(redundancy_score, 100.0)
    
    def _check_stopwords(self, title: str) -> float:
        """Check for excessive stopwords."""
        words = title.lower().split()
        stopword_count = sum(1 for word in words if word in self.STOP_WORDS)
        
        stopword_ratio = stopword_count / len(words) if words else 0
        return stopword_ratio * 100
    
    def _count_power_words(self, title: str) -> int:
        """Count power words in title."""
        title_lower = title.lower()
        return sum(1 for word in self.CTR_POWER_WORDS if word in title_lower)
    
    def _get_keyword_position(self, title: str, keyword: str) -> str:
        """Get keyword position description."""
        title_lower = title.lower()
        keyword_lower = keyword.lower()
        
        if keyword_lower not in title_lower:
            return "not_found"
        
        keyword_pos = title_lower.find(keyword_lower)
        title_length = len(title)
        
        if keyword_pos < title_length * 0.3:
            return "front"
        elif keyword_pos < title_length * 0.7:
            return "middle"
        else:
            return "back"
    
    def _generate_suggestions(
        self, 
        title: str, 
        keyword: str,
        exact_match: float,
        position: float,
        length: float,
        power_words: float,
        redundancy: float,
        stopwords: float
    ) -> List[str]:
        """Generate optimization suggestions."""
        suggestions = []
        
        if exact_match < 50:
            suggestions.append(f"Add target keyword '{keyword}' to your title")
        
        if position < 70:
            suggestions.append("Move keyword closer to the beginning of the title for better SEO")
        
        if length < 50:
            suggestions.append("Title is too short. Aim for 50-65 characters for optimal visibility")
        elif length > 65:
            suggestions.append("Title is too long. Keep it under 65 characters to avoid truncation")
        
        if power_words < 50:
            suggestions.append("Add power words (e.g., 'ultimate', 'complete', 'best') to improve CTR")
        
        if redundancy > 30:
            suggestions.append("Remove redundant words to make title more concise")
        
        if stopwords > 40:
            suggestions.append("Reduce stopwords to make title more impactful")
        
        return suggestions
    
    def _generate_optimized_title(
        self, 
        current_title: str, 
        target_keyword: str,
        channel_data: Dict[str, Any] = None
    ) -> str:
        """Generate an optimized title suggestion."""
        keyword_lower = target_keyword.lower()
        current_lower = current_title.lower()
        
        # If keyword already in title, optimize position
        if keyword_lower in current_lower:
            # Try to move keyword to front
            words = current_title.split()
            keyword_words = target_keyword.split()
            
            # Remove keyword from current position
            filtered_words = [w for w in words if w.lower() not in [kw.lower() for kw in keyword_words]]
            
            # Add keyword at front
            optimized = f"{target_keyword} {' '.join(filtered_words)}"
            
            # Ensure length is optimal
            if len(optimized) > 65:
                # Truncate while keeping keyword
                remaining = 65 - len(target_keyword) - 1
                optimized = f"{target_keyword} {' '.join(filtered_words[:remaining//5])}"
            
            return optimized[:100]  # Max 100 chars
        
        # Keyword not in title, add it at front
        optimized = f"{target_keyword} {current_title}"
        
        # Ensure optimal length
        if len(optimized) > 65:
            # Truncate current title
            max_current = 65 - len(target_keyword) - 1
            optimized = f"{target_keyword} {current_title[:max_current]}"
        
        return optimized[:100]
    
    def _empty_result(self, title: str, keyword: str) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'title_score': 0.0,
            'current_title': title,
            'optimized_title': title,
            'suggestions': [],
            'metrics': {}
        }


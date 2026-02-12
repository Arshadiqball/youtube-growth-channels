"""Description optimization engine."""
import re
from typing import Dict, Any, List
from collections import Counter
from app.utils.logging import get_logger

logger = get_logger(__name__)


class DescriptionOptimizer:
    """Optimize YouTube video descriptions for SEO."""
    
    def optimize_description(
        self, 
        description: str, 
        target_keyword: str,
        related_keywords: List[str] = None
    ) -> Dict[str, Any]:
        """
        Analyze and optimize description.
        
        Returns:
            Dictionary with score, suggestions, and optimized description
        """
        try:
            description_lower = description.lower()
            keyword_lower = target_keyword.lower()
            related_keywords = related_keywords or []
            
            # Calculate scores
            keyword_in_first_150 = self._check_keyword_in_first_150(description, target_keyword)
            keyword_density = self._calculate_keyword_density(description, target_keyword)
            density_score = self._score_density(keyword_density)
            lsi_score = self._check_lsi_keywords(description, related_keywords)
            semantic_score = self._check_semantic_coverage(description, target_keyword)
            cta_score = self._check_cta_presence(description)
            timestamp_score = self._check_timestamps(description)
            link_score = self._check_links(description)
            
            # Weighted total score
            description_score = (
                keyword_in_first_150 * 0.25 +
                density_score * 0.20 +
                lsi_score * 0.15 +
                semantic_score * 0.15 +
                cta_score * 0.10 +
                timestamp_score * 0.10 +
                link_score * 0.05
            )
            
            # Generate suggestions
            suggestions = self._generate_suggestions(
                description, target_keyword, keyword_in_first_150, keyword_density,
                density_score, lsi_score, related_keywords
            )
            
            # Generate optimized description
            optimized_description = self._generate_optimized_description(
                description, target_keyword, related_keywords
            )
            
            # Find missing LSI keywords
            missing_lsi = self._find_missing_lsi(description, related_keywords)
            
            return {
                'description_score': round(description_score, 2),
                'current_description': description,
                'optimized_description': optimized_description,
                'suggestions': suggestions,
                'missing_lsi_keywords': missing_lsi[:10],
                'metrics': {
                    'keyword_in_first_150': keyword_in_first_150 > 70,
                    'keyword_density': round(keyword_density, 2),
                    'optimal_density': 1.0 <= keyword_density <= 2.5,
                    'lsi_keywords_count': self._count_lsi_keywords(description, related_keywords),
                    'has_cta': cta_score > 50,
                    'has_timestamps': timestamp_score > 50,
                    'has_links': link_score > 50,
                    'description_length': len(description)
                }
            }
            
        except Exception as e:
            logger.error("Error optimizing description", error=str(e))
            return self._empty_result(description, target_keyword)
    
    def _check_keyword_in_first_150(self, description: str, keyword: str) -> float:
        """Check if keyword appears in first 150 characters."""
        first_150 = description[:150].lower()
        keyword_lower = keyword.lower()
        
        if keyword_lower in first_150:
            return 100.0
        
        # Check if all keyword words appear
        keyword_words = set(keyword_lower.split())
        first_150_words = set(re.findall(r'\b\w+\b', first_150))
        
        if keyword_words.issubset(first_150_words):
            return 80.0
        
        return 0.0
    
    def _calculate_keyword_density(self, description: str, keyword: str) -> float:
        """Calculate keyword density percentage."""
        if not description:
            return 0.0
        
        description_lower = description.lower()
        keyword_lower = keyword.lower()
        
        # Count keyword occurrences
        keyword_count = description_lower.count(keyword_lower)
        
        # Count total words
        total_words = len(re.findall(r'\b\w+\b', description_lower))
        
        if total_words == 0:
            return 0.0
        
        # Calculate density
        density = (keyword_count / total_words) * 100
        
        return round(density, 2)
    
    def _score_density(self, density: float) -> float:
        """Score keyword density (optimal: 1-2.5%)."""
        if 1.0 <= density <= 2.5:
            return 100.0
        elif 0.5 <= density < 1.0:
            return 70.0
        elif 2.5 < density <= 3.5:
            return 70.0
        elif density < 0.5:
            return 40.0
        else:
            return 30.0  # Over-optimized
    
    def _check_lsi_keywords(self, description: str, related_keywords: List[str]) -> float:
        """Check for LSI/related keywords."""
        if not related_keywords:
            return 50.0  # Neutral if no related keywords provided
        
        description_lower = description.lower()
        found_count = 0
        
        for related_kw in related_keywords[:10]:  # Check top 10
            if related_kw.lower() in description_lower:
                found_count += 1
        
        # Score based on how many related keywords are found
        score = (found_count / min(len(related_keywords), 10)) * 100
        return min(score, 100.0)
    
    def _check_semantic_coverage(self, description: str, keyword: str) -> float:
        """Check semantic depth and coverage."""
        # Simple heuristic: longer descriptions with keyword variations score higher
        description_lower = description.lower()
        keyword_words = set(keyword.lower().split())
        
        # Count how many keyword words appear multiple times
        word_counts = Counter(re.findall(r'\b\w+\b', description_lower))
        keyword_word_appearances = sum(word_counts.get(word, 0) for word in keyword_words)
        
        # Score based on appearances and description length
        if len(description) < 200:
            return 30.0
        
        appearances_score = min(keyword_word_appearances / 5.0 * 50, 50.0)
        length_score = min(len(description) / 1000.0 * 50, 50.0)
        
        return appearances_score + length_score
    
    def _check_cta_presence(self, description: str) -> float:
        """Check for call-to-action phrases."""
        cta_phrases = [
            'subscribe', 'like', 'comment', 'share', 'watch', 'check out',
            'click here', 'link in description', 'follow', 'join', 'visit',
            'download', 'get started', 'learn more', 'read more'
        ]
        
        description_lower = description.lower()
        cta_count = sum(1 for phrase in cta_phrases if phrase in description_lower)
        
        if cta_count >= 2:
            return 100.0
        elif cta_count == 1:
            return 70.0
        else:
            return 30.0
    
    def _check_timestamps(self, description: str) -> float:
        """Check for timestamp formatting."""
        # Look for timestamp patterns (e.g., "0:30", "1:23:45")
        timestamp_pattern = r'\d{1,2}:\d{2}(?::\d{2})?'
        timestamps = re.findall(timestamp_pattern, description)
        
        if len(timestamps) >= 3:
            return 100.0
        elif len(timestamps) >= 1:
            return 60.0
        else:
            return 30.0
    
    def _check_links(self, description: str) -> float:
        """Check for relevant links."""
        # Look for URLs
        url_pattern = r'https?://[^\s]+'
        urls = re.findall(url_pattern, description)
        
        if len(urls) >= 1:
            return 100.0
        else:
            return 50.0  # Links are optional but helpful
    
    def _count_lsi_keywords(self, description: str, related_keywords: List[str]) -> int:
        """Count how many LSI keywords are present."""
        if not related_keywords:
            return 0
        
        description_lower = description.lower()
        return sum(1 for kw in related_keywords[:10] if kw.lower() in description_lower)
    
    def _find_missing_lsi(self, description: str, related_keywords: List[str]) -> List[str]:
        """Find LSI keywords that are missing."""
        if not related_keywords:
            return []
        
        description_lower = description.lower()
        missing = [kw for kw in related_keywords[:15] if kw.lower() not in description_lower]
        
        return missing
    
    def _generate_suggestions(
        self,
        description: str,
        keyword: str,
        keyword_in_first_150: float,
        keyword_density: float,
        density_score: float,
        lsi_score: float,
        related_keywords: List[str]
    ) -> List[str]:
        """Generate optimization suggestions."""
        suggestions = []
        
        if keyword_in_first_150 < 50:
            suggestions.append(f"Add target keyword '{keyword}' in the first 150 characters")
        
        if density_score < 50:
            if keyword_density < 1.0:
                suggestions.append(f"Increase keyword density (currently {keyword_density}%, aim for 1-2.5%)")
            else:
                suggestions.append(f"Reduce keyword density (currently {keyword_density}%, aim for 1-2.5%)")
        
        if lsi_score < 50 and related_keywords:
            suggestions.append("Add related/LSI keywords to improve semantic relevance")
        
        if len(description) < 200:
            suggestions.append("Expand description to at least 200 characters for better SEO")
        
        if not self._check_cta_presence(description) > 50:
            suggestions.append("Add call-to-action phrases (subscribe, like, comment)")
        
        if not self._check_timestamps(description) > 50:
            suggestions.append("Add timestamps to help viewers navigate your video")
        
        return suggestions
    
    def _generate_optimized_description(
        self,
        current_description: str,
        target_keyword: str,
        related_keywords: List[str]
    ) -> str:
        """Generate optimized description suggestion."""
        optimized = current_description
        
        # Ensure keyword in first 150 chars
        first_150 = current_description[:150].lower()
        if target_keyword.lower() not in first_150:
            # Add keyword at the beginning
            optimized = f"{target_keyword} {current_description}"
        
        # Add related keywords if missing
        if related_keywords:
            missing_lsi = self._find_missing_lsi(optimized, related_keywords)
            if missing_lsi:
                # Add a section with related keywords
                lsi_section = f"\n\nRelated: {', '.join(missing_lsi[:5])}"
                optimized = optimized + lsi_section
        
        # Ensure minimum length
        if len(optimized) < 200:
            optimized = optimized + f"\n\nLearn more about {target_keyword} and related topics."
        
        return optimized[:5000]  # Max 5000 chars
    
    def _empty_result(self, description: str, keyword: str) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'description_score': 0.0,
            'current_description': description,
            'optimized_description': description,
            'suggestions': [],
            'missing_lsi_keywords': [],
            'metrics': {}
        }


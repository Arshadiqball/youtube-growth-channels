"""Tag optimization engine."""
from typing import Dict, Any, List
from collections import Counter
from app.utils.logging import get_logger

logger = get_logger(__name__)


class TagOptimizer:
    """Optimize YouTube video tags for SEO."""
    
    def optimize_tags(
        self,
        tags: List[str],
        target_keyword: str,
        related_keywords: List[str] = None,
        competitor_tags: List[str] = None
    ) -> Dict[str, Any]:
        """
        Analyze and optimize tags.
        
        Returns:
            Dictionary with score, suggestions, and optimized tags
        """
        try:
            tags_lower = [tag.lower() for tag in tags]
            keyword_lower = target_keyword.lower()
            related_keywords = related_keywords or []
            competitor_tags = competitor_tags or []
            
            # Calculate scores
            exact_keyword_tag = self._check_exact_keyword_tag(tags, target_keyword)
            long_tail_tags = self._check_long_tail_tags(tags)
            related_tags = self._check_related_tags(tags, related_keywords)
            competitor_overlap = self._check_competitor_overlap(tags, competitor_tags)
            diversity_score = self._check_tag_diversity(tags)
            tag_count_score = self._check_tag_count(tags)
            
            # Weighted total score
            tag_score = (
                exact_keyword_tag * 0.25 +
                long_tail_tags * 0.20 +
                related_tags * 0.20 +
                competitor_overlap * 0.15 +
                diversity_score * 0.10 +
                tag_count_score * 0.10
            )
            
            # Generate suggestions
            suggestions = self._generate_suggestions(
                tags, target_keyword, exact_keyword_tag, long_tail_tags,
                related_tags, tag_count_score, related_keywords
            )
            
            # Generate optimized tags
            optimized_tags = self._generate_optimized_tags(
                tags, target_keyword, related_keywords, competitor_tags
            )
            
            # Find missing tags
            missing_tags = self._find_missing_tags(
                tags, target_keyword, related_keywords, competitor_tags
            )
            
            # Tags to remove (low impact)
            tags_to_remove = self._find_low_impact_tags(tags, target_keyword)
            
            return {
                'tag_score': round(tag_score, 2),
                'current_tags': tags,
                'optimized_tags': optimized_tags,
                'suggestions': suggestions,
                'missing_tags': missing_tags[:15],
                'tags_to_remove': tags_to_remove,
                'metrics': {
                    'has_exact_keyword': exact_keyword_tag > 70,
                    'long_tail_count': self._count_long_tail_tags(tags),
                    'related_tags_count': self._count_related_tags(tags, related_keywords),
                    'tag_count': len(tags),
                    'optimal_tag_count': 10 <= len(tags) <= 15,
                    'diversity_score': round(diversity_score, 2)
                }
            }
            
        except Exception as e:
            logger.error("Error optimizing tags", error=str(e))
            return self._empty_result(tags, target_keyword)
    
    def _check_exact_keyword_tag(self, tags: List[str], keyword: str) -> float:
        """Check if exact keyword is in tags."""
        tags_lower = [tag.lower() for tag in tags]
        keyword_lower = keyword.lower()
        
        if keyword_lower in tags_lower:
            return 100.0
        
        # Check if keyword words are in any tag
        keyword_words = set(keyword_lower.split())
        for tag in tags_lower:
            tag_words = set(tag.split())
            if keyword_words.issubset(tag_words):
                return 80.0
        
        return 0.0
    
    def _check_long_tail_tags(self, tags: List[str]) -> float:
        """Check for long-tail keyword tags (3+ words)."""
        long_tail_count = sum(1 for tag in tags if len(tag.split()) >= 3)
        
        if long_tail_count >= 3:
            return 100.0
        elif long_tail_count >= 2:
            return 70.0
        elif long_tail_count >= 1:
            return 50.0
        else:
            return 20.0
    
    def _check_related_tags(self, tags: List[str], related_keywords: List[str]) -> float:
        """Check for related keyword tags."""
        if not related_keywords:
            return 50.0
        
        tags_lower = [tag.lower() for tag in tags]
        found_count = sum(1 for kw in related_keywords[:10] if kw.lower() in tags_lower)
        
        score = (found_count / min(len(related_keywords), 10)) * 100
        return min(score, 100.0)
    
    def _check_competitor_overlap(self, tags: List[str], competitor_tags: List[str]) -> float:
        """Check overlap with competitor tags."""
        if not competitor_tags:
            return 50.0
        
        tags_lower = set(tag.lower() for tag in tags)
        competitor_lower = set(tag.lower() for tag in competitor_tags[:20])
        
        overlap = len(tags_lower.intersection(competitor_lower))
        
        # Some overlap is good, but not too much
        if 3 <= overlap <= 8:
            return 100.0
        elif overlap < 3:
            return 50.0
        else:
            return 70.0  # Too much overlap
    
    def _check_tag_diversity(self, tags: List[str]) -> float:
        """Check tag diversity (avoid repetition)."""
        if not tags:
            return 0.0
        
        # Count unique words across all tags
        all_words = []
        for tag in tags:
            all_words.extend(tag.lower().split())
        
        unique_words = len(set(all_words))
        total_words = len(all_words)
        
        if total_words == 0:
            return 0.0
        
        diversity_ratio = unique_words / total_words
        return diversity_ratio * 100
    
    def _check_tag_count(self, tags: List[str]) -> float:
        """Check tag count (10-15 is optimal)."""
        count = len(tags)
        
        if 10 <= count <= 15:
            return 100.0
        elif 8 <= count < 10:
            return 80.0
        elif 15 < count <= 20:
            return 80.0
        elif 5 <= count < 8:
            return 60.0
        elif count < 5:
            return 30.0
        else:
            return 50.0  # Too many tags
    
    def _count_long_tail_tags(self, tags: List[str]) -> int:
        """Count long-tail tags."""
        return sum(1 for tag in tags if len(tag.split()) >= 3)
    
    def _count_related_tags(self, tags: List[str], related_keywords: List[str]) -> int:
        """Count related keyword tags."""
        if not related_keywords:
            return 0
        
        tags_lower = [tag.lower() for tag in tags]
        return sum(1 for kw in related_keywords if kw.lower() in tags_lower)
    
    def _generate_suggestions(
        self,
        tags: List[str],
        keyword: str,
        exact_keyword: float,
        long_tail: float,
        related: float,
        tag_count: float,
        related_keywords: List[str]
    ) -> List[str]:
        """Generate optimization suggestions."""
        suggestions = []
        
        if exact_keyword < 50:
            suggestions.append(f"Add exact keyword '{keyword}' as a tag")
        
        if long_tail < 50:
            suggestions.append("Add more long-tail keyword tags (3+ words)")
        
        if related < 50 and related_keywords:
            suggestions.append("Add related keyword tags to improve discoverability")
        
        if tag_count < 70:
            count = len(tags)
            if count < 10:
                suggestions.append(f"Add more tags (currently {count}, aim for 10-15)")
            elif count > 15:
                suggestions.append(f"Reduce tags (currently {count}, aim for 10-15)")
        
        return suggestions
    
    def _generate_optimized_tags(
        self,
        current_tags: List[str],
        target_keyword: str,
        related_keywords: List[str],
        competitor_tags: List[str]
    ) -> List[str]:
        """Generate optimized tag list."""
        optimized = list(current_tags)
        
        # Ensure exact keyword is present
        tags_lower = [tag.lower() for tag in optimized]
        if target_keyword.lower() not in tags_lower:
            optimized.insert(0, target_keyword)
        
        # Add related keywords (up to 5)
        if related_keywords:
            for kw in related_keywords[:5]:
                if kw.lower() not in tags_lower:
                    optimized.append(kw)
        
        # Add some competitor tags (up to 3)
        if competitor_tags:
            competitor_lower = [tag.lower() for tag in competitor_tags[:10]]
            current_lower = [tag.lower() for tag in optimized]
            
            for comp_tag in competitor_tags[:10]:
                if comp_tag.lower() not in current_lower and len(optimized) < 15:
                    optimized.append(comp_tag)
        
        # Ensure we have long-tail tags
        long_tail_count = self._count_long_tail_tags(optimized)
        if long_tail_count < 3:
            # Generate long-tail variations
            keyword_words = target_keyword.split()
            if len(keyword_words) >= 2:
                long_tail = f"{target_keyword} tutorial"
                if long_tail.lower() not in [t.lower() for t in optimized]:
                    optimized.append(long_tail)
        
        # Limit to 15 tags
        return optimized[:15]
    
    def _find_missing_tags(
        self,
        current_tags: List[str],
        target_keyword: str,
        related_keywords: List[str],
        competitor_tags: List[str]
    ) -> List[str]:
        """Find missing high-value tags."""
        missing = []
        current_lower = [tag.lower() for tag in current_tags]
        
        # Check exact keyword
        if target_keyword.lower() not in current_lower:
            missing.append(target_keyword)
        
        # Check related keywords
        if related_keywords:
            for kw in related_keywords[:10]:
                if kw.lower() not in current_lower:
                    missing.append(kw)
        
        # Check competitor tags
        if competitor_tags:
            for comp_tag in competitor_tags[:10]:
                if comp_tag.lower() not in current_lower:
                    missing.append(comp_tag)
        
        return missing[:15]
    
    def _find_low_impact_tags(
        self,
        tags: List[str],
        target_keyword: str
    ) -> List[str]:
        """Find tags that have low impact (too generic, too long, etc.)."""
        low_impact = []
        keyword_words = set(target_keyword.lower().split())
        
        for tag in tags:
            tag_lower = tag.lower()
            
            # Too generic (single common word)
            if len(tag.split()) == 1 and tag_lower in ['video', 'youtube', 'watch', 'subscribe']:
                low_impact.append(tag)
            
            # Too long (over 50 chars)
            elif len(tag) > 50:
                low_impact.append(tag)
            
            # No relation to keyword
            elif not any(word in tag_lower for word in keyword_words):
                # Check if it's a very common word
                if tag_lower in ['new', 'latest', 'best', 'top', 'amazing']:
                    low_impact.append(tag)
        
        return low_impact[:5]  # Limit to top 5
    
    def _empty_result(self, tags: List[str], keyword: str) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'tag_score': 0.0,
            'current_tags': tags,
            'optimized_tags': tags,
            'suggestions': [],
            'missing_tags': [],
            'tags_to_remove': [],
            'metrics': {}
        }


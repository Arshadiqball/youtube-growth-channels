"""SEO checklist engine for beginner-friendly guidance."""
from typing import Dict, Any, List
from app.utils.logging import get_logger

logger = get_logger(__name__)


class ChecklistEngine:
    """Generate SEO optimization checklist."""
    
    def generate_checklist(
        self,
        title: str,
        description: str,
        tags: List[str],
        target_keyword: str,
        title_analysis: Dict[str, Any] = None,
        description_analysis: Dict[str, Any] = None,
        tag_analysis: Dict[str, Any] = None
    ) -> List[Dict[str, Any]]:
        """
        Generate comprehensive SEO checklist.
        
        Returns:
            List of checklist items with status and priority
        """
        try:
            checklist = []
            
            # Title checklist items
            checklist.extend(self._title_checklist(title, target_keyword, title_analysis))
            
            # Description checklist items
            checklist.extend(self._description_checklist(description, target_keyword, description_analysis))
            
            # Tags checklist items
            checklist.extend(self._tags_checklist(tags, target_keyword, tag_analysis))
            
            # General SEO items
            checklist.extend(self._general_checklist(title, description, tags, target_keyword))
            
            return checklist
            
        except Exception as e:
            logger.error("Error generating checklist", error=str(e))
            return []
    
    def _title_checklist(
        self,
        title: str,
        keyword: str,
        analysis: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Generate title-related checklist items."""
        items = []
        title_lower = title.lower()
        keyword_lower = keyword.lower()
        
        # Keyword in title
        items.append({
            'item': f'Keyword "{keyword}" in title',
            'status': keyword_lower in title_lower,
            'priority': 'high',
            'category': 'title',
            'tip': 'Include your target keyword in the title for better SEO'
        })
        
        # Keyword at front
        if analysis:
            keyword_pos = analysis.get('metrics', {}).get('keyword_position', 'not_found')
            items.append({
                'item': 'Keyword at the beginning of title',
                'status': keyword_pos == 'front',
                'priority': 'high',
                'category': 'title',
                'tip': 'Place keyword in the first 30% of title for maximum impact'
            })
        else:
            keyword_pos = title_lower.find(keyword_lower)
            is_front = keyword_pos >= 0 and keyword_pos < len(title) * 0.3
            items.append({
                'item': 'Keyword at the beginning of title',
                'status': is_front,
                'priority': 'high',
                'category': 'title',
                'tip': 'Place keyword in the first 30% of title for maximum impact'
            })
        
        # Title length
        title_len = len(title)
        optimal_length = 50 <= title_len <= 65
        items.append({
            'item': f'Title length optimal (50-65 chars, current: {title_len})',
            'status': optimal_length,
            'priority': 'medium',
            'category': 'title',
            'tip': 'Keep title between 50-65 characters to avoid truncation'
        })
        
        # Power words
        power_words = ['ultimate', 'complete', 'best', 'top', 'amazing', 'tutorial', 'guide']
        has_power_word = any(word in title_lower for word in power_words)
        items.append({
            'item': 'Title includes power words for CTR',
            'status': has_power_word,
            'priority': 'medium',
            'category': 'title',
            'tip': 'Add power words like "ultimate", "complete", "best" to improve click-through rate'
        })
        
        return items
    
    def _description_checklist(
        self,
        description: str,
        keyword: str,
        analysis: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Generate description-related checklist items."""
        items = []
        description_lower = description.lower()
        keyword_lower = keyword.lower()
        
        # Keyword in first 150 chars
        first_150 = description[:150].lower()
        items.append({
            'item': f'Keyword in first 150 characters of description',
            'status': keyword_lower in first_150,
            'priority': 'high',
            'category': 'description',
            'tip': 'Include keyword in the first 150 characters for better SEO'
        })
        
        # Description length
        desc_len = len(description)
        items.append({
            'item': f'Description length adequate (200+ chars, current: {desc_len})',
            'status': desc_len >= 200,
            'priority': 'medium',
            'category': 'description',
            'tip': 'Write at least 200 characters for better search visibility'
        })
        
        # Keyword density
        if analysis:
            density = analysis.get('metrics', {}).get('keyword_density', 0)
            optimal_density = 1.0 <= density <= 2.5
            items.append({
                'item': f'Keyword density optimal (1-2.5%, current: {density:.1f}%)',
                'status': optimal_density,
                'priority': 'high',
                'category': 'description',
                'tip': 'Maintain keyword density between 1-2.5% for natural optimization'
            })
        
        # CTA presence
        cta_words = ['subscribe', 'like', 'comment', 'share', 'watch']
        has_cta = any(word in description_lower for word in cta_words)
        items.append({
            'item': 'Description includes call-to-action',
            'status': has_cta,
            'priority': 'medium',
            'category': 'description',
            'tip': 'Add CTAs like "subscribe", "like", "comment" to boost engagement'
        })
        
        # Timestamps
        import re
        timestamps = re.findall(r'\d{1,2}:\d{2}(?::\d{2})?', description)
        items.append({
            'item': f'Description includes timestamps (current: {len(timestamps)})',
            'status': len(timestamps) >= 1,
            'priority': 'low',
            'category': 'description',
            'tip': 'Add timestamps to help viewers navigate your video'
        })
        
        return items
    
    def _tags_checklist(
        self,
        tags: List[str],
        keyword: str,
        analysis: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Generate tags-related checklist items."""
        items = []
        tags_lower = [tag.lower() for tag in tags]
        keyword_lower = keyword.lower()
        
        # Exact keyword tag
        items.append({
            'item': f'Exact keyword "{keyword}" as a tag',
            'status': keyword_lower in tags_lower,
            'priority': 'high',
            'category': 'tags',
            'tip': 'Always include your exact target keyword as a tag'
        })
        
        # Tag count
        tag_count = len(tags)
        optimal_count = 10 <= tag_count <= 15
        items.append({
            'item': f'Tag count optimal (10-15, current: {tag_count})',
            'status': optimal_count,
            'priority': 'high',
            'category': 'tags',
            'tip': 'Use 10-15 relevant tags for optimal discoverability'
        })
        
        # Long-tail tags
        long_tail_count = sum(1 for tag in tags if len(tag.split()) >= 3)
        items.append({
            'item': f'Includes long-tail keyword tags (3+ words, current: {long_tail_count})',
            'status': long_tail_count >= 2,
            'priority': 'medium',
            'category': 'tags',
            'tip': 'Include 2-3 long-tail keyword tags (3+ words) for better targeting'
        })
        
        # Related tags
        if analysis:
            related_count = analysis.get('metrics', {}).get('related_tags_count', 0)
            items.append({
                'item': f'Includes related keyword tags (current: {related_count})',
                'status': related_count >= 3,
                'priority': 'medium',
                'category': 'tags',
                'tip': 'Add related keyword tags to improve semantic relevance'
            })
        
        return items
    
    def _general_checklist(
        self,
        title: str,
        description: str,
        tags: List[str],
        keyword: str
    ) -> List[Dict[str, Any]]:
        """Generate general SEO checklist items."""
        items = []
        
        # Keyword consistency
        keyword_lower = keyword.lower()
        in_title = keyword_lower in title.lower()
        in_description = keyword_lower in description.lower()
        in_tags = keyword_lower in [tag.lower() for tag in tags]
        
        items.append({
            'item': 'Keyword appears in title, description, and tags',
            'status': in_title and in_description and in_tags,
            'priority': 'high',
            'category': 'general',
            'tip': 'Ensure keyword consistency across all metadata'
        })
        
        # No keyword stuffing
        desc_word_count = len(description.split())
        keyword_count = description.lower().count(keyword_lower)
        density = (keyword_count / desc_word_count * 100) if desc_word_count > 0 else 0
        not_stuffed = density <= 3.0
        
        items.append({
            'item': 'No keyword stuffing (density < 3%)',
            'status': not_stuffed,
            'priority': 'high',
            'category': 'general',
            'tip': 'Avoid keyword stuffing - keep density natural (1-2.5%)'
        })
        
        return items


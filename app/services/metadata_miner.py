"""Title and metadata strategy mining."""
import re
from typing import List, Dict, Any
from collections import Counter, defaultdict
import pandas as pd
from app.utils.logging import get_logger

logger = get_logger(__name__)


class MetadataMiner:
    """Mine title and metadata patterns."""
    
    HOOK_PATTERNS = {
        'how_to': r'\b(how to|how do|how can|how does)\b',
        'number': r'\b\d+\s*(ways|tips|secrets|facts|reasons|things|steps)\b',
        'question': r'[?]',
        'emotional': r'\b(shocking|amazing|incredible|unbelievable|secret|exposed|revealed)\b',
        'comparison': r'\b(vs|versus|compared to|better than)\b',
        'tutorial': r'\b(tutorial|guide|walkthrough|explained)\b',
    }
    
    CTA_PHRASES = [
        'subscribe', 'like', 'comment', 'share', 'watch', 'check out',
        'click here', 'link in description', 'follow', 'join'
    ]
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
    
    def analyze(self) -> Dict[str, Any]:
        """Perform complete metadata analysis."""
        if not self.videos:
            return self._empty_result()
        
        titles = [v.get('title', '') for v in self.videos]
        descriptions = [v.get('description', '') for v in self.videos]
        tags_list = [v.get('tags', []) for v in self.videos]
        
        return {
            'top_ngrams': self._analyze_ngrams(titles),
            'common_keywords': self._extract_keywords(titles, tags_list),
            'capitalization_patterns': self._analyze_capitalization(titles),
            'hook_styles': self._detect_hooks(titles),
            'emoji_usage_frequency': self._count_emoji_usage(titles),
            'title_length_stats': self._analyze_title_length(titles),
            'cta_phrases': self._analyze_cta_phrases(descriptions),
        }
    
    def _analyze_ngrams(self, titles: List[str], n: int = 3) -> List[Dict[str, Any]]:
        """Analyze n-grams in titles."""
        all_ngrams = []
        
        for title in titles:
            words = title.lower().split()
            for i in range(len(words) - n + 1):
                ngram = ' '.join(words[i:i+n])
                all_ngrams.append(ngram)
        
        counter = Counter(all_ngrams)
        top_ngrams = counter.most_common(20)
        
        return [
            {'phrase': phrase, 'count': count, 'frequency': count / len(titles)}
            for phrase, count in top_ngrams
        ]
    
    def _extract_keywords(self, titles: List[str], tags_list: List[List[str]]) -> List[str]:
        """Extract common keywords from titles and tags."""
        # Common stop words to exclude
        stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
            'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
            'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that',
            'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they'
        }
        
        all_words = []
        
        # From titles
        for title in titles:
            words = re.findall(r'\b[a-z]+\b', title.lower())
            all_words.extend([w for w in words if w not in stop_words and len(w) > 2])
        
        # From tags
        for tags in tags_list:
            for tag in tags:
                words = re.findall(r'\b[a-z]+\b', tag.lower())
                all_words.extend([w for w in words if w not in stop_words and len(w) > 2])
        
        counter = Counter(all_words)
        return [word for word, count in counter.most_common(30)]
    
    def _analyze_capitalization(self, titles: List[str]) -> Dict[str, Any]:
        """Analyze capitalization patterns."""
        patterns = {
            'title_case': 0,  # First Letter Of Each Word
            'sentence_case': 0,  # First letter only
            'all_caps': 0,  # ALL CAPS
            'mixed': 0,  # Mixed patterns
        }
        
        for title in titles:
            if not title:
                continue
            
            words = title.split()
            if not words:
                continue
            
            # Check patterns
            if title.isupper():
                patterns['all_caps'] += 1
            elif all(word[0].isupper() if word else False for word in words):
                patterns['title_case'] += 1
            elif title[0].isupper() and not any(c.isupper() for c in title[1:] if c.isalpha()):
                patterns['sentence_case'] += 1
            else:
                patterns['mixed'] += 1
        
        total = sum(patterns.values())
        if total > 0:
            return {k: v / total for k, v in patterns.items()}
        
        return patterns
    
    def _detect_hooks(self, titles: List[str]) -> Dict[str, int]:
        """Detect hook patterns in titles."""
        hook_counts = defaultdict(int)
        
        for title in titles:
            title_lower = title.lower()
            for hook_type, pattern in self.HOOK_PATTERNS.items():
                if re.search(pattern, title_lower, re.IGNORECASE):
                    hook_counts[hook_type] += 1
        
        return dict(hook_counts)
    
    def _count_emoji_usage(self, titles: List[str]) -> float:
        """Calculate emoji usage frequency."""
        emoji_count = 0
        total_titles = len([t for t in titles if t])
        
        if total_titles == 0:
            return 0.0
        
        # Simple emoji detection (Unicode ranges)
        emoji_pattern = re.compile(
            "["
            "\U0001F600-\U0001F64F"  # emoticons
            "\U0001F300-\U0001F5FF"  # symbols & pictographs
            "\U0001F680-\U0001F6FF"  # transport & map symbols
            "\U0001F1E0-\U0001F1FF"  # flags
            "\U00002702-\U000027B0"
            "\U000024C2-\U0001F251"
            "]+",
            flags=re.UNICODE
        )
        
        for title in titles:
            if emoji_pattern.search(title):
                emoji_count += 1
        
        return emoji_count / total_titles
    
    def _analyze_title_length(self, titles: List[str]) -> Dict[str, float]:
        """Analyze title length statistics."""
        lengths = [len(title) for title in titles if title]
        
        if not lengths:
            return {'mean': 0.0, 'median': 0.0, 'min': 0.0, 'max': 0.0, 'std': 0.0}
        
        return {
            'mean': float(pd.Series(lengths).mean()),
            'median': float(pd.Series(lengths).median()),
            'min': float(min(lengths)),
            'max': float(max(lengths)),
            'std': float(pd.Series(lengths).std()),
        }
    
    def _analyze_cta_phrases(self, descriptions: List[str]) -> Dict[str, Any]:
        """Analyze CTA phrases in descriptions."""
        cta_counts = defaultdict(int)
        total_descriptions = len([d for d in descriptions if d])
        
        if total_descriptions == 0:
            return {'frequency': 0.0, 'top_phrases': []}
        
        for description in descriptions:
            if not description:
                continue
            
            desc_lower = description.lower()
            for phrase in self.CTA_PHRASES:
                if phrase in desc_lower:
                    cta_counts[phrase] += 1
        
        top_phrases = sorted(cta_counts.items(), key=lambda x: x[1], reverse=True)[:10]
        
        return {
            'frequency': sum(cta_counts.values()) / total_descriptions,
            'top_phrases': [phrase for phrase, _ in top_phrases]
        }
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'top_ngrams': [],
            'common_keywords': [],
            'capitalization_patterns': {},
            'hook_styles': {},
            'emoji_usage_frequency': 0.0,
            'title_length_stats': {},
            'cta_phrases': {'frequency': 0.0, 'top_phrases': []},
        }


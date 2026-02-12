"""Keyword discovery and generation engine."""
import re
import string
from typing import List, Dict, Set, Any
import httpx
from collections import Counter
from cachetools import TTLCache
from app.utils.logging import get_logger
from app.config import settings

logger = get_logger(__name__)

# Cache for autocomplete results (5 minute TTL)
autocomplete_cache = TTLCache(maxsize=1000, ttl=300)


class KeywordEngine:
    """Generate keyword variations and discover related keywords."""
    
    def __init__(self):
        self.client = httpx.AsyncClient(timeout=10.0)
    
    async def discover_keywords(self, base_keyword: str, region: str = "US") -> List[Dict[str, Any]]:
        """
        Discover keyword variations using multiple methods.
        
        Returns:
            List of keyword dictionaries with metadata
        """
        all_keywords: Set[str] = set()
        all_keywords.add(base_keyword.lower().strip())
        
        try:
            # Method 1: YouTube Autocomplete
            youtube_keywords = await self._fetch_youtube_autocomplete(base_keyword, region)
            all_keywords.update(youtube_keywords)
            
            # Method 2: Google Suggest
            google_keywords = await self._fetch_google_suggest(base_keyword, region)
            all_keywords.update(google_keywords)
            
            # Method 3: Alphabet expansion
            alphabet_keywords = self._generate_alphabet_expansions(base_keyword)
            all_keywords.update(alphabet_keywords)
            
            # Method 4: Question variations
            question_keywords = self._generate_question_variations(base_keyword)
            all_keywords.update(question_keywords)
            
            # Method 5: Long-tail expansions
            longtail_keywords = self._generate_longtail_expansions(base_keyword)
            all_keywords.update(longtail_keywords)
            
            # Normalize and deduplicate
            normalized_keywords = self._normalize_keywords(list(all_keywords))
            
            # Structure results
            keywords = []
            for kw in normalized_keywords:
                word_count = len(kw.split())
                keywords.append({
                    'keyword': kw,
                    'word_count': word_count,
                    'is_long_tail': word_count >= 3,
                    'base_keyword': base_keyword,
                    'source': 'discovery'
                })
            
            logger.info(f"Discovered {len(keywords)} keyword variations", base_keyword=base_keyword)
            return keywords
            
        except Exception as e:
            logger.error("Error discovering keywords", error=str(e), base_keyword=base_keyword)
            return [{
                'keyword': base_keyword,
                'word_count': len(base_keyword.split()),
                'is_long_tail': len(base_keyword.split()) >= 3,
                'base_keyword': base_keyword,
                'source': 'base'
            }]
    
    async def _fetch_youtube_autocomplete(self, keyword: str, region: str) -> List[str]:
        """Fetch YouTube autocomplete suggestions with caching."""
        cache_key = f"yt_autocomplete:{keyword}:{region}"
        
        # Check cache
        if cache_key in autocomplete_cache:
            return autocomplete_cache[cache_key]
        
        keywords = []
        try:
            url = "https://suggestqueries.google.com/complete/search"
            params = {
                'client': 'youtube',
                'hl': 'en',
                'ds': 'yt',
                'q': keyword,
                'gl': region.lower()
            }
            
            response = await self.client.get(url, params=params, timeout=5.0)
            if response.status_code == 200:
                data = response.json()
                if len(data) > 1 and isinstance(data[1], list):
                    keywords = [item[0] for item in data[1] if isinstance(item, list) and len(item) > 0]
            
            # Cache result
            autocomplete_cache[cache_key] = keywords[:20]
            
        except httpx.TimeoutException:
            logger.warning("Timeout fetching YouTube autocomplete", keyword=keyword)
        except Exception as e:
            logger.warning("Failed to fetch YouTube autocomplete", error=str(e))
        
        return keywords[:20]  # Limit to top 20
    
    async def _fetch_google_suggest(self, keyword: str, region: str) -> List[str]:
        """Fetch Google search suggestions with caching."""
        cache_key = f"google_suggest:{keyword}:{region}"
        
        # Check cache
        if cache_key in autocomplete_cache:
            return autocomplete_cache[cache_key]
        
        keywords = []
        try:
            url = "https://suggestqueries.google.com/complete/search"
            params = {
                'client': 'firefox',
                'q': keyword,
                'hl': 'en',
                'gl': region.lower()
            }
            
            response = await self.client.get(url, params=params, timeout=5.0)
            if response.status_code == 200:
                data = response.json()
                if len(data) > 1 and isinstance(data[1], list):
                    keywords = [item for item in data[1] if isinstance(item, str)]
            
            # Cache result
            autocomplete_cache[cache_key] = keywords[:20]
            
        except httpx.TimeoutException:
            logger.warning("Timeout fetching Google suggest", keyword=keyword)
        except Exception as e:
            logger.warning("Failed to fetch Google suggest", error=str(e))
        
        return keywords[:20]  # Limit to top 20
    
    def _generate_alphabet_expansions(self, keyword: str) -> List[str]:
        """Generate alphabet-based expansions (a-z suffix/prefix)."""
        expansions = []
        base = keyword.lower().strip()
        
        # Suffix expansions
        for letter in string.ascii_lowercase:
            expansions.append(f"{base} {letter}")
            expansions.append(f"{base} {letter} tutorial")
            expansions.append(f"{base} {letter} guide")
        
        # Prefix expansions
        for letter in string.ascii_lowercase:
            expansions.append(f"{letter} {base}")
        
        return expansions[:26]  # Limit to first 26
    
    def _generate_question_variations(self, keyword: str) -> List[str]:
        """Generate question-based keyword variations."""
        questions = [
            f"how to {keyword}",
            f"what is {keyword}",
            f"why {keyword}",
            f"when to {keyword}",
            f"where to {keyword}",
            f"best {keyword}",
            f"top {keyword}",
            f"{keyword} tutorial",
            f"{keyword} guide",
            f"{keyword} explained",
            f"{keyword} tips",
            f"{keyword} tricks",
            f"{keyword} for beginners",
            f"{keyword} review",
            f"{keyword} comparison"
        ]
        return questions
    
    def _generate_longtail_expansions(self, keyword: str) -> List[str]:
        """Generate long-tail keyword variations."""
        modifiers = [
            "for beginners",
            "step by step",
            "complete guide",
            "full tutorial",
            "in 2024",
            "best practices",
            "advanced techniques",
            "quick tutorial",
            "easy way",
            "simple method",
            "professional",
            "expert tips",
            "ultimate guide",
            "master class",
            "crash course"
        ]
        
        expansions = [f"{keyword} {mod}" for mod in modifiers]
        return expansions
    
    def _normalize_keywords(self, keywords: List[str]) -> List[str]:
        """Normalize and deduplicate keywords."""
        normalized = set()
        
        for kw in keywords:
            # Clean and normalize
            cleaned = re.sub(r'\s+', ' ', kw.lower().strip())
            cleaned = re.sub(r'[^\w\s-]', '', cleaned)  # Remove special chars except hyphens
            
            # Skip if too short or too long
            if len(cleaned) < 3 or len(cleaned) > 100:
                continue
            
            # Skip if only numbers
            if cleaned.replace(' ', '').isdigit():
                continue
            
            normalized.add(cleaned)
        
        # Sort by length and relevance
        sorted_keywords = sorted(normalized, key=lambda x: (len(x.split()), x))
        return sorted_keywords
    
    async def close(self):
        """Close HTTP client."""
        await self.client.aclose()


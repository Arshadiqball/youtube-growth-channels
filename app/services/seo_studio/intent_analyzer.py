"""Search intent classification and analysis."""
import re
from typing import Dict, Any, List
from app.utils.logging import get_logger

logger = get_logger(__name__)


class IntentAnalyzer:
    """Analyze and classify search intent."""
    
    INTENT_PATTERNS = {
        'informational': [
            r'\b(what|how|why|when|where|which|who|explain|learn|understand|guide|information|about)\b',
            r'\b(definition|meaning|examples|tips|facts|basics|introduction)\b'
        ],
        'tutorial': [
            r'\b(how to|tutorial|step by step|guide|walkthrough|learn|teach|show|demonstrate)\b',
            r'\b(method|process|procedure|instructions|steps|lesson|course)\b'
        ],
        'review': [
            r'\b(review|opinion|thoughts|experience|test|trial|honest|unbiased)\b',
            r'\b(worth it|should you|is it good|pros and cons|rating)\b'
        ],
        'comparison': [
            r'\b(vs|versus|compared to|better than|difference|comparison|which is better)\b',
            r'\b(alternative|best|top|ranking|versus)\b'
        ],
        'commercial': [
            r'\b(buy|purchase|price|cost|deal|discount|sale|cheap|affordable)\b',
            r'\b(where to buy|best place|store|shop|order)\b'
        ],
        'trending': [
            r'\b(new|latest|2024|2025|recent|update|trending|viral|popular now)\b',
            r'\b(hot|breaking|just released|announced)\b'
        ]
    }
    
    def analyze_intent(self, keyword: str, title: str = "", description: str = "") -> Dict[str, Any]:
        """
        Analyze search intent for keyword and content.
        
        Returns:
            Dictionary with intent classification, confidence, and alignment
        """
        try:
            keyword_lower = keyword.lower()
            title_lower = title.lower()
            description_lower = description.lower()[:500]  # First 500 chars
            
            # Score each intent type
            intent_scores = {}
            for intent_type, patterns in self.INTENT_PATTERNS.items():
                score = 0
                for pattern in patterns:
                    # Check keyword
                    if re.search(pattern, keyword_lower, re.IGNORECASE):
                        score += 3
                    # Check title
                    if title and re.search(pattern, title_lower, re.IGNORECASE):
                        score += 2
                    # Check description
                    if description and re.search(pattern, description_lower, re.IGNORECASE):
                        score += 1
                intent_scores[intent_type] = score
            
            # Determine primary intent
            primary_intent = max(intent_scores.items(), key=lambda x: x[1])
            primary_intent_type = primary_intent[0]
            confidence = min(primary_intent[1] / 10.0, 1.0)  # Normalize to 0-1
            
            # Check alignment between keyword intent and content
            keyword_intent = self._classify_keyword_intent(keyword)
            content_intent = self._classify_content_intent(title, description)
            
            intent_aligned = keyword_intent == content_intent or keyword_intent == primary_intent_type
            
            return {
                'primary_intent': primary_intent_type,
                'confidence': round(confidence, 2),
                'intent_scores': intent_scores,
                'keyword_intent': keyword_intent,
                'content_intent': content_intent,
                'intent_aligned': intent_aligned,
                'recommendation': self._get_intent_recommendation(keyword_intent, content_intent, intent_aligned)
            }
            
        except Exception as e:
            logger.error("Error analyzing intent", error=str(e))
            return {
                'primary_intent': 'informational',
                'confidence': 0.5,
                'intent_scores': {},
                'keyword_intent': 'informational',
                'content_intent': 'informational',
                'intent_aligned': True,
                'recommendation': 'Ensure content matches search intent'
            }
    
    def _classify_keyword_intent(self, keyword: str) -> str:
        """Classify intent based on keyword alone."""
        keyword_lower = keyword.lower()
        
        for intent_type, patterns in self.INTENT_PATTERNS.items():
            for pattern in patterns:
                if re.search(pattern, keyword_lower, re.IGNORECASE):
                    return intent_type
        
        return 'informational'  # Default
    
    def _classify_content_intent(self, title: str, description: str) -> str:
        """Classify intent based on content."""
        combined = f"{title} {description[:500]}".lower()
        
        intent_scores = {}
        for intent_type, patterns in self.INTENT_PATTERNS.items():
            score = sum(1 for pattern in patterns if re.search(pattern, combined, re.IGNORECASE))
            intent_scores[intent_type] = score
        
        if intent_scores:
            return max(intent_scores.items(), key=lambda x: x[1])[0]
        
        return 'informational'
    
    def _get_intent_recommendation(
        self, 
        keyword_intent: str, 
        content_intent: str, 
        aligned: bool
    ) -> str:
        """Get recommendation based on intent alignment."""
        if aligned:
            return f"Content aligns with {keyword_intent} intent. Good match!"
        
        return f"Keyword suggests {keyword_intent} intent, but content leans toward {content_intent}. Consider adjusting content to match search intent."


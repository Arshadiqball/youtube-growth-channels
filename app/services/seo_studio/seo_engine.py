"""Core SEO analysis and optimization engine."""
from typing import Dict, Any, List, Optional
from app.services.seo_studio.title_optimizer import TitleOptimizer
from app.services.seo_studio.description_optimizer import DescriptionOptimizer
from app.services.seo_studio.tag_optimizer import TagOptimizer
from app.services.seo_studio.intent_analyzer import IntentAnalyzer
from app.services.seo_studio.ranking_predictor import RankingPredictor
from app.services.seo_studio.checklist_engine import ChecklistEngine
from app.utils.logging import get_logger

logger = get_logger(__name__)


class SEOEngine:
    """Core SEO analysis and optimization engine."""
    
    def __init__(self):
        self.title_optimizer = TitleOptimizer()
        self.description_optimizer = DescriptionOptimizer()
        self.tag_optimizer = TagOptimizer()
        self.intent_analyzer = IntentAnalyzer()
        self.ranking_predictor = RankingPredictor()
        self.checklist_engine = ChecklistEngine()
    
    def analyze_seo(
        self,
        title: str,
        description: str,
        tags: List[str],
        target_keyword: str,
        region: str = "US",
        keyword_data: Dict[str, Any] = None,
        channel_data: Dict[str, Any] = None,
        related_keywords: List[str] = None,
        competitor_tags: List[str] = None
    ) -> Dict[str, Any]:
        """
        Perform comprehensive SEO analysis.
        
        Args:
            title: Video title
            description: Video description
            tags: List of tags
            target_keyword: Target keyword
            region: Region code
            keyword_data: Keyword data from Keyword Explorer
            channel_data: Channel-specific data
            related_keywords: Related/LSI keywords
            competitor_tags: Competitor tags for comparison
        
        Returns:
            Complete SEO analysis with scores and recommendations
        """
        try:
            # Analyze title
            title_analysis = self.title_optimizer.optimize_title(
                title, target_keyword, channel_data
            )
            
            # Analyze description
            description_analysis = self.description_optimizer.optimize_description(
                description, target_keyword, related_keywords
            )
            
            # Analyze tags
            tag_analysis = self.tag_optimizer.optimize_tags(
                tags, target_keyword, related_keywords, competitor_tags
            )
            
            # Analyze search intent
            intent_analysis = self.intent_analyzer.analyze_intent(
                target_keyword, title, description
            )
            
            # Calculate overall SEO score
            seo_score = (
                title_analysis.get('title_score', 0) * 0.35 +
                description_analysis.get('description_score', 0) * 0.35 +
                tag_analysis.get('tag_score', 0) * 0.30
            )
            
            # Predict ranking probability
            ranking_prediction = self.ranking_predictor.predict_ranking(
                seo_score=seo_score,
                keyword_data=keyword_data,
                channel_authority=channel_data.get('authority_score', 50) if channel_data else None,
                ctr_strength=self._estimate_ctr_strength(title_analysis, intent_analysis)
            )
            
            # Generate checklist
            checklist = self.checklist_engine.generate_checklist(
                title, description, tags, target_keyword,
                title_analysis, description_analysis, tag_analysis
            )
            
            # Compile improvements
            improvements = {
                'title': title_analysis.get('suggestions', []),
                'description': description_analysis.get('suggestions', []),
                'tags': tag_analysis.get('suggestions', [])
            }
            
            # Get recommended tags
            recommended_tags = tag_analysis.get('optimized_tags', tags)
            if len(recommended_tags) > len(tags):
                recommended_tags = recommended_tags[:15]  # Limit to 15
            
            return {
                'seo_score': round(seo_score, 2),
                'title_score': title_analysis.get('title_score', 0),
                'description_score': description_analysis.get('description_score', 0),
                'tag_score': tag_analysis.get('tag_score', 0),
                'keyword_match_score': self._calculate_keyword_match_score(
                    title, description, tags, target_keyword
                ),
                'ranking_probability': ranking_prediction.get('ranking_probability', 0),
                'ranking_tier': ranking_prediction.get('ranking_tier', 'Low'),
                'intent_aligned': intent_analysis.get('intent_aligned', False),
                'optimization_steps': self._compile_optimization_steps(improvements),
                'improvements': improvements,
                'checklist': checklist,
                'recommended_tags': recommended_tags,
                'suggested_title': title_analysis.get('optimized_title', title),
                'optimized_description': description_analysis.get('optimized_description', description),
                'intent_analysis': intent_analysis,
                'ranking_prediction': ranking_prediction,
                'title_analysis': title_analysis,
                'description_analysis': description_analysis,
                'tag_analysis': tag_analysis
            }
            
        except Exception as e:
            logger.error("Error in SEO analysis", error=str(e))
            return self._empty_result(title, description, tags, target_keyword)
    
    def compare_versions(
        self,
        title_a: str,
        title_b: str,
        description: str,
        tags: List[str],
        target_keyword: str,
        keyword_data: Dict[str, Any] = None,
        channel_data: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        Compare two title versions (A/B testing).
        
        Returns:
            Comparison results with winner and scores
        """
        try:
            # Analyze version A
            analysis_a = self.analyze_seo(
                title_a, description, tags, target_keyword,
                keyword_data=keyword_data, channel_data=channel_data
            )
            
            # Analyze version B
            analysis_b = self.analyze_seo(
                title_b, description, tags, target_keyword,
                keyword_data=keyword_data, channel_data=channel_data
            )
            
            # Determine winner
            score_a = analysis_a.get('seo_score', 0)
            score_b = analysis_b.get('seo_score', 0)
            ctr_a = self._estimate_ctr_from_title(title_a)
            ctr_b = self._estimate_ctr_from_title(title_b)
            ranking_a = analysis_a.get('ranking_probability', 0)
            ranking_b = analysis_b.get('ranking_probability', 0)
            
            # Calculate overall winner
            winner = 'A' if score_a > score_b else 'B'
            if score_a == score_b:
                winner = 'A' if ranking_a > ranking_b else 'B'
            
            return {
                'version_a': {
                    'title': title_a,
                    'seo_score': score_a,
                    'ctr_estimate': ctr_a,
                    'ranking_probability': ranking_a,
                    'title_score': analysis_a.get('title_score', 0)
                },
                'version_b': {
                    'title': title_b,
                    'seo_score': score_b,
                    'ctr_estimate': ctr_b,
                    'ranking_probability': ranking_b,
                    'title_score': analysis_b.get('title_score', 0)
                },
                'winner': winner,
                'winner_title': title_a if winner == 'A' else title_b,
                'score_difference': abs(score_a - score_b),
                'ctr_difference': abs(ctr_a - ctr_b),
                'ranking_difference': abs(ranking_a - ranking_b),
                'recommendation': self._get_ab_recommendation(winner, score_a, score_b, ctr_a, ctr_b)
            }
            
        except Exception as e:
            logger.error("Error comparing versions", error=str(e))
            return {
                'version_a': {'title': title_a, 'seo_score': 0},
                'version_b': {'title': title_b, 'seo_score': 0},
                'winner': 'A',
                'error': str(e)
            }
    
    def _calculate_keyword_match_score(
        self,
        title: str,
        description: str,
        tags: List[str],
        keyword: str
    ) -> float:
        """Calculate overall keyword match score."""
        keyword_lower = keyword.lower()
        score = 0.0
        
        # Title match (40%)
        if keyword_lower in title.lower():
            score += 40.0
        elif any(word in title.lower() for word in keyword_lower.split()):
            score += 25.0
        
        # Description match (35%)
        if keyword_lower in description.lower():
            score += 35.0
        elif any(word in description.lower() for word in keyword_lower.split()):
            score += 20.0
        
        # Tags match (25%)
        tags_lower = [tag.lower() for tag in tags]
        if keyword_lower in tags_lower:
            score += 25.0
        elif any(keyword_lower.split()[0] in tag for tag in tags_lower):
            score += 15.0
        
        return round(score, 2)
    
    def _estimate_ctr_strength(
        self,
        title_analysis: Dict[str, Any],
        intent_analysis: Dict[str, Any]
    ) -> float:
        """Estimate CTR strength based on title and intent."""
        title_score = title_analysis.get('title_score', 50)
        intent_aligned = intent_analysis.get('intent_aligned', False)
        power_words = title_analysis.get('metrics', {}).get('power_words_count', 0)
        
        # Base CTR from title score
        ctr_base = title_score
        
        # Boost if intent aligned
        if intent_aligned:
            ctr_base += 10
        
        # Boost for power words
        if power_words >= 1:
            ctr_base += 5
        
        return min(ctr_base, 100.0)
    
    def _estimate_ctr_from_title(self, title: str) -> float:
        """Quick CTR estimate from title alone."""
        title_lower = title.lower()
        power_words = ['ultimate', 'complete', 'best', 'top', 'amazing', 'shocking', 'secret']
        has_power_word = any(word in title_lower for word in power_words)
        
        # Base score
        score = 50.0
        
        # Length bonus
        if 50 <= len(title) <= 65:
            score += 20.0
        
        # Power word bonus
        if has_power_word:
            score += 20.0
        
        # Numbers bonus
        import re
        if re.search(r'\d+', title):
            score += 10.0
        
        return min(score, 100.0)
    
    def _compile_optimization_steps(self, improvements: Dict[str, Any]) -> List[str]:
        """Compile optimization steps from improvements."""
        steps = []
        
        # High priority items first
        for category, suggestions in improvements.items():
            for suggestion in suggestions[:3]:  # Top 3 per category
                steps.append(f"{category.capitalize()}: {suggestion}")
        
        return steps[:10]  # Limit to top 10
    
    def _get_ab_recommendation(
        self,
        winner: str,
        score_a: float,
        score_b: float,
        ctr_a: float,
        ctr_b: float
    ) -> str:
        """Get A/B comparison recommendation."""
        if winner == 'A':
            if ctr_a > ctr_b:
                return f"Version A wins with better SEO score ({score_a:.1f}) and higher CTR potential ({ctr_a:.1f}%). Use this version."
            else:
                return f"Version A wins with better SEO score ({score_a:.1f}). Consider testing CTR separately."
        else:
            if ctr_b > ctr_a:
                return f"Version B wins with better SEO score ({score_b:.1f}) and higher CTR potential ({ctr_b:.1f}%). Use this version."
            else:
                return f"Version B wins with better SEO score ({score_b:.1f}). Consider testing CTR separately."
    
    def _empty_result(
        self,
        title: str,
        description: str,
        tags: List[str],
        keyword: str
    ) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'seo_score': 0.0,
            'title_score': 0.0,
            'description_score': 0.0,
            'tag_score': 0.0,
            'keyword_match_score': 0.0,
            'ranking_probability': 0.0,
            'ranking_tier': 'Low',
            'intent_aligned': False,
            'optimization_steps': [],
            'improvements': {'title': [], 'description': [], 'tags': []},
            'checklist': [],
            'recommended_tags': tags,
            'suggested_title': title,
            'optimized_description': description
        }


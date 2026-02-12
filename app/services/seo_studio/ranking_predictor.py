"""Ranking probability prediction engine."""
from typing import Dict, Any
from app.utils.logging import get_logger

logger = get_logger(__name__)


class RankingPredictor:
    """Predict ranking probability for videos."""
    
    def predict_ranking(
        self,
        seo_score: float,
        volume_score: float = None,
        competition_score: float = None,
        opportunity_score: float = None,
        channel_authority: float = None,
        ctr_strength: float = None,
        keyword_data: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        Predict ranking probability.
        
        Args:
            seo_score: Overall SEO score (0-100)
            volume_score: Search volume score from Keyword Explorer
            competition_score: Competition score from Keyword Explorer
            opportunity_score: Opportunity score from Keyword Explorer
            channel_authority: Channel authority score (0-100)
            ctr_strength: Estimated CTR strength (0-100)
            keyword_data: Full keyword data from Keyword Explorer
        
        Returns:
            Dictionary with ranking probability and factors
        """
        try:
            # Use keyword data if provided
            if keyword_data:
                volume_score = volume_score or keyword_data.get('volume_score', 50)
                competition_score = competition_score or keyword_data.get('competition_score', 50)
                opportunity_score = opportunity_score or keyword_data.get('opportunity_score', 50)
            
            # Default values if not provided
            volume_score = volume_score or 50.0
            competition_score = competition_score or 50.0
            opportunity_score = opportunity_score or 50.0
            channel_authority = channel_authority or 50.0
            ctr_strength = ctr_strength or 50.0
            
            # Calculate ranking probability
            # Formula: weighted combination of factors
            ranking_probability = (
                seo_score * 0.35 +
                opportunity_score * 0.35 +
                channel_authority * 0.20 +
                ctr_strength * 0.10
            ) / 100.0
            
            # Ensure probability is between 0 and 1
            ranking_probability = max(0.0, min(1.0, ranking_probability))
            
            # Calculate individual factor contributions
            factors = {
                'seo_contribution': round(seo_score * 0.35 / 100, 3),
                'opportunity_contribution': round(opportunity_score * 0.35 / 100, 3),
                'channel_authority_contribution': round(channel_authority * 0.20 / 100, 3),
                'ctr_contribution': round(ctr_strength * 0.10 / 100, 3)
            }
            
            # Determine ranking tier
            if ranking_probability >= 0.75:
                tier = "High"
                tier_description = "Excellent chance of ranking in top 10"
            elif ranking_probability >= 0.60:
                tier = "Medium-High"
                tier_description = "Good chance of ranking in top 20"
            elif ranking_probability >= 0.45:
                tier = "Medium"
                tier_description = "Moderate chance of ranking in top 50"
            elif ranking_probability >= 0.30:
                tier = "Low-Medium"
                tier_description = "Some chance of ranking, needs improvement"
            else:
                tier = "Low"
                tier_description = "Low chance of ranking, significant optimization needed"
            
            # Generate recommendations
            recommendations = self._generate_recommendations(
                ranking_probability, seo_score, opportunity_score,
                channel_authority, ctr_strength
            )
            
            return {
                'ranking_probability': round(ranking_probability, 3),
                'ranking_tier': tier,
                'tier_description': tier_description,
                'factors': factors,
                'input_scores': {
                    'seo_score': round(seo_score, 2),
                    'volume_score': round(volume_score, 2),
                    'competition_score': round(competition_score, 2),
                    'opportunity_score': round(opportunity_score, 2),
                    'channel_authority': round(channel_authority, 2),
                    'ctr_strength': round(ctr_strength, 2)
                },
                'recommendations': recommendations
            }
            
        except Exception as e:
            logger.error("Error predicting ranking", error=str(e))
            return {
                'ranking_probability': 0.0,
                'ranking_tier': 'Low',
                'tier_description': 'Unable to calculate ranking probability',
                'factors': {},
                'input_scores': {},
                'recommendations': ['Fix errors in analysis']
            }
    
    def _generate_recommendations(
        self,
        probability: float,
        seo_score: float,
        opportunity_score: float,
        channel_authority: float,
        ctr_strength: float
    ) -> list:
        """Generate recommendations to improve ranking probability."""
        recommendations = []
        
        if probability < 0.5:
            recommendations.append("Overall ranking probability is low. Focus on improving multiple factors.")
        
        if seo_score < 70:
            recommendations.append(f"Improve SEO score (currently {seo_score:.1f}). Optimize title, description, and tags.")
        
        if opportunity_score < 50:
            recommendations.append("Target keywords with better opportunity scores (lower competition, higher volume).")
        
        if channel_authority < 60:
            recommendations.append("Build channel authority through consistent posting and engagement.")
        
        if ctr_strength < 60:
            recommendations.append("Improve CTR by optimizing title and thumbnail for better click-through rates.")
        
        if probability >= 0.75:
            recommendations.append("Excellent optimization! Maintain current strategy and monitor performance.")
        
        return recommendations


"""Geographic Intelligence Engine for geo-based revenue and market analysis."""
from typing import Dict, Any, List, Optional
from datetime import datetime
from collections import defaultdict
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class GeographicIntelligence:
    """Comprehensive geographic intelligence engine."""
    
    # Country-based RPM multipliers (relative to US baseline of $2.50)
    COUNTRY_RPM_MULTIPLIERS = {
        'US': 1.0, 'CA': 0.85, 'GB': 0.80, 'AU': 0.75, 'DE': 0.70,
        'FR': 0.65, 'IT': 0.60, 'ES': 0.55, 'NL': 0.70, 'SE': 0.65,
        'NO': 0.65, 'DK': 0.65, 'FI': 0.60, 'CH': 0.75, 'AT': 0.65,
        'BE': 0.65, 'IE': 0.70, 'NZ': 0.70, 'SG': 0.60, 'JP': 0.55,
        'KR': 0.50, 'IN': 0.15, 'BR': 0.20, 'MX': 0.25, 'AR': 0.20,
        'CL': 0.25, 'CO': 0.20, 'PE': 0.20, 'PH': 0.15, 'ID': 0.15,
        'TH': 0.20, 'VN': 0.15, 'MY': 0.25, 'TR': 0.30, 'PL': 0.40,
        'CZ': 0.45, 'HU': 0.40, 'RO': 0.35, 'GR': 0.40, 'PT': 0.45,
        'RU': 0.25, 'UA': 0.20, 'SA': 0.35, 'AE': 0.40, 'IL': 0.50,
        'ZA': 0.30, 'EG': 0.20, 'NG': 0.15, 'KE': 0.15, 'GH': 0.15,
    }
    
    BASE_RPM = 2.5
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Dict[str, Any]):
        """
        Initialize Geographic Intelligence Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, etc.
            channel_info: Channel information including subscriber_count, view_count, etc.
        """
        self.videos = videos
        self.channel_info = channel_info
        self.subscriber_count = channel_info.get('subscriber_count', 0) or 0
        
    def calculate_geographic_intelligence(self) -> Dict[str, Any]:
        """Calculate comprehensive geographic intelligence."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            geo_weighted_rpm = self._calculate_geo_weighted_rpm()
            primary_market_revenue = self._calculate_primary_market_revenue()
            high_value_markets = self._detect_high_value_markets()
            geo_sensitivity = self._calculate_geo_sensitivity()
            language_inference = self._infer_language_audience()
            expansion_opportunity = self._calculate_expansion_opportunity()
            regional_benchmark = self._calculate_regional_benchmark()
            country_multipliers = self._get_country_multipliers()
            international_growth = self._calculate_international_growth()
            market_dependency_risk = self._calculate_market_dependency_risk()
            
            return {
                'geo_weighted_rpm': geo_weighted_rpm,
                'primary_market_revenue': primary_market_revenue,
                'high_value_markets': high_value_markets,
                'geo_sensitivity_score': geo_sensitivity,
                'language_audience_inference': language_inference,
                'expansion_opportunity_score': expansion_opportunity,
                'regional_benchmark': regional_benchmark,
                'country_multipliers': country_multipliers,
                'international_growth_index': international_growth,
                'market_dependency_risk': market_dependency_risk,
                'summary': {
                    'total_videos': len(self.videos),
                    'subscriber_count': self.subscriber_count,
                    'total_estimated_revenue': sum(
                        (v.get('view_count', 0) or 0) / 1000 * self.BASE_RPM 
                        for v in self.videos
                    )
                }
            }
            
        except Exception as e:
            logger.error("Error calculating geographic intelligence", error=str(e))
            return self._empty_response()
    
    def _calculate_geo_weighted_rpm(self) -> Dict[str, Any]:
        """Calculate geo-weighted RPM based on estimated audience distribution."""
        # Estimate audience distribution (default: 40% US, 20% other high-value, 40% rest)
        # In a real implementation, this would use actual analytics data
        estimated_distribution = {
            'US': 0.40,
            'CA': 0.05,
            'GB': 0.05,
            'AU': 0.03,
            'DE': 0.04,
            'FR': 0.03,
            'IN': 0.10,
            'BR': 0.05,
            'MX': 0.03,
            'Other': 0.22
        }
        
        # Calculate weighted RPM
        weighted_rpm = 0
        for country, share in estimated_distribution.items():
            if country == 'Other':
                # Average of lower-tier countries
                multiplier = 0.30
            else:
                multiplier = self.COUNTRY_RPM_MULTIPLIERS.get(country, 0.30)
            
            weighted_rpm += self.BASE_RPM * multiplier * share
        
        # Calculate total revenue with geo-weighting
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        geo_weighted_revenue = (total_views / 1000) * weighted_rpm
        
        # Standard revenue (without geo-weighting)
        standard_revenue = (total_views / 1000) * self.BASE_RPM
        
        return {
            'weighted_rpm': round(weighted_rpm, 2),
            'standard_rpm': self.BASE_RPM,
            'difference_percentage': round(((weighted_rpm - self.BASE_RPM) / self.BASE_RPM) * 100, 2),
            'geo_weighted_revenue': round(geo_weighted_revenue, 2),
            'standard_revenue': round(standard_revenue, 2),
            'estimated_distribution': estimated_distribution,
            'currency': 'USD'
        }
    
    def _calculate_primary_market_revenue(self) -> Dict[str, Any]:
        """Estimate revenue from primary market."""
        # Assume primary market is US (40% of views)
        primary_market = 'US'
        primary_market_share = 0.40
        
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        primary_market_views = total_views * primary_market_share
        
        primary_rpm = self.BASE_RPM * self.COUNTRY_RPM_MULTIPLIERS.get(primary_market, 1.0)
        primary_market_revenue = (primary_market_views / 1000) * primary_rpm
        
        # Calculate percentage of total revenue
        total_revenue = (total_views / 1000) * self.BASE_RPM
        revenue_percentage = (primary_market_revenue / total_revenue * 100) if total_revenue > 0 else 0
        
        return {
            'primary_market': primary_market,
            'market_share': round(primary_market_share * 100, 1),
            'estimated_views': round(primary_market_views, 0),
            'rpm': round(primary_rpm, 2),
            'estimated_revenue': round(primary_market_revenue, 2),
            'revenue_percentage': round(revenue_percentage, 1),
            'currency': 'USD'
        }
    
    def _detect_high_value_markets(self) -> Dict[str, Any]:
        """Detect high-value markets based on RPM multipliers."""
        # Sort countries by RPM multiplier
        sorted_countries = sorted(
            self.COUNTRY_RPM_MULTIPLIERS.items(),
            key=lambda x: x[1],
            reverse=True
        )
        
        # Top 10 high-value markets
        top_markets = []
        for country, multiplier in sorted_countries[:10]:
            rpm = self.BASE_RPM * multiplier
            total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
            # Estimate 2% share for each top market
            estimated_views = total_views * 0.02
            estimated_revenue = (estimated_views / 1000) * rpm
            
            top_markets.append({
                'country': country,
                'rpm_multiplier': round(multiplier, 3),
                'estimated_rpm': round(rpm, 2),
                'estimated_views': round(estimated_views, 0),
                'estimated_revenue': round(estimated_revenue, 2),
                'value_tier': 'Tier 1' if multiplier >= 0.70 else 'Tier 2' if multiplier >= 0.50 else 'Tier 3'
            })
        
        return {
            'high_value_markets': top_markets,
            'total_high_value_revenue': round(sum(m['estimated_revenue'] for m in top_markets), 2),
            'count': len(top_markets)
        }
    
    def _calculate_geo_sensitivity(self) -> Dict[str, Any]:
        """Calculate geo-based revenue sensitivity score."""
        # Calculate how sensitive revenue is to geographic distribution
        # Higher concentration in high-value markets = lower sensitivity
        # Higher concentration in low-value markets = higher sensitivity
        
        # Estimate current distribution (default scenario)
        high_value_share = 0.50  # US + other Tier 1 countries
        mid_value_share = 0.30   # Tier 2 countries
        low_value_share = 0.20   # Tier 3 countries
        
        # Calculate weighted RPM for current distribution
        current_rpm = (
            self.BASE_RPM * 0.85 * high_value_share +  # Average Tier 1
            self.BASE_RPM * 0.40 * mid_value_share +   # Average Tier 2
            self.BASE_RPM * 0.20 * low_value_share     # Average Tier 3
        )
        
        # Calculate worst-case (all low-value)
        worst_case_rpm = self.BASE_RPM * 0.20
        
        # Calculate best-case (all high-value)
        best_case_rpm = self.BASE_RPM * 1.0
        
        # Sensitivity score (0-100): higher = more sensitive
        # Based on difference between current and worst-case
        sensitivity_score = ((current_rpm - worst_case_rpm) / (best_case_rpm - worst_case_rpm)) * 100
        sensitivity_score = max(0, min(100, 100 - sensitivity_score))  # Invert so higher = more sensitive
        
        return {
            'score': round(sensitivity_score, 1),
            'level': 'High Risk' if sensitivity_score >= 70 else \
                    'Moderate Risk' if sensitivity_score >= 40 else \
                    'Low Risk' if sensitivity_score >= 20 else 'Very Low Risk',
            'current_rpm': round(current_rpm, 2),
            'worst_case_rpm': round(worst_case_rpm, 2),
            'best_case_rpm': round(best_case_rpm, 2),
            'distribution': {
                'high_value_share': round(high_value_share * 100, 1),
                'mid_value_share': round(mid_value_share * 100, 1),
                'low_value_share': round(low_value_share * 100, 1)
            }
        }
    
    def _infer_language_audience(self) -> Dict[str, Any]:
        """Infer language-based audience from content analysis."""
        # Analyze video titles and descriptions to infer language
        # Default: English (most common)
        
        # In a real implementation, this would analyze actual video content
        # For now, we'll use a default distribution
        language_distribution = {
            'English': 0.65,
            'Spanish': 0.15,
            'Portuguese': 0.05,
            'Hindi': 0.05,
            'Other': 0.10
        }
        
        # Map languages to primary countries
        language_countries = {
            'English': ['US', 'GB', 'CA', 'AU', 'NZ', 'IE'],
            'Spanish': ['ES', 'MX', 'AR', 'CL', 'CO', 'PE'],
            'Portuguese': ['BR', 'PT'],
            'Hindi': ['IN'],
            'Other': []
        }
        
        # Calculate estimated revenue by language
        language_revenue = []
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        
        for language, share in language_distribution.items():
            if language == 'Other':
                avg_multiplier = 0.30
            else:
                # Average multiplier for countries speaking this language
                countries = language_countries.get(language, [])
                if countries:
                    multipliers = [self.COUNTRY_RPM_MULTIPLIERS.get(c, 0.30) for c in countries]
                    avg_multiplier = statistics.mean(multipliers) if multipliers else 0.30
                else:
                    avg_multiplier = 0.30
            
            language_views = total_views * share
            language_rpm = self.BASE_RPM * avg_multiplier
            language_revenue_est = (language_views / 1000) * language_rpm
            
            language_revenue.append({
                'language': language,
                'estimated_share': round(share * 100, 1),
                'estimated_views': round(language_views, 0),
                'estimated_rpm': round(language_rpm, 2),
                'estimated_revenue': round(language_revenue_est, 2),
                'primary_countries': language_countries.get(language, [])
            })
        
        # Sort by revenue
        language_revenue.sort(key=lambda x: x['estimated_revenue'], reverse=True)
        
        return {
            'primary_language': language_revenue[0]['language'] if language_revenue else 'Unknown',
            'language_distribution': language_distribution,
            'language_revenue': language_revenue,
            'total_estimated_revenue': round(sum(l['estimated_revenue'] for l in language_revenue), 2)
        }
    
    def _calculate_expansion_opportunity(self) -> Dict[str, Any]:
        """Calculate market expansion opportunity score."""
        # Score based on:
        # 1. Current market concentration (diversification opportunity)
        # 2. High-value markets not yet tapped
        # 3. Growth potential in existing markets
        
        # Estimate current market concentration
        # High concentration = high expansion opportunity
        estimated_concentration = 0.40  # 40% in primary market
        
        # Count untapped high-value markets
        # Assume currently only in top 5 markets
        untapped_high_value = len([c for c, m in self.COUNTRY_RPM_MULTIPLIERS.items() 
                                   if m >= 0.70]) - 5
        
        # Calculate opportunity score (0-100)
        concentration_score = min(estimated_concentration * 100, 50)  # Max 50 points
        untapped_score = min(untapped_high_value * 2, 30)  # Max 30 points
        growth_potential_score = 20  # Fixed 20 points for growth potential
        
        opportunity_score = concentration_score + untapped_score + growth_potential_score
        
        return {
            'score': round(opportunity_score, 1),
            'level': 'High Opportunity' if opportunity_score >= 70 else \
                    'Moderate Opportunity' if opportunity_score >= 50 else \
                    'Low Opportunity' if opportunity_score >= 30 else 'Very Low Opportunity',
            'factors': {
                'market_concentration': round(estimated_concentration * 100, 1),
                'untapped_high_value_markets': untapped_high_value,
                'growth_potential': 'High'
            },
            'recommendations': [
                'Focus on content localization for high-value markets',
                'Expand to untapped Tier 1 countries',
                'Optimize for international SEO'
            ] if opportunity_score >= 50 else [
                'Maintain current market focus',
                'Gradual expansion to adjacent markets'
            ]
        }
    
    def _calculate_regional_benchmark(self) -> Dict[str, Any]:
        """Calculate regional revenue benchmarks."""
        # Define regions
        regions = {
            'North America': ['US', 'CA', 'MX'],
            'Europe': ['GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'NO', 'DK', 'FI', 'CH', 'AT', 'BE', 'IE', 'PL', 'CZ', 'HU', 'RO', 'GR', 'PT'],
            'Asia Pacific': ['AU', 'NZ', 'SG', 'JP', 'KR', 'IN', 'PH', 'ID', 'TH', 'VN', 'MY'],
            'Latin America': ['BR', 'AR', 'CL', 'CO', 'PE'],
            'Middle East & Africa': ['SA', 'AE', 'IL', 'ZA', 'EG', 'NG', 'KE', 'GH'],
            'Other': []
        }
        
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        
        regional_data = []
        for region, countries in regions.items():
            if not countries:
                continue
            
            # Calculate average RPM for region
            multipliers = [self.COUNTRY_RPM_MULTIPLIERS.get(c, 0.30) for c in countries]
            avg_multiplier = statistics.mean(multipliers) if multipliers else 0.30
            regional_rpm = self.BASE_RPM * avg_multiplier
            
            # Estimate 15% share per region (default distribution)
            regional_share = 0.15
            regional_views = total_views * regional_share
            regional_revenue = (regional_views / 1000) * regional_rpm
            
            regional_data.append({
                'region': region,
                'countries_count': len(countries),
                'average_rpm_multiplier': round(avg_multiplier, 3),
                'estimated_rpm': round(regional_rpm, 2),
                'estimated_views': round(regional_views, 0),
                'estimated_revenue': round(regional_revenue, 2),
                'revenue_percentage': round(regional_share * 100, 1)
            })
        
        # Sort by revenue
        regional_data.sort(key=lambda x: x['estimated_revenue'], reverse=True)
        
        return {
            'regions': regional_data,
            'total_regional_revenue': round(sum(r['estimated_revenue'] for r in regional_data), 2),
            'top_region': regional_data[0]['region'] if regional_data else 'N/A'
        }
    
    def _get_country_multipliers(self) -> Dict[str, Any]:
        """Get country revenue multiplier database."""
        # Sort by multiplier
        sorted_multipliers = sorted(
            self.COUNTRY_RPM_MULTIPLIERS.items(),
            key=lambda x: x[1],
            reverse=True
        )
        
        country_data = []
        for country, multiplier in sorted_multipliers:
            rpm = self.BASE_RPM * multiplier
            country_data.append({
                'country': country,
                'rpm_multiplier': round(multiplier, 3),
                'estimated_rpm': round(rpm, 2),
                'tier': 'Tier 1' if multiplier >= 0.70 else \
                       'Tier 2' if multiplier >= 0.50 else \
                       'Tier 3' if multiplier >= 0.30 else 'Tier 4'
            })
        
        return {
            'countries': country_data,
            'total_countries': len(country_data),
            'tier_distribution': {
                'tier_1': len([c for c in country_data if c['tier'] == 'Tier 1']),
                'tier_2': len([c for c in country_data if c['tier'] == 'Tier 2']),
                'tier_3': len([c for c in country_data if c['tier'] == 'Tier 3']),
                'tier_4': len([c for c in country_data if c['tier'] == 'Tier 4'])
            }
        }
    
    def _calculate_international_growth(self) -> Dict[str, Any]:
        """Calculate international growth potential index."""
        # Factors:
        # 1. Current international reach (diversity of markets)
        # 2. High-value market penetration
        # 3. Language diversity
        # 4. Regional coverage
        
        # Estimate current international metrics
        estimated_international_share = 0.60  # 60% non-primary market
        high_value_market_penetration = 0.30  # 30% in high-value markets
        language_diversity = 3  # Number of languages
        regional_coverage = 4  # Number of regions
        
        # Calculate index (0-100)
        international_share_score = min(estimated_international_share * 100, 40)
        penetration_score = min(high_value_market_penetration * 100, 30)
        language_score = min(language_diversity * 5, 15)
        regional_score = min(regional_coverage * 2.5, 15)
        
        growth_index = international_share_score + penetration_score + language_score + regional_score
        
        return {
            'index': round(growth_index, 1),
            'level': 'High Potential' if growth_index >= 70 else \
                    'Moderate Potential' if growth_index >= 50 else \
                    'Low Potential' if growth_index >= 30 else 'Very Low Potential',
            'factors': {
                'international_share': round(estimated_international_share * 100, 1),
                'high_value_penetration': round(high_value_market_penetration * 100, 1),
                'language_diversity': language_diversity,
                'regional_coverage': regional_coverage
            },
            'growth_opportunities': [
                'Expand to additional high-value markets',
                'Increase content localization',
                'Target underserved regions'
            ] if growth_index < 70 else [
                'Maintain international presence',
                'Optimize existing markets'
            ]
        }
    
    def _calculate_market_dependency_risk(self) -> Dict[str, Any]:
        """Calculate market dependency risk score."""
        # Risk factors:
        # 1. High concentration in single market (high risk)
        # 2. Dependence on low-value markets (high risk)
        # 3. Limited market diversification (high risk)
        
        # Estimate current distribution
        primary_market_share = 0.40  # 40% in primary market
        high_value_share = 0.50  # 50% in high-value markets
        market_diversity = 0.30  # 30% of revenue from diverse markets
        
        # Calculate risk components
        concentration_risk = min(primary_market_share * 100, 50)  # Max 50 points
        value_risk = (1 - high_value_share) * 30  # Max 30 points
        diversity_risk = (1 - market_diversity) * 20  # Max 20 points
        
        total_risk = concentration_risk + value_risk + diversity_risk
        
        return {
            'score': round(total_risk, 1),
            'level': 'High Risk' if total_risk >= 70 else \
                    'Moderate Risk' if total_risk >= 50 else \
                    'Low Risk' if total_risk >= 30 else 'Very Low Risk',
            'risk_factors': {
                'concentration_risk': round(concentration_risk, 1),
                'value_risk': round(value_risk, 1),
                'diversity_risk': round(diversity_risk, 1)
            },
            'mitigation_strategies': [
                'Diversify revenue across multiple markets',
                'Reduce dependence on single primary market',
                'Expand to additional high-value markets',
                'Develop content for underserved regions'
            ] if total_risk >= 50 else [
                'Maintain current market diversification',
                'Monitor market concentration trends'
            ]
        }
    
    def _empty_response(self) -> Dict[str, Any]:
        """Return empty response structure."""
        return {
            'geo_weighted_rpm': {'weighted_rpm': 0},
            'primary_market_revenue': {'estimated_revenue': 0},
            'high_value_markets': {'high_value_markets': []},
            'geo_sensitivity_score': {'score': 0},
            'language_audience_inference': {'primary_language': 'Unknown'},
            'expansion_opportunity_score': {'score': 0},
            'regional_benchmark': {'regions': []},
            'country_multipliers': {'countries': []},
            'international_growth_index': {'index': 0},
            'market_dependency_risk': {'score': 0},
            'summary': {}
        }


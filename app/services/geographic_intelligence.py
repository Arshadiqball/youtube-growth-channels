"""Geographic Intelligence Engine — real data only; no sample or estimated distributions."""
from typing import Dict, Any, List
from app.utils.logging import get_logger

logger = get_logger(__name__)


class GeographicIntelligence:
    """
    Geographic intelligence using only real channel/video data.
    Audience geography is not available from the public YouTube Data API;
    use YouTube Studio Analytics for actual geographic breakdown.
    """

    # Country-based RPM multipliers (reference only; relative to US baseline)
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

    BASE_RPM = 2.5  # US baseline $/1000 views (reference)

    def __init__(self, videos: List[Dict[str, Any]], channel_info: Dict[str, Any]):
        self.videos = videos
        self.channel_info = channel_info
        self.subscriber_count = channel_info.get('subscriber_count', 0) or 0

    def calculate_geographic_intelligence(self) -> Dict[str, Any]:
        """Calculate geographic intelligence from real data only (no sample distributions)."""
        try:
            if not self.videos:
                return self._empty_response()

            total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
            baseline_revenue = (total_views / 1000) * self.BASE_RPM

            summary = {
                'total_videos': len(self.videos),
                'subscriber_count': self.subscriber_count,
                'total_views': total_views,
                'baseline_estimated_revenue_usd': round(baseline_revenue, 2),
                'baseline_rpm_usd': self.BASE_RPM,
                'disclaimer': (
                    'Revenue is estimated using a US baseline RPM. Actual revenue depends on '
                    'your audience geography, which is only available in YouTube Studio Analytics.'
                ),
            }

            country_multipliers = self._get_country_multipliers()

            return {
                'summary': summary,
                'country_multipliers': country_multipliers,
                'data_availability': {
                    'audience_geography_available': False,
                    'message': (
                        'Geographic audience breakdown is not available from the YouTube Data API. '
                        'For real viewer geography and geo-weighted revenue, use YouTube Studio → Analytics → Audience.'
                    ),
                },
            }
        except Exception as e:
            logger.error("Error calculating geographic intelligence", error=str(e))
            return self._empty_response()

    def _get_country_multipliers(self) -> Dict[str, Any]:
        """Reference: country RPM multipliers (industry-typical; not channel-specific)."""
        sorted_multipliers = sorted(
            self.COUNTRY_RPM_MULTIPLIERS.items(),
            key=lambda x: x[1],
            reverse=True,
        )
        country_data = []
        for country, multiplier in sorted_multipliers:
            rpm = self.BASE_RPM * multiplier
            country_data.append({
                'country': country,
                'rpm_multiplier': round(multiplier, 3),
                'estimated_rpm_usd': round(rpm, 2),
                'tier': (
                    'Tier 1' if multiplier >= 0.70 else
                    'Tier 2' if multiplier >= 0.50 else
                    'Tier 3' if multiplier >= 0.30 else 'Tier 4'
                ),
            })
        return {
            'countries': country_data,
            'total_countries': len(country_data),
            'tier_distribution': {
                'tier_1': len([c for c in country_data if c['tier'] == 'Tier 1']),
                'tier_2': len([c for c in country_data if c['tier'] == 'Tier 2']),
                'tier_3': len([c for c in country_data if c['tier'] == 'Tier 3']),
                'tier_4': len([c for c in country_data if c['tier'] == 'Tier 4']),
            },
            'note': 'Use these as reference only. Weight by your actual audience % in YouTube Studio to estimate geo-weighted revenue.',
        }

    def _empty_response(self) -> Dict[str, Any]:
        return {
            'summary': {
                'total_videos': 0,
                'subscriber_count': 0,
                'total_views': 0,
                'baseline_estimated_revenue_usd': 0,
                'baseline_rpm_usd': self.BASE_RPM,
                'disclaimer': '',
            },
            'country_multipliers': {'countries': [], 'total_countries': 0, 'tier_distribution': {}, 'note': ''},
            'data_availability': {
                'audience_geography_available': False,
                'message': 'Geographic audience data is not available from the YouTube Data API.',
            },
        }

"""Revenue Intelligence Engine for YouTube channel revenue estimation and analysis."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class RevenueEngine:
    """Comprehensive revenue estimation and analysis engine."""
    
    # Base RPM values (Revenue Per Mille - per 1000 views)
    BASE_RPM_LONG_FORM = 2.5  # $2.50 per 1000 views (average)
    BASE_RPM_SHORTS = 0.05     # $0.05 per 1000 views (Shorts have much lower RPM)
    
    # Country-based RPM multipliers (relative to US average)
    COUNTRY_RPM_MULTIPLIERS = {
        'US': 1.0, 'CA': 0.85, 'GB': 0.80, 'AU': 0.75, 'DE': 0.70,
        'FR': 0.65, 'IT': 0.60, 'ES': 0.55, 'NL': 0.70, 'SE': 0.75,
        'NO': 0.75, 'DK': 0.70, 'FI': 0.70, 'CH': 0.80, 'AT': 0.70,
        'BE': 0.65, 'IE': 0.70, 'NZ': 0.70, 'SG': 0.60, 'HK': 0.55,
        'JP': 0.50, 'KR': 0.45, 'IN': 0.15, 'BR': 0.20, 'MX': 0.25,
        'AR': 0.20, 'CL': 0.25, 'CO': 0.20, 'PE': 0.20, 'PH': 0.15,
        'ID': 0.15, 'TH': 0.20, 'VN': 0.15, 'MY': 0.20, 'TW': 0.40,
        'PK': 0.10, 'BD': 0.10, 'EG': 0.15, 'ZA': 0.25, 'NG': 0.10,
        'KE': 0.10, 'GH': 0.10, 'ET': 0.08, 'TZ': 0.08, 'UG': 0.08,
    }
    
    # Niche-based RPM multipliers
    NICHE_RPM_MULTIPLIERS = {
        'finance': 3.5, 'crypto': 3.0, 'tech': 2.5, 'business': 2.8,
        'education': 2.0, 'gaming': 1.2, 'entertainment': 1.5,
        'lifestyle': 1.8, 'fitness': 2.0, 'cooking': 1.8,
        'travel': 1.5, 'music': 1.0, 'sports': 1.5, 'news': 2.2,
        'politics': 2.5, 'science': 2.0, 'health': 2.2, 'beauty': 1.8,
        'fashion': 1.6, 'comedy': 1.2, 'vlogs': 1.5, 'tutorials': 1.8,
        'reviews': 2.0, 'documentary': 1.8, 'animation': 1.0,
        'default': 1.5
    }
    
    # Video length RPM boosters (for long-form)
    LENGTH_RPM_MULTIPLIERS = {
        (0, 60): 0.3,      # 0-1 min (Shorts)
        (60, 300): 0.8,    # 1-5 min
        (300, 600): 1.0,   # 5-10 min (baseline)
        (600, 1200): 1.2,  # 10-20 min
        (1200, 1800): 1.4, # 20-30 min
        (1800, 3600): 1.6, # 30-60 min
        (3600, float('inf')): 1.8  # 60+ min
    }
    
    # Engagement-based RPM adjustments
    ENGAGEMENT_RPM_MULTIPLIERS = {
        (0, 1): 0.7,       # 0-1% engagement
        (1, 2): 0.85,      # 1-2% engagement
        (2, 3): 1.0,       # 2-3% engagement (baseline)
        (3, 5): 1.15,      # 3-5% engagement
        (5, 8): 1.3,       # 5-8% engagement
        (8, 12): 1.5,      # 8-12% engagement
        (12, float('inf')): 1.8  # 12%+ engagement
    }
    
    # Seasonal adjustment factors (month-based)
    SEASONAL_MULTIPLIERS = {
        1: 1.05,   # January
        2: 0.95,   # February
        3: 1.0,    # March
        4: 1.0,    # April
        5: 0.98,   # May
        6: 0.95,   # June
        7: 0.92,   # July (summer dip)
        8: 0.90,   # August (summer dip)
        9: 1.05,   # September
        10: 1.10,  # October
        11: 1.15,  # November (holiday shopping)
        12: 1.20   # December (holiday shopping)
    }
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Optional[Dict[str, Any]] = None):
        """
        Initialize Revenue Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, comment_count, 
                   published_at, duration_seconds, is_short, etc.
            channel_info: Optional channel information (country, niche, etc.)
        """
        self.videos = videos
        self.channel_info = channel_info or {}
        self.channel_country = channel_info.get('country', 'US')
        self.channel_niche = channel_info.get('niche', 'default')
        
    def calculate_revenue_intelligence(self) -> Dict[str, Any]:
        """Calculate comprehensive revenue intelligence."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate monetized views
            monetized_views = self._calculate_monetized_views()
            
            # Calculate adjusted RPM
            adjusted_rpm = self._calculate_adjusted_rpm()
            
            # Calculate revenue estimates
            lifetime_revenue = self._estimate_lifetime_revenue(monetized_views, adjusted_rpm)
            monthly_revenue = self._estimate_monthly_revenue(monetized_views, adjusted_rpm)
            weekly_revenue = self._estimate_weekly_revenue(monetized_views, adjusted_rpm)
            daily_revenue = self._estimate_daily_revenue(monetized_views, adjusted_rpm)
            
            # Revenue range projection
            revenue_range = self._calculate_revenue_range(monetized_views, adjusted_rpm)
            
            # Revenue metrics
            confidence_score = self._calculate_confidence_score()
            volatility_index = self._calculate_volatility_index()
            growth_rate = self._calculate_growth_rate()
            trend_forecast = self._calculate_trend_forecast()
            stability_score = self._calculate_stability_score()
            acceleration_indicator = self._calculate_acceleration_indicator()
            
            # Format-based analysis
            format_split = self._calculate_format_split()
            
            # Country and niche analysis
            country_rpm = self._calculate_country_rpm()
            niche_rpm = self._calculate_niche_rpm()
            
            return {
                'monetized_views': monetized_views,
                'adjusted_rpm': adjusted_rpm,
                'revenue_estimates': {
                    'lifetime': lifetime_revenue,
                    'monthly': monthly_revenue,
                    'weekly': weekly_revenue,
                    'daily': daily_revenue,
                    'range': revenue_range
                },
                'rpm_analysis': {
                    'base_rpm': adjusted_rpm['base'],
                    'country_rpm': country_rpm,
                    'niche_rpm': niche_rpm,
                    'format_split': format_split,
                    'length_boost': adjusted_rpm['length_boost'],
                    'engagement_adjustment': adjusted_rpm['engagement_adjustment'],
                    'seasonal_adjustment': adjusted_rpm['seasonal_adjustment']
                },
                'revenue_metrics': {
                    'confidence_score': confidence_score,
                    'volatility_index': volatility_index,
                    'growth_rate': growth_rate,
                    'trend_forecast': trend_forecast,
                    'stability_score': stability_score,
                    'acceleration_indicator': acceleration_indicator
                },
                'sensitivity_analysis': self._calculate_sensitivity_analysis(monetized_views, adjusted_rpm),
                'video_revenue_breakdown': self._calculate_video_revenue_breakdown()
            }
            
        except Exception as e:
            logger.error("Error calculating revenue intelligence", error=str(e))
            return self._empty_response()
    
    def _calculate_monetized_views(self) -> Dict[str, Any]:
        """Calculate monetized views (not all views are monetized)."""
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        
        # YouTube typically monetizes 60-80% of views
        # Higher engagement = higher monetization rate
        avg_engagement = self._calculate_avg_engagement()
        monetization_rate = 0.60 + (min(avg_engagement, 5.0) / 5.0) * 0.20  # 60-80%
        
        monetized_views = int(total_views * monetization_rate)
        
        return {
            'total_views': total_views,
            'monetized_views': monetized_views,
            'monetization_rate': round(monetization_rate * 100, 2),
            'non_monetized_views': total_views - monetized_views
        }
    
    def _calculate_adjusted_rpm(self) -> Dict[str, Any]:
        """Calculate adjusted RPM considering all factors."""
        # Base RPM (format-based)
        long_form_views = sum(v.get('view_count', 0) or 0 for v in self.videos if not v.get('is_short', 0))
        shorts_views = sum(v.get('view_count', 0) or 0 for v in self.videos if v.get('is_short', 0))
        total_views = long_form_views + shorts_views
        
        if total_views == 0:
            return {
                'base': 0,
                'country_multiplier': 1.0,
                'niche_multiplier': 1.0,
                'length_boost': 1.0,
                'engagement_adjustment': 1.0,
                'seasonal_adjustment': 1.0,
                'final_rpm': 0
            }
        
        # Weighted base RPM
        long_form_ratio = long_form_views / total_views if total_views > 0 else 0
        shorts_ratio = shorts_views / total_views if total_views > 0 else 0
        base_rpm = (self.BASE_RPM_LONG_FORM * long_form_ratio) + (self.BASE_RPM_SHORTS * shorts_ratio)
        
        # Country multiplier
        country_multiplier = self.COUNTRY_RPM_MULTIPLIERS.get(self.channel_country, 1.0)
        
        # Niche multiplier
        niche_multiplier = self.NICHE_RPM_MULTIPLIERS.get(self.channel_niche.lower(), 
                                                          self.NICHE_RPM_MULTIPLIERS['default'])
        
        # Length boost (for long-form videos)
        length_boost = self._calculate_length_boost()
        
        # Engagement adjustment
        engagement_adjustment = self._calculate_engagement_adjustment()
        
        # Seasonal adjustment (current month)
        current_month = datetime.now().month
        seasonal_adjustment = self.SEASONAL_MULTIPLIERS.get(current_month, 1.0)
        
        # Calculate final RPM
        final_rpm = base_rpm * country_multiplier * niche_multiplier * length_boost * engagement_adjustment * seasonal_adjustment
        
        return {
            'base': round(base_rpm, 2),
            'country_multiplier': round(country_multiplier, 2),
            'niche_multiplier': round(niche_multiplier, 2),
            'length_boost': round(length_boost, 2),
            'engagement_adjustment': round(engagement_adjustment, 2),
            'seasonal_adjustment': round(seasonal_adjustment, 2),
            'final_rpm': round(final_rpm, 2)
        }
    
    def _calculate_length_boost(self) -> float:
        """Calculate RPM boost based on average video length."""
        long_form_videos = [v for v in self.videos if not v.get('is_short', 0)]
        if not long_form_videos:
            return 1.0
        
        avg_length = statistics.mean([v.get('duration_seconds', 0) or 0 for v in long_form_videos])
        
        for (min_len, max_len), multiplier in self.LENGTH_RPM_MULTIPLIERS.items():
            if min_len <= avg_length < max_len:
                return multiplier
        
        return 1.0
    
    def _calculate_engagement_adjustment(self) -> float:
        """Calculate RPM adjustment based on engagement rate."""
        avg_engagement = self._calculate_avg_engagement()
        
        for (min_eng, max_eng), multiplier in self.ENGAGEMENT_RPM_MULTIPLIERS.items():
            if min_eng <= avg_engagement < max_eng:
                return multiplier
        
        return 1.0
    
    def _calculate_avg_engagement(self) -> float:
        """Calculate average engagement rate."""
        if not self.videos:
            return 0.0
        
        total_engagement = 0.0
        videos_with_views = 0
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            if views > 0:
                likes = video.get('like_count', 0) or 0
                comments = video.get('comment_count', 0) or 0
                engagement_rate = ((likes + comments) / views) * 100
                total_engagement += engagement_rate
                videos_with_views += 1
        
        return total_engagement / videos_with_views if videos_with_views > 0 else 0.0
    
    def _estimate_lifetime_revenue(self, monetized_views: Dict[str, Any], adjusted_rpm: Dict[str, Any]) -> Dict[str, Any]:
        """Estimate lifetime revenue."""
        rpm = adjusted_rpm['final_rpm']
        views = monetized_views['monetized_views']
        
        # Revenue = (views / 1000) * RPM
        revenue = (views / 1000) * rpm
        
        return {
            'estimated': round(revenue, 2),
            'currency': 'USD',
            'monetized_views': views,
            'rpm_used': rpm
        }
    
    def _estimate_monthly_revenue(self, monetized_views: Dict[str, Any], adjusted_rpm: Dict[str, Any]) -> Dict[str, Any]:
        """Estimate monthly revenue based on recent activity."""
        # Get videos from last 30 days
        thirty_days_ago = datetime.now() - timedelta(days=30)
        recent_videos = [
            v for v in self.videos
            if v.get('published_at') and 
            isinstance(v['published_at'], datetime) and
            v['published_at'] >= thirty_days_ago
        ]
        
        if not recent_videos:
            # Fall back to average monthly views
            total_views = monetized_views['total_views']
            # Estimate channel age
            if self.videos:
                oldest_video = min(v for v in self.videos if v.get('published_at'))
                if oldest_video:
                    channel_age_days = (datetime.now() - oldest_video['published_at']).days
                    if channel_age_days > 0:
                        avg_daily_views = total_views / channel_age_days
                        monthly_views = avg_daily_views * 30
                    else:
                        monthly_views = total_views / 12  # Assume 1 year if can't calculate
                else:
                    monthly_views = total_views / 12
            else:
                monthly_views = 0
        else:
            recent_views = sum(v.get('view_count', 0) or 0 for v in recent_videos)
            monetization_rate = monetized_views['monetization_rate'] / 100
            monthly_views = int(recent_views * monetization_rate)
        
        rpm = adjusted_rpm['final_rpm']
        revenue = (monthly_views / 1000) * rpm
        
        return {
            'estimated': round(revenue, 2),
            'currency': 'USD',
            'monetized_views': monthly_views,
            'rpm_used': rpm,
            'videos_count': len(recent_videos) if recent_videos else 0
        }
    
    def _estimate_weekly_revenue(self, monetized_views: Dict[str, Any], adjusted_rpm: Dict[str, Any]) -> Dict[str, Any]:
        """Estimate weekly revenue."""
        monthly = self._estimate_monthly_revenue(monetized_views, adjusted_rpm)
        weekly_revenue = monthly['estimated'] / 4.33  # Average weeks per month
        
        return {
            'estimated': round(weekly_revenue, 2),
            'currency': 'USD',
            'monetized_views': int(monthly['monetized_views'] / 4.33),
            'rpm_used': adjusted_rpm['final_rpm']
        }
    
    def _estimate_daily_revenue(self, monetized_views: Dict[str, Any], adjusted_rpm: Dict[str, Any]) -> Dict[str, Any]:
        """Estimate daily revenue."""
        monthly = self._estimate_monthly_revenue(monetized_views, adjusted_rpm)
        daily_revenue = monthly['estimated'] / 30
        
        return {
            'estimated': round(daily_revenue, 2),
            'currency': 'USD',
            'monetized_views': int(monthly['monetized_views'] / 30),
            'rpm_used': adjusted_rpm['final_rpm']
        }
    
    def _calculate_revenue_range(self, monetized_views: Dict[str, Any], adjusted_rpm: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate revenue range (low-mid-high)."""
        base_revenue = self._estimate_lifetime_revenue(monetized_views, adjusted_rpm)['estimated']
        
        # Low: 70% of base (conservative)
        # Mid: base (most likely)
        # High: 150% of base (optimistic)
        return {
            'low': round(base_revenue * 0.7, 2),
            'mid': round(base_revenue, 2),
            'high': round(base_revenue * 1.5, 2),
            'currency': 'USD'
        }
    
    def _calculate_confidence_score(self) -> Dict[str, Any]:
        """Calculate confidence score for revenue estimates (0-100)."""
        score = 50  # Base score
        
        # More videos = higher confidence
        video_count = len(self.videos)
        if video_count > 100:
            score += 20
        elif video_count > 50:
            score += 15
        elif video_count > 20:
            score += 10
        
        # Recent activity = higher confidence
        thirty_days_ago = datetime.now() - timedelta(days=30)
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        isinstance(v['published_at'], datetime) and
                        v['published_at'] >= thirty_days_ago]
        if len(recent_videos) > 10:
            score += 15
        elif len(recent_videos) > 5:
            score += 10
        
        # Consistent views = higher confidence
        views = [v.get('view_count', 0) or 0 for v in self.videos if v.get('view_count', 0)]
        if views:
            cv = statistics.stdev(views) / statistics.mean(views) if statistics.mean(views) > 0 else 1.0
            if cv < 0.5:
                score += 10
            elif cv < 1.0:
                score += 5
        
        return {
            'score': min(100, max(0, score)),
            'level': 'High' if score >= 80 else 'Medium' if score >= 60 else 'Low'
        }
    
    def _calculate_volatility_index(self) -> Dict[str, Any]:
        """Calculate revenue volatility index (0-100, higher = more volatile)."""
        if len(self.videos) < 2:
            return {'index': 0, 'level': 'Stable'}
        
        # Calculate monthly revenue over time
        monthly_revenues = defaultdict(float)
        for video in self.videos:
            if video.get('published_at') and isinstance(video['published_at'], datetime):
                month_key = video['published_at'].strftime('%Y-%m')
                views = video.get('view_count', 0) or 0
                # Simple revenue estimate per video
                rpm = self.BASE_RPM_LONG_FORM if not video.get('is_short', 0) else self.BASE_RPM_SHORTS
                revenue = (views / 1000) * rpm
                monthly_revenues[month_key] += revenue
        
        if len(monthly_revenues) < 2:
            return {'index': 0, 'level': 'Stable'}
        
        revenues = list(monthly_revenues.values())
        if statistics.mean(revenues) == 0:
            return {'index': 0, 'level': 'Stable'}
        
        cv = statistics.stdev(revenues) / statistics.mean(revenues) if statistics.mean(revenues) > 0 else 0
        volatility_index = min(100, int(cv * 50))  # Scale to 0-100
        
        level = 'Very Volatile' if volatility_index >= 70 else \
                'Volatile' if volatility_index >= 50 else \
                'Moderate' if volatility_index >= 30 else 'Stable'
        
        return {
            'index': volatility_index,
            'level': level
        }
    
    def _calculate_growth_rate(self) -> Dict[str, Any]:
        """Calculate revenue growth rate."""
        if len(self.videos) < 4:
            return {'rate': 0, 'trend': 'Stable', 'period': 'N/A'}
        
        # Compare last 3 months vs previous 3 months
        now = datetime.now()
        three_months_ago = now - timedelta(days=90)
        six_months_ago = now - timedelta(days=180)
        
        recent_views = sum(v.get('view_count', 0) or 0 
                          for v in self.videos 
                          if v.get('published_at') and 
                          isinstance(v['published_at'], datetime) and
                          v['published_at'] >= three_months_ago)
        
        previous_views = sum(v.get('view_count', 0) or 0 
                            for v in self.videos 
                            if v.get('published_at') and 
                            isinstance(v['published_at'], datetime) and
                            three_months_ago > v['published_at'] >= six_months_ago)
        
        if previous_views == 0:
            return {'rate': 0, 'trend': 'Stable', 'period': '3 months'}
        
        growth_rate = ((recent_views - previous_views) / previous_views) * 100
        
        trend = 'Growing' if growth_rate > 10 else 'Declining' if growth_rate < -10 else 'Stable'
        
        return {
            'rate': round(growth_rate, 2),
            'trend': trend,
            'period': '3 months'
        }
    
    def _calculate_trend_forecast(self) -> Dict[str, Any]:
        """AI-based revenue trend forecast."""
        growth_rate = self._calculate_growth_rate()
        volatility = self._calculate_volatility_index()
        
        # Simple forecast based on growth rate
        if growth_rate['rate'] > 20:
            forecast = 'Strong Growth Expected'
            confidence = 'High'
        elif growth_rate['rate'] > 5:
            forecast = 'Moderate Growth Expected'
            confidence = 'Medium'
        elif growth_rate['rate'] > -5:
            forecast = 'Stable Revenue Expected'
            confidence = 'Medium'
        else:
            forecast = 'Declining Revenue Expected'
            confidence = 'High'
        
        # Adjust confidence based on volatility
        if volatility['index'] > 60:
            confidence = 'Low'
        
        return {
            'forecast': forecast,
            'confidence': confidence,
            'next_month_change': round(growth_rate['rate'] / 3, 1)  # Approximate monthly change
        }
    
    def _calculate_stability_score(self) -> Dict[str, Any]:
        """Calculate revenue stability score (0-100, higher = more stable)."""
        volatility = self._calculate_volatility_index()
        stability_score = 100 - volatility['index']
        
        return {
            'score': max(0, min(100, stability_score)),
            'level': 'Very Stable' if stability_score >= 80 else \
                     'Stable' if stability_score >= 60 else \
                     'Moderate' if stability_score >= 40 else 'Unstable'
        }
    
    def _calculate_acceleration_indicator(self) -> Dict[str, Any]:
        """Calculate revenue acceleration indicator."""
        if len(self.videos) < 6:
            return {'indicator': 0, 'status': 'Insufficient Data'}
        
        # Compare growth rates: recent vs previous period
        now = datetime.now()
        one_month_ago = now - timedelta(days=30)
        two_months_ago = now - timedelta(days=60)
        three_months_ago = now - timedelta(days=90)
        
        recent_views = sum(v.get('view_count', 0) or 0 
                          for v in self.videos 
                          if v.get('published_at') and 
                          isinstance(v['published_at'], datetime) and
                          v['published_at'] >= one_month_ago)
        
        previous_views = sum(v.get('view_count', 0) or 0 
                            for v in self.videos 
                            if v.get('published_at') and 
                            isinstance(v['published_at'], datetime) and
                            one_month_ago > v['published_at'] >= two_months_ago)
        
        older_views = sum(v.get('view_count', 0) or 0 
                         for v in self.videos 
                         if v.get('published_at') and 
                         isinstance(v['published_at'], datetime) and
                         two_months_ago > v['published_at'] >= three_months_ago)
        
        if previous_views == 0 or older_views == 0:
            return {'indicator': 0, 'status': 'Insufficient Data'}
        
        recent_growth = ((recent_views - previous_views) / previous_views) * 100 if previous_views > 0 else 0
        previous_growth = ((previous_views - older_views) / older_views) * 100 if older_views > 0 else 0
        
        acceleration = recent_growth - previous_growth
        
        if acceleration > 10:
            status = 'Accelerating'
        elif acceleration > 0:
            status = 'Slight Acceleration'
        elif acceleration > -10:
            status = 'Stable'
        else:
            status = 'Decelerating'
        
        return {
            'indicator': round(acceleration, 2),
            'status': status
        }
    
    def _calculate_sensitivity_analysis(self, monetized_views: Dict[str, Any], adjusted_rpm: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate revenue sensitivity to various factors."""
        base_revenue = self._estimate_lifetime_revenue(monetized_views, adjusted_rpm)['estimated']
        
        # Sensitivity to RPM changes
        rpm_sensitivity_10 = base_revenue * 1.1 - base_revenue
        rpm_sensitivity_20 = base_revenue * 1.2 - base_revenue
        
        # Sensitivity to view changes
        views_sensitivity_10 = base_revenue * 1.1 - base_revenue
        views_sensitivity_20 = base_revenue * 1.2 - base_revenue
        
        return {
            'rpm_impact': {
                '+10%': round(rpm_sensitivity_10, 2),
                '+20%': round(rpm_sensitivity_20, 2),
                '-10%': round(-rpm_sensitivity_10, 2),
                '-20%': round(-rpm_sensitivity_20, 2)
            },
            'views_impact': {
                '+10%': round(views_sensitivity_10, 2),
                '+20%': round(views_sensitivity_20, 2),
                '-10%': round(-views_sensitivity_10, 2),
                '-20%': round(-views_sensitivity_20, 2)
            },
            'base_revenue': round(base_revenue, 2)
        }
    
    def _calculate_format_split(self) -> Dict[str, Any]:
        """Calculate revenue split between Shorts and Long-form."""
        long_form_views = sum(v.get('view_count', 0) or 0 for v in self.videos if not v.get('is_short', 0))
        shorts_views = sum(v.get('view_count', 0) or 0 for v in self.videos if v.get('is_short', 0))
        total_views = long_form_views + shorts_views
        
        if total_views == 0:
            return {
                'long_form': {'views': 0, 'revenue_share': 0, 'percentage': 0},
                'shorts': {'views': 0, 'revenue_share': 0, 'percentage': 0}
            }
        
        # Estimate revenue for each format
        long_form_revenue = (long_form_views / 1000) * self.BASE_RPM_LONG_FORM
        shorts_revenue = (shorts_views / 1000) * self.BASE_RPM_SHORTS
        total_revenue = long_form_revenue + shorts_revenue
        
        long_form_pct = (long_form_revenue / total_revenue * 100) if total_revenue > 0 else 0
        shorts_pct = (shorts_revenue / total_revenue * 100) if total_revenue > 0 else 0
        
        return {
            'long_form': {
                'views': long_form_views,
                'revenue_share': round(long_form_revenue, 2),
                'percentage': round(long_form_pct, 2)
            },
            'shorts': {
                'views': shorts_views,
                'revenue_share': round(shorts_revenue, 2),
                'percentage': round(shorts_pct, 2)
            }
        }
    
    def _calculate_country_rpm(self) -> Dict[str, Any]:
        """Calculate country-based RPM."""
        country_multiplier = self.COUNTRY_RPM_MULTIPLIERS.get(self.channel_country, 1.0)
        base_rpm = self.BASE_RPM_LONG_FORM
        country_rpm = base_rpm * country_multiplier
        
        return {
            'country': self.channel_country,
            'multiplier': round(country_multiplier, 2),
            'rpm': round(country_rpm, 2),
            'base_rpm': round(base_rpm, 2)
        }
    
    def _calculate_niche_rpm(self) -> Dict[str, Any]:
        """Calculate niche-based RPM."""
        niche_multiplier = self.NICHE_RPM_MULTIPLIERS.get(self.channel_niche.lower(), 
                                                          self.NICHE_RPM_MULTIPLIERS['default'])
        base_rpm = self.BASE_RPM_LONG_FORM
        niche_rpm = base_rpm * niche_multiplier
        
        return {
            'niche': self.channel_niche,
            'multiplier': round(niche_multiplier, 2),
            'rpm': round(niche_rpm, 2),
            'base_rpm': round(base_rpm, 2)
        }
    
    def _calculate_video_revenue_breakdown(self) -> List[Dict[str, Any]]:
        """Calculate revenue breakdown per video."""
        breakdown = []
        adjusted_rpm = self._calculate_adjusted_rpm()
        rpm = adjusted_rpm['final_rpm']
        
        for video in self.videos[:50]:  # Top 50 videos
            views = video.get('view_count', 0) or 0
            monetization_rate = 0.70  # Average
            monetized_views = int(views * monetization_rate)
            revenue = (monetized_views / 1000) * rpm
            
            breakdown.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:50] + '...' if len(video.get('title', '')) > 50 else video.get('title', ''),
                'views': views,
                'monetized_views': monetized_views,
                'estimated_revenue': round(revenue, 2),
                'is_short': bool(video.get('is_short', 0))
            })
        
        return sorted(breakdown, key=lambda x: x['estimated_revenue'], reverse=True)
    
    def _empty_response(self) -> Dict[str, Any]:
        """Return empty response structure."""
        return {
            'monetized_views': {'total_views': 0, 'monetized_views': 0, 'monetization_rate': 0},
            'adjusted_rpm': {'final_rpm': 0},
            'revenue_estimates': {
                'lifetime': {'estimated': 0},
                'monthly': {'estimated': 0},
                'weekly': {'estimated': 0},
                'daily': {'estimated': 0},
                'range': {'low': 0, 'mid': 0, 'high': 0}
            },
            'rpm_analysis': {},
            'revenue_metrics': {},
            'sensitivity_analysis': {},
            'video_revenue_breakdown': []
        }


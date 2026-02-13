"""Monetization Modeling Engine for growth and revenue projection analysis."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class MonetizationModeling:
    """Comprehensive monetization modeling engine."""
    
    BASE_RPM = 2.5
    BASE_RPM_SHORTS = 0.05
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Dict[str, Any]):
        """
        Initialize Monetization Modeling Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, comment_count, 
                   published_at, duration_seconds, is_short, etc.
            channel_info: Channel information including subscriber_count, view_count, etc.
        """
        self.videos = videos
        self.channel_info = channel_info
        self.subscriber_count = channel_info.get('subscriber_count', 0) or 0
        self.total_channel_views = channel_info.get('view_count', 0) or 0
        
    def calculate_monetization_modeling(self) -> Dict[str, Any]:
        """Calculate comprehensive monetization modeling."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            subscriber_lifetime_value = self._calculate_subscriber_lifetime_value()
            revenue_per_1000_subscribers = self._calculate_revenue_per_1000_subscribers()
            monetization_efficiency = self._calculate_monetization_efficiency_index()
            revenue_per_upload = self._calculate_revenue_per_upload()
            revenue_compounding = self._calculate_revenue_compounding()
            scaling_potential = self._calculate_scaling_potential()
            upload_impact_curve = self._calculate_upload_impact_curve()
            performance_acceleration = self._calculate_performance_acceleration()
            growth_revenue_correlation = self._calculate_growth_revenue_correlation()
            long_term_projection = self._calculate_long_term_projection()
            
            return {
                'subscriber_lifetime_value': subscriber_lifetime_value,
                'revenue_per_1000_subscribers': revenue_per_1000_subscribers,
                'monetization_efficiency_index': monetization_efficiency,
                'revenue_per_upload_metric': revenue_per_upload,
                'revenue_compounding_rate': revenue_compounding,
                'scaling_potential_score': scaling_potential,
                'upload_impact_curve': upload_impact_curve,
                'performance_acceleration_indicator': performance_acceleration,
                'growth_revenue_correlation': growth_revenue_correlation,
                'long_term_projection': long_term_projection,
                'summary': {
                    'total_videos': len(self.videos),
                    'subscriber_count': self.subscriber_count,
                    'total_estimated_revenue': self._calculate_total_revenue()
                }
            }
            
        except Exception as e:
            logger.error("Error calculating monetization modeling", error=str(e))
            return self._empty_response()
    
    def _calculate_subscriber_lifetime_value(self) -> Dict[str, Any]:
        """Estimate subscriber lifetime value."""
        if self.subscriber_count == 0:
            return {'estimated_ltv': 0, 'currency': 'USD', 'method': 'N/A'}
        
        # Calculate average revenue per subscriber using proper monetization
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            
            # Monetization rate: typically 60-80% of views are monetized
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            
            # Use appropriate RPM
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            revenue = (monetized_views / 1000) * rpm
            total_revenue += revenue
        
        revenue_per_subscriber = total_revenue / self.subscriber_count if self.subscriber_count > 0 else 0
        
        # Estimate subscriber retention period (based on channel activity)
        # Active channels with regular uploads have longer retention
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        self._days_ago(v['published_at']) <= 90]
        
        if len(recent_videos) >= 10:
            retention_months = 24  # 2 years for active channels
        elif len(recent_videos) >= 5:
            retention_months = 12  # 1 year for moderately active
        elif len(recent_videos) >= 2:
            retention_months = 6   # 6 months for less active
        else:
            retention_months = 3   # 3 months for inactive
        
        # Calculate monthly revenue per subscriber
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            monthly_revenue_per_sub = (total_revenue / channel_age_days) * 30 / self.subscriber_count
        else:
            monthly_revenue_per_sub = revenue_per_subscriber / 12  # Assume 1 year
        
        # Lifetime value = monthly revenue * retention months
        estimated_ltv = monthly_revenue_per_sub * retention_months
        
        return {
            'estimated_ltv': round(estimated_ltv, 2),
            'currency': 'USD',
            'monthly_revenue_per_subscriber': round(monthly_revenue_per_sub, 2),
            'estimated_retention_months': retention_months,
            'revenue_per_subscriber': round(revenue_per_subscriber, 2),
            'method': 'Activity-based estimation'
        }
    
    def _calculate_revenue_per_1000_subscribers(self) -> Dict[str, Any]:
        """Calculate revenue per 1,000 subscribers."""
        if self.subscriber_count == 0:
            return {'revenue_per_1k': 0, 'currency': 'USD'}
        
        # Calculate total revenue with proper monetization
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            revenue = (monetized_views / 1000) * rpm
            total_revenue += revenue
        
        # Revenue per 1,000 subscribers
        revenue_per_1k = (total_revenue / self.subscriber_count) * 1000
        
        # Benchmark comparison
        # Industry average: $50-200 per 1,000 subscribers per month
        benchmark_low = 50
        benchmark_high = 200
        
        # Calculate monthly rate
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            monthly_revenue_per_1k = (revenue_per_1k / channel_age_days) * 30
        else:
            monthly_revenue_per_1k = revenue_per_1k / 12
        
        performance_level = 'Excellent' if monthly_revenue_per_1k >= benchmark_high else \
                           'Good' if monthly_revenue_per_1k >= benchmark_low else \
                           'Below Average'
        
        return {
            'revenue_per_1k': round(revenue_per_1k, 2),
            'monthly_revenue_per_1k': round(monthly_revenue_per_1k, 2),
            'currency': 'USD',
            'performance_level': performance_level,
            'benchmark_low': benchmark_low,
            'benchmark_high': benchmark_high
        }
    
    def _calculate_monetization_efficiency_index(self) -> Dict[str, Any]:
        """Calculate monetization efficiency index (0-100)."""
        if not self.videos or self.subscriber_count == 0:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        # Factors:
        # 1. Views per subscriber (40%)
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        views_per_sub = total_views / self.subscriber_count if self.subscriber_count > 0 else 0
        views_score = min(views_per_sub / 20 * 40, 40)  # 20 views/sub = max score
        
        # 2. Upload frequency (30%)
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            videos_per_month = (len(self.videos) / channel_age_days) * 30
            upload_score = min(videos_per_month / 4 * 30, 30)  # 4 videos/month = max score
        else:
            upload_score = 0
        
        # 3. Engagement quality (30%)
        total_engagement = sum(
            ((v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)) 
            for v in self.videos
        )
        avg_engagement_rate = (total_engagement / total_views * 100) if total_views > 0 else 0
        engagement_score = min(avg_engagement_rate / 5 * 30, 30)  # 5% engagement = max score
        
        efficiency_index = views_score + upload_score + engagement_score
        
        return {
            'index': round(efficiency_index, 2),
            'level': 'Highly Efficient' if efficiency_index >= 80 else \
                    'Efficient' if efficiency_index >= 60 else \
                    'Moderate' if efficiency_index >= 40 else \
                    'Inefficient' if efficiency_index >= 20 else 'Very Inefficient',
            'components': {
                'views_score': round(views_score, 2),
                'upload_score': round(upload_score, 2),
                'engagement_score': round(engagement_score, 2)
            }
        }
    
    def _calculate_revenue_per_upload(self) -> Dict[str, Any]:
        """Calculate revenue per upload metric."""
        if not self.videos:
            return {'revenue_per_upload': 0, 'currency': 'USD'}
        
        # Calculate total revenue with proper monetization
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            revenue = (monetized_views / 1000) * rpm
            total_revenue += revenue
        
        revenue_per_upload = total_revenue / len(self.videos)
        
        # Calculate by time period
        recent_uploads = [v for v in self.videos 
                         if v.get('published_at') and 
                         self._days_ago(v['published_at']) <= 30]
        
        if recent_uploads:
            recent_revenue = 0
            for v in recent_uploads:
                views = v.get('view_count', 0) or 0
                is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
                
                monetization_rate = 0.70
                monetized_views = views * monetization_rate
                rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
                revenue = (monetized_views / 1000) * rpm
                recent_revenue += revenue
            
            recent_revenue_per_upload = recent_revenue / len(recent_uploads)
        else:
            recent_revenue_per_upload = revenue_per_upload
        
        # Trend
        trend = 'Improving' if recent_revenue_per_upload > revenue_per_upload * 1.1 else \
                'Declining' if recent_revenue_per_upload < revenue_per_upload * 0.9 else \
                'Stable'
        
        return {
            'revenue_per_upload': round(revenue_per_upload, 2),
            'recent_revenue_per_upload': round(recent_revenue_per_upload, 2),
            'currency': 'USD',
            'trend': trend,
            'total_uploads': len(self.videos),
            'total_revenue': round(total_revenue, 2)
        }
    
    def _calculate_revenue_compounding(self) -> Dict[str, Any]:
        """Calculate revenue compounding rate."""
        if len(self.videos) < 6:
            return {'rate': 0, 'period': 'Insufficient Data'}
        
        # Compare revenue growth over time periods
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min)
        
        if len(sorted_videos) < 6:
            return {'rate': 0, 'period': 'Insufficient Data'}
        
        # Divide into 3 periods
        period_size = len(sorted_videos) // 3
        period1 = sorted_videos[:period_size]
        period2 = sorted_videos[period_size:period_size*2]
        period3 = sorted_videos[period_size*2:]
        
        # Calculate revenue for each period with proper monetization
        def calculate_period_revenue(period_videos):
            revenue = 0
            for v in period_videos:
                views = v.get('view_count', 0) or 0
                is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
                
                monetization_rate = 0.70
                monetized_views = views * monetization_rate
                rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
                revenue += (monetized_views / 1000) * rpm
            return revenue
        
        revenue1 = calculate_period_revenue(period1)
        revenue2 = calculate_period_revenue(period2)
        revenue3 = calculate_period_revenue(period3)
        
        # Calculate growth rates
        if revenue1 > 0:
            growth_rate_1_to_2 = ((revenue2 - revenue1) / revenue1) * 100
        else:
            growth_rate_1_to_2 = 0
        
        if revenue2 > 0:
            growth_rate_2_to_3 = ((revenue3 - revenue2) / revenue2) * 100
        else:
            growth_rate_2_to_3 = 0
        
        # Average compounding rate
        avg_compounding_rate = (growth_rate_1_to_2 + growth_rate_2_to_3) / 2
        
        # Calculate compound effect
        current_revenue = revenue3
        if avg_compounding_rate > 0:
            # Project future revenue with compounding
            projected_6m = current_revenue * (1 + avg_compounding_rate / 100) ** 6
            projected_12m = current_revenue * (1 + avg_compounding_rate / 100) ** 12
        else:
            projected_6m = current_revenue
            projected_12m = current_revenue
        
        return {
            'rate': round(avg_compounding_rate, 2),
            'period': 'Per period',
            'growth_rate_1_to_2': round(growth_rate_1_to_2, 2),
            'growth_rate_2_to_3': round(growth_rate_2_to_3, 2),
            'current_revenue': round(revenue3, 2),
            'projected_6m': round(projected_6m, 2),
            'projected_12m': round(projected_12m, 2),
            'trend': 'Compounding' if avg_compounding_rate > 5 else 'Stable' if avg_compounding_rate > -5 else 'Declining'
        }
    
    def _calculate_scaling_potential(self) -> Dict[str, Any]:
        """Calculate channel scaling potential score (0-100)."""
        score = 0
        
        # Upload consistency (25 points)
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            videos_per_month = (len(self.videos) / channel_age_days) * 30
            if videos_per_month >= 4:
                score += 25
            elif videos_per_month >= 2:
                score += 15
            elif videos_per_month >= 1:
                score += 10
        
        # Revenue growth (25 points)
        revenue_compounding = self._calculate_revenue_compounding()
        compounding_rate = revenue_compounding.get('rate', 0)
        if compounding_rate > 20:
            score += 25
        elif compounding_rate > 10:
            score += 20
        elif compounding_rate > 5:
            score += 15
        elif compounding_rate > 0:
            score += 10
        
        # Engagement quality (25 points)
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_engagement = sum(
            (v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0) 
            for v in self.videos
        )
        engagement_rate = (total_engagement / total_views * 100) if total_views > 0 else 0
        if engagement_rate >= 5:
            score += 25
        elif engagement_rate >= 3:
            score += 20
        elif engagement_rate >= 2:
            score += 15
        elif engagement_rate >= 1:
            score += 10
        
        # Subscriber growth potential (25 points)
        if self.subscriber_count > 0:
            views_per_sub = total_views / self.subscriber_count
            if views_per_sub >= 30:
                score += 25
            elif views_per_sub >= 20:
                score += 20
            elif views_per_sub >= 10:
                score += 15
            elif views_per_sub >= 5:
                score += 10
        
        return {
            'score': min(100, score),
            'level': 'High Potential' if score >= 75 else \
                    'Moderate Potential' if score >= 50 else \
                    'Low Potential' if score >= 25 else 'Very Low Potential',
            'factors': {
                'upload_consistency': 'High' if score >= 75 else 'Moderate' if score >= 50 else 'Low',
                'revenue_growth': revenue_compounding.get('trend', 'Unknown'),
                'engagement_quality': 'High' if engagement_rate >= 3 else 'Moderate' if engagement_rate >= 1 else 'Low'
            }
        }
    
    def _calculate_upload_impact_curve(self) -> Dict[str, Any]:
        """Analyze upload impact on revenue curve."""
        if len(self.videos) < 4:
            return {'curve_data': [], 'insights': []}
        
        # Group videos by upload frequency periods
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min)
        
        # Analyze revenue impact by upload frequency
        # Compare periods with different upload frequencies
        period_size = max(1, len(sorted_videos) // 4)
        periods = []
        
        def calculate_period_revenue(period_videos):
            revenue = 0
            for v in period_videos:
                views = v.get('view_count', 0) or 0
                is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
                
                monetization_rate = 0.70
                monetized_views = views * monetization_rate
                rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
                revenue += (monetized_views / 1000) * rpm
            return revenue
        
        for i in range(0, len(sorted_videos), period_size):
            period_videos = sorted_videos[i:i+period_size]
            if period_videos:
                period_revenue = calculate_period_revenue(period_videos)
                periods.append({
                    'period': len(periods) + 1,
                    'video_count': len(period_videos),
                    'total_revenue': round(period_revenue, 2),
                    'revenue_per_upload': round(period_revenue / len(period_videos), 2) if period_videos else 0
                })
        
        # Calculate correlation
        if len(periods) >= 2:
            upload_counts = [p['video_count'] for p in periods]
            revenues = [p['total_revenue'] for p in periods]
            
            if len(upload_counts) > 1 and statistics.stdev(upload_counts) > 0:
                # Simple correlation calculation
                mean_uploads = statistics.mean(upload_counts)
                mean_revenue = statistics.mean(revenues)
                
                numerator = sum((upload_counts[i] - mean_uploads) * (revenues[i] - mean_revenue) 
                              for i in range(len(upload_counts)))
                denominator = math.sqrt(
                    sum((u - mean_uploads) ** 2 for u in upload_counts) *
                    sum((r - mean_revenue) ** 2 for r in revenues)
                )
                
                correlation = numerator / denominator if denominator > 0 else 0
            else:
                correlation = 0
        else:
            correlation = 0
        
        insights = []
        if correlation > 0.5:
            insights.append("Strong positive correlation: More uploads lead to higher revenue")
        elif correlation > 0:
            insights.append("Moderate correlation: Uploads have some impact on revenue")
        elif correlation > -0.5:
            insights.append("Weak correlation: Upload frequency has limited impact")
        else:
            insights.append("Negative correlation: More uploads may not always mean more revenue")
        
        return {
            'curve_data': periods,
            'correlation_coefficient': round(correlation, 3),
            'insights': insights,
            'average_revenue_per_upload': round(statistics.mean([p['revenue_per_upload'] for p in periods]), 2) if periods else 0
        }
    
    def _calculate_performance_acceleration(self) -> Dict[str, Any]:
        """Calculate performance acceleration indicator."""
        if len(self.videos) < 6:
            return {'indicator': 0, 'status': 'Insufficient Data'}
        
        # Compare recent vs older performance
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min,
                              reverse=True)
        
        if len(sorted_videos) < 6:
            return {'indicator': 0, 'status': 'Insufficient Data'}
        
        # Recent (first 30% of videos)
        recent_size = max(1, len(sorted_videos) // 3)
        recent_videos = sorted_videos[:recent_size]
        older_videos = sorted_videos[recent_size:recent_size*2]
        
        recent_avg_views = statistics.mean([v.get('view_count', 0) or 0 for v in recent_videos])
        older_avg_views = statistics.mean([v.get('view_count', 0) or 0 for v in older_videos])
        
        if older_avg_views > 0:
            acceleration_rate = ((recent_avg_views - older_avg_views) / older_avg_views) * 100
        else:
            acceleration_rate = 100 if recent_avg_views > 0 else 0
        
        # Calculate acceleration indicator (normalized to -100 to 100)
        indicator = min(100, max(-100, acceleration_rate))
        
        status = 'Accelerating' if indicator > 20 else \
                'Slight Acceleration' if indicator > 5 else \
                'Stable' if indicator > -5 else \
                'Decelerating' if indicator > -20 else 'Rapidly Decelerating'
        
        return {
            'indicator': round(indicator, 2),
            'status': status,
            'recent_avg_views': round(recent_avg_views, 0),
            'older_avg_views': round(older_avg_views, 0),
            'acceleration_rate': round(acceleration_rate, 2)
        }
    
    def _calculate_growth_revenue_correlation(self) -> Dict[str, Any]:
        """Calculate growth vs revenue correlation score."""
        if len(self.videos) < 4:
            return {'score': 0, 'correlation': 'Insufficient Data'}
        
        # Analyze subscriber growth vs revenue growth
        # Use views as proxy for growth
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min)
        
        if len(sorted_videos) < 4:
            return {'score': 0, 'correlation': 'Insufficient Data'}
        
        # Divide into periods
        period_size = len(sorted_videos) // 3
        period1 = sorted_videos[:period_size]
        period2 = sorted_videos[period_size:period_size*2]
        period3 = sorted_videos[period_size*2:]
        
        # Calculate views (growth proxy) and revenue for each period
        views1 = sum(v.get('view_count', 0) or 0 for v in period1)
        views2 = sum(v.get('view_count', 0) or 0 for v in period2)
        views3 = sum(v.get('view_count', 0) or 0 for v in period3)
        
        def calculate_period_revenue(period_videos):
            revenue = 0
            for v in period_videos:
                views = v.get('view_count', 0) or 0
                is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
                
                monetization_rate = 0.70
                monetized_views = views * monetization_rate
                rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
                revenue += (monetized_views / 1000) * rpm
            return revenue
        
        revenue1 = calculate_period_revenue(period1)
        revenue2 = calculate_period_revenue(period2)
        revenue3 = calculate_period_revenue(period3)
        
        # Calculate growth rates
        if views1 > 0:
            views_growth_1_to_2 = ((views2 - views1) / views1) * 100
            views_growth_2_to_3 = ((views3 - views2) / views2) * 100 if views2 > 0 else 0
        else:
            views_growth_1_to_2 = 0
            views_growth_2_to_3 = 0
        
        if revenue1 > 0:
            revenue_growth_1_to_2 = ((revenue2 - revenue1) / revenue1) * 100
            revenue_growth_2_to_3 = ((revenue3 - revenue2) / revenue2) * 100 if revenue2 > 0 else 0
        else:
            revenue_growth_1_to_2 = 0
            revenue_growth_2_to_3 = 0
        
        # Calculate correlation
        growth_rates = [views_growth_1_to_2, views_growth_2_to_3]
        revenue_rates = [revenue_growth_1_to_2, revenue_growth_2_to_3]
        
        if len(growth_rates) > 1 and statistics.stdev(growth_rates) > 0:
            mean_growth = statistics.mean(growth_rates)
            mean_revenue = statistics.mean(revenue_rates)
            
            numerator = sum((growth_rates[i] - mean_growth) * (revenue_rates[i] - mean_revenue) 
                          for i in range(len(growth_rates)))
            denominator = math.sqrt(
                sum((g - mean_growth) ** 2 for g in growth_rates) *
                sum((r - mean_revenue) ** 2 for r in revenue_rates)
            )
            
            correlation = numerator / denominator if denominator > 0 else 0
        else:
            correlation = 0
        
        # Convert to score (0-100)
        correlation_score = (correlation + 1) * 50  # -1 to 1 -> 0 to 100
        
        correlation_level = 'Strong Positive' if correlation > 0.7 else \
                           'Moderate Positive' if correlation > 0.3 else \
                           'Weak Positive' if correlation > 0 else \
                           'Weak Negative' if correlation > -0.3 else \
                           'Moderate Negative' if correlation > -0.7 else 'Strong Negative'
        
        return {
            'score': round(correlation_score, 2),
            'correlation': correlation_level,
            'correlation_coefficient': round(correlation, 3),
            'views_growth_avg': round(statistics.mean(growth_rates), 2),
            'revenue_growth_avg': round(statistics.mean(revenue_rates), 2)
        }
    
    def _calculate_long_term_projection(self) -> Dict[str, Any]:
        """Calculate long-term revenue projection (3-12 months)."""
        if not self.videos:
            return {'projections': {}, 'method': 'N/A'}
        
        # Calculate current monthly revenue
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        self._days_ago(v['published_at']) <= 30]
        
        def calculate_video_revenue(video):
            views = video.get('view_count', 0) or 0
            is_short = bool(video.get('is_short', False) or (video.get('is_short', 0) == 1))
            
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            return (monetized_views / 1000) * rpm
        
        if recent_videos:
            monthly_revenue = sum(calculate_video_revenue(v) for v in recent_videos)
        else:
            # Estimate from total revenue
            total_revenue = sum(calculate_video_revenue(v) for v in self.videos)
            channel_age_days = self._calculate_channel_age()
            if channel_age_days > 0:
                monthly_revenue = (total_revenue / channel_age_days) * 30
            else:
                monthly_revenue = total_revenue / 12
        
        # Calculate growth rate
        revenue_compounding = self._calculate_revenue_compounding()
        growth_rate = revenue_compounding.get('rate', 0) / 100  # Convert to decimal
        
        # Projections with different scenarios
        projections = {}
        
        # Conservative (50% of growth rate)
        conservative_rate = growth_rate * 0.5
        projections['3_months_conservative'] = round(monthly_revenue * (1 + conservative_rate) ** 3, 2)
        projections['6_months_conservative'] = round(monthly_revenue * (1 + conservative_rate) ** 6, 2)
        projections['12_months_conservative'] = round(monthly_revenue * (1 + conservative_rate) ** 12, 2)
        
        # Moderate (current growth rate)
        projections['3_months_moderate'] = round(monthly_revenue * (1 + growth_rate) ** 3, 2)
        projections['6_months_moderate'] = round(monthly_revenue * (1 + growth_rate) ** 6, 2)
        projections['12_months_moderate'] = round(monthly_revenue * (1 + growth_rate) ** 12, 2)
        
        # Optimistic (150% of growth rate)
        optimistic_rate = growth_rate * 1.5
        projections['3_months_optimistic'] = round(monthly_revenue * (1 + optimistic_rate) ** 3, 2)
        projections['6_months_optimistic'] = round(monthly_revenue * (1 + optimistic_rate) ** 6, 2)
        projections['12_months_optimistic'] = round(monthly_revenue * (1 + optimistic_rate) ** 12, 2)
        
        # Calculate total projected revenue
        total_3m_conservative = sum([projections['3_months_conservative']] * 3)
        total_6m_conservative = sum([projections['6_months_conservative']] * 6)
        total_12m_conservative = sum([projections['12_months_conservative']] * 12)
        
        return {
            'current_monthly_revenue': round(monthly_revenue, 2),
            'growth_rate_percentage': round(growth_rate * 100, 2),
            'projections': projections,
            'total_projected': {
                '3_months': round(total_3m_conservative, 2),
                '6_months': round(total_6m_conservative, 2),
                '12_months': round(total_12m_conservative, 2)
            },
            'method': 'Compound growth projection',
            'currency': 'USD'
        }
    
    def _calculate_channel_age(self) -> int:
        """Calculate channel age in days."""
        if not self.videos:
            return 0
        
        oldest_video = min((v for v in self.videos if v.get('published_at')), 
                          key=lambda x: self._parse_date(x.get('published_at')) or datetime.max,
                          default=None)
        
        if not oldest_video:
            return 0
        
        oldest_date = self._parse_date(oldest_video.get('published_at'))
        if oldest_date is None:
            return 0
        
        return (datetime.now() - oldest_date).days
    
    def _days_ago(self, date_value) -> int:
        """Calculate days ago from a date."""
        if not date_value:
            return 9999
        
        date = self._parse_date(date_value)
        if date is None:
            return 9999
        
        return (datetime.now() - date).days
    
    def _parse_date(self, date_value) -> Optional[datetime]:
        """Parse a date value to datetime."""
        if not date_value:
            return None
        
        if isinstance(date_value, datetime):
            result = date_value
        elif isinstance(date_value, str):
            try:
                result = datetime.fromisoformat(date_value.replace('Z', '+00:00'))
            except:
                return None
        else:
            return None
        
        # Remove timezone for consistency
        if result.tzinfo:
            result = result.replace(tzinfo=None)
        
        return result
    
    def _empty_response(self) -> Dict[str, Any]:
        """Return empty response structure."""
        return {
            'subscriber_lifetime_value': {'estimated_ltv': 0},
            'revenue_per_1000_subscribers': {'revenue_per_1k': 0},
            'monetization_efficiency_index': {'index': 0},
            'revenue_per_upload_metric': {'revenue_per_upload': 0},
            'revenue_compounding_rate': {'rate': 0},
            'scaling_potential_score': {'score': 0},
            'upload_impact_curve': {'curve_data': []},
            'performance_acceleration_indicator': {'indicator': 0},
            'growth_revenue_correlation': {'score': 0},
            'long_term_projection': {'projections': {}},
            'summary': {}
        }
    
    def _calculate_total_revenue(self) -> float:
        """Calculate total estimated revenue for all videos."""
        total = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            revenue = (monetized_views / 1000) * rpm
            total += revenue
        return round(total, 2)


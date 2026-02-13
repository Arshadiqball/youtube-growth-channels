"""Risk & Stability Analysis Engine for channel risk assessment and stability metrics."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class RiskStabilityAnalysis:
    """Comprehensive risk and stability analysis engine."""
    
    BASE_RPM = 2.5
    BASE_RPM_SHORTS = 0.05
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Dict[str, Any]):
        """
        Initialize Risk & Stability Analysis Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, comment_count, 
                   published_at, duration_seconds, is_short, etc.
            channel_info: Channel information including subscriber_count, view_count, etc.
        """
        self.videos = videos
        self.channel_info = channel_info
        self.subscriber_count = channel_info.get('subscriber_count', 0) or 0
        
    def calculate_risk_stability_analysis(self) -> Dict[str, Any]:
        """Calculate comprehensive risk and stability analysis."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            revenue_dependency_risk = self._calculate_revenue_dependency_risk()
            viral_dependency_index = self._calculate_viral_dependency_index()
            shorts_dependency_risk = self._calculate_shorts_dependency_risk()
            upload_inconsistency_risk = self._calculate_upload_inconsistency_risk()
            revenue_drop_warning = self._calculate_revenue_drop_warning()
            channel_stability_score = self._calculate_channel_stability_score()
            content_concentration_risk = self._calculate_content_concentration_risk()
            engagement_decline_alert = self._calculate_engagement_decline_alert()
            monetization_fragility = self._calculate_monetization_fragility()
            revenue_diversification = self._calculate_revenue_diversification()
            
            return {
                'revenue_dependency_risk': revenue_dependency_risk,
                'viral_dependency_index': viral_dependency_index,
                'shorts_dependency_risk': shorts_dependency_risk,
                'upload_inconsistency_risk': upload_inconsistency_risk,
                'revenue_drop_warning': revenue_drop_warning,
                'channel_stability_score': channel_stability_score,
                'content_concentration_risk': content_concentration_risk,
                'engagement_decline_alert': engagement_decline_alert,
                'monetization_fragility_index': monetization_fragility,
                'revenue_diversification_score': revenue_diversification,
                'summary': {
                    'total_videos': len(self.videos),
                    'subscriber_count': self.subscriber_count,
                    'overall_risk_score': round(
                        (revenue_dependency_risk.get('score', 0) +
                         viral_dependency_index.get('index', 0) +
                         shorts_dependency_risk.get('score', 0) +
                         upload_inconsistency_risk.get('score', 0) +
                         content_concentration_risk.get('score', 0) +
                         monetization_fragility.get('index', 0)) / 6, 1
                    )
                }
            }
            
        except Exception as e:
            logger.error("Error calculating risk and stability analysis", error=str(e))
            return self._empty_response()
    
    def _calculate_revenue_dependency_risk(self) -> Dict[str, Any]:
        """Calculate revenue dependency risk score."""
        if not self.videos:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Calculate revenue per video
        video_revenues = []
        total_revenue = 0
        
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            revenue = (monetized_views / 1000) * rpm
            
            video_revenues.append(revenue)
            total_revenue += revenue
        
        if total_revenue == 0:
            return {'score': 0, 'level': 'No Revenue'}
        
        # Calculate concentration: top 10% of videos
        sorted_revenues = sorted(video_revenues, reverse=True)
        top_10_percent_count = max(1, len(sorted_revenues) // 10)
        top_10_percent_revenue = sum(sorted_revenues[:top_10_percent_count])
        concentration_ratio = top_10_percent_revenue / total_revenue if total_revenue > 0 else 0
        
        # Risk score: higher concentration = higher risk
        risk_score = min(100, concentration_ratio * 100)
        
        return {
            'score': round(risk_score, 1),
            'level': 'High Risk' if risk_score >= 70 else \
                    'Moderate Risk' if risk_score >= 40 else \
                    'Low Risk' if risk_score >= 20 else 'Very Low Risk',
            'top_10_percent_share': round(concentration_ratio * 100, 1),
            'total_revenue': round(total_revenue, 2),
            'top_videos_count': top_10_percent_count,
            'recommendations': [
                'Diversify content to reduce dependency on top performers',
                'Focus on consistent performance across all videos',
                'Avoid over-reliance on viral content'
            ] if risk_score >= 50 else [
                'Maintain current content diversity',
                'Continue building consistent revenue streams'
            ]
        }
    
    def _calculate_viral_dependency_index(self) -> Dict[str, Any]:
        """Calculate viral dependency index."""
        if len(self.videos) < 5:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        # Identify viral videos (top 5% by views)
        sorted_videos = sorted(self.videos, key=lambda x: x.get('view_count', 0) or 0, reverse=True)
        viral_threshold_index = max(1, len(sorted_videos) // 20)  # Top 5%
        
        if viral_threshold_index == 0:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        viral_threshold_views = sorted_videos[viral_threshold_index].get('view_count', 0) or 0
        
        # Calculate total views and viral views
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        viral_videos = [v for v in self.videos if (v.get('view_count', 0) or 0) >= viral_threshold_views]
        viral_views = sum(v.get('view_count', 0) or 0 for v in viral_videos)
        
        if total_views == 0:
            return {'index': 0, 'level': 'No Views'}
        
        # Calculate dependency index
        viral_dependency = (viral_views / total_views) * 100
        
        # Calculate revenue dependency
        viral_revenue = 0
        for v in viral_videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            viral_revenue += (monetized_views / 1000) * rpm
        
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            total_revenue += (monetized_views / 1000) * rpm
        
        revenue_dependency = (viral_revenue / total_revenue * 100) if total_revenue > 0 else 0
        
        # Combined index
        dependency_index = (viral_dependency * 0.6 + revenue_dependency * 0.4)
        
        return {
            'index': round(dependency_index, 1),
            'level': 'High Dependency' if dependency_index >= 50 else \
                    'Moderate Dependency' if dependency_index >= 30 else \
                    'Low Dependency' if dependency_index >= 15 else 'Very Low Dependency',
            'viral_views_percentage': round(viral_dependency, 1),
            'viral_revenue_percentage': round(revenue_dependency, 1),
            'viral_videos_count': len(viral_videos),
            'total_videos': len(self.videos)
        }
    
    def _calculate_shorts_dependency_risk(self) -> Dict[str, Any]:
        """Calculate shorts dependency risk score."""
        if not self.videos:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Separate shorts and long-form
        shorts = [v for v in self.videos if bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))]
        long_form = [v for v in self.videos if not bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))]
        
        # Calculate revenue for each
        shorts_revenue = 0
        for v in shorts:
            views = v.get('view_count', 0) or 0
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            shorts_revenue += (monetized_views / 1000) * self.BASE_RPM_SHORTS
        
        long_form_revenue = 0
        for v in long_form:
            views = v.get('view_count', 0) or 0
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            long_form_revenue += (monetized_views / 1000) * self.BASE_RPM
        
        total_revenue = shorts_revenue + long_form_revenue
        
        if total_revenue == 0:
            return {'score': 0, 'level': 'No Revenue'}
        
        shorts_revenue_share = (shorts_revenue / total_revenue * 100) if total_revenue > 0 else 0
        
        # Risk score: higher shorts dependency = higher risk (due to lower RPM)
        # But moderate shorts (20-40%) is actually healthy
        if shorts_revenue_share >= 70:
            risk_score = 80  # Very high risk
        elif shorts_revenue_share >= 50:
            risk_score = 60  # High risk
        elif shorts_revenue_share >= 30:
            risk_score = 30  # Moderate risk
        elif shorts_revenue_share >= 10:
            risk_score = 15  # Low risk
        else:
            risk_score = 5   # Very low risk
        
        return {
            'score': round(risk_score, 1),
            'level': 'High Risk' if risk_score >= 60 else \
                    'Moderate Risk' if risk_score >= 30 else \
                    'Low Risk' if risk_score >= 15 else 'Very Low Risk',
            'shorts_revenue_share': round(shorts_revenue_share, 1),
            'shorts_count': len(shorts),
            'long_form_count': len(long_form),
            'shorts_revenue': round(shorts_revenue, 2),
            'long_form_revenue': round(long_form_revenue, 2),
            'recommendations': [
                'Reduce dependency on Shorts for revenue',
                'Focus on long-form content for better monetization',
                'Balance Shorts and long-form content'
            ] if risk_score >= 50 else [
                'Maintain current content mix',
                'Continue balancing Shorts and long-form'
            ]
        }
    
    def _calculate_upload_inconsistency_risk(self) -> Dict[str, Any]:
        """Calculate upload inconsistency risk."""
        if len(self.videos) < 3:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Get videos with publish dates
        videos_with_dates = [v for v in self.videos if v.get('published_at')]
        
        if len(videos_with_dates) < 3:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Sort by date
        sorted_videos = sorted(videos_with_dates, 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min)
        
        # Calculate time gaps between uploads
        gaps = []
        for i in range(1, len(sorted_videos)):
            date1 = self._parse_date(sorted_videos[i-1].get('published_at'))
            date2 = self._parse_date(sorted_videos[i].get('published_at'))
            
            if date1 and date2:
                gap_days = (date2 - date1).days
                if gap_days > 0:
                    gaps.append(gap_days)
        
        if not gaps:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Calculate consistency metrics
        avg_gap = statistics.mean(gaps)
        gap_std = statistics.stdev(gaps) if len(gaps) > 1 else 0
        
        # Coefficient of variation (higher = more inconsistent)
        cv = (gap_std / avg_gap * 100) if avg_gap > 0 else 0
        
        # Risk score based on CV
        if cv >= 100:
            risk_score = 80
        elif cv >= 70:
            risk_score = 60
        elif cv >= 50:
            risk_score = 40
        elif cv >= 30:
            risk_score = 25
        else:
            risk_score = 10
        
        # Also consider average gap (very long gaps = risk)
        if avg_gap > 30:
            risk_score = min(100, risk_score + 20)
        elif avg_gap > 14:
            risk_score = min(100, risk_score + 10)
        
        return {
            'score': round(risk_score, 1),
            'level': 'High Risk' if risk_score >= 60 else \
                    'Moderate Risk' if risk_score >= 40 else \
                    'Low Risk' if risk_score >= 20 else 'Very Low Risk',
            'average_gap_days': round(avg_gap, 1),
            'gap_std': round(gap_std, 1),
            'coefficient_of_variation': round(cv, 1),
            'total_videos': len(sorted_videos),
            'recommendations': [
                'Establish consistent upload schedule',
                'Reduce gaps between uploads',
                'Plan content calendar in advance'
            ] if risk_score >= 40 else [
                'Maintain current upload consistency',
                'Continue regular posting schedule'
            ]
        }
    
    def _calculate_revenue_drop_warning(self) -> Dict[str, Any]:
        """Calculate revenue drop early warning system."""
        if len(self.videos) < 6:
            return {'warning_level': 'Insufficient Data', 'trend': 'Unknown'}
        
        # Get recent videos (last 30 days) vs older videos (30-90 days ago)
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        self._days_ago(v['published_at']) <= 30]
        
        older_videos = [v for v in self.videos 
                       if v.get('published_at') and 
                       30 < self._days_ago(v['published_at']) <= 90]
        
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
        
        recent_revenue = calculate_period_revenue(recent_videos) if recent_videos else 0
        older_revenue = calculate_period_revenue(older_videos) if older_videos else 0
        
        # Calculate drop percentage
        if older_revenue > 0:
            drop_percentage = ((older_revenue - recent_revenue) / older_revenue) * 100
        else:
            drop_percentage = 0
        
        # Determine warning level
        if drop_percentage >= 50:
            warning_level = 'Critical Warning'
            alert_color = 'red'
        elif drop_percentage >= 30:
            warning_level = 'High Warning'
            alert_color = 'orange'
        elif drop_percentage >= 15:
            warning_level = 'Moderate Warning'
            alert_color = 'yellow'
        elif drop_percentage >= 0:
            warning_level = 'Stable'
            alert_color = 'green'
        else:
            warning_level = 'Growing'
            alert_color = 'blue'
        
        trend = 'Declining' if drop_percentage > 0 else 'Growing' if drop_percentage < 0 else 'Stable'
        
        return {
            'warning_level': warning_level,
            'alert_color': alert_color,
            'trend': trend,
            'drop_percentage': round(drop_percentage, 1),
            'recent_revenue': round(recent_revenue, 2),
            'older_revenue': round(older_revenue, 2),
            'recent_videos_count': len(recent_videos),
            'older_videos_count': len(older_videos),
            'recommendations': [
                'Investigate recent content performance',
                'Review recent uploads for quality issues',
                'Consider content strategy adjustments'
            ] if drop_percentage >= 15 else [
                'Monitor revenue trends closely',
                'Maintain current content quality'
            ]
        }
    
    def _calculate_channel_stability_score(self) -> Dict[str, Any]:
        """Calculate overall channel stability score."""
        if not self.videos:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Factors contributing to stability:
        # 1. Upload consistency (30%)
        upload_risk = self._calculate_upload_inconsistency_risk()
        upload_score = 100 - upload_risk.get('score', 0)
        
        # 2. Revenue diversification (25%)
        revenue_diversification = self._calculate_revenue_diversification()
        diversification_score = revenue_diversification.get('score', 0)
        
        # 3. Engagement stability (25%)
        engagement_alert = self._calculate_engagement_decline_alert()
        engagement_score = 100 - engagement_alert.get('decline_percentage', 0)
        
        # 4. Content concentration (20%)
        content_risk = self._calculate_content_concentration_risk()
        content_score = 100 - content_risk.get('score', 0)
        
        # Weighted average
        stability_score = (
            upload_score * 0.30 +
            diversification_score * 0.25 +
            engagement_score * 0.25 +
            content_score * 0.20
        )
        
        return {
            'score': round(stability_score, 1),
            'level': 'Highly Stable' if stability_score >= 80 else \
                    'Stable' if stability_score >= 60 else \
                    'Moderately Stable' if stability_score >= 40 else \
                    'Unstable' if stability_score >= 20 else 'Very Unstable',
            'components': {
                'upload_consistency': round(upload_score, 1),
                'revenue_diversification': round(diversification_score, 1),
                'engagement_stability': round(engagement_score, 1),
                'content_diversity': round(content_score, 1)
            }
        }
    
    def _calculate_content_concentration_risk(self) -> Dict[str, Any]:
        """Calculate content concentration risk."""
        if len(self.videos) < 5:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Analyze title patterns to detect content concentration
        # Simple approach: check for common words in titles
        title_words = defaultdict(int)
        
        for v in self.videos:
            title = (v.get('title', '') or '').lower()
            words = title.split()[:5]  # First 5 words
            for word in words:
                if len(word) > 3:  # Ignore short words
                    title_words[word] += 1
        
        if not title_words:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Calculate concentration: top 3 words
        sorted_words = sorted(title_words.items(), key=lambda x: x[1], reverse=True)
        top_words_count = sum(count for _, count in sorted_words[:3])
        total_words_count = sum(count for _, count in sorted_words)
        
        concentration_ratio = (top_words_count / total_words_count) if total_words_count > 0 else 0
        
        # Risk score
        risk_score = min(100, concentration_ratio * 100)
        
        return {
            'score': round(risk_score, 1),
            'level': 'High Risk' if risk_score >= 60 else \
                    'Moderate Risk' if risk_score >= 40 else \
                    'Low Risk' if risk_score >= 20 else 'Very Low Risk',
            'top_words': [word for word, _ in sorted_words[:5]],
            'concentration_ratio': round(concentration_ratio * 100, 1),
            'recommendations': [
                'Diversify content topics',
                'Explore new content themes',
                'Avoid over-reliance on single topic'
            ] if risk_score >= 50 else [
                'Maintain content diversity',
                'Continue exploring varied topics'
            ]
        }
    
    def _calculate_engagement_decline_alert(self) -> Dict[str, Any]:
        """Calculate engagement decline alert."""
        if len(self.videos) < 6:
            return {'alert_level': 'Insufficient Data', 'decline_percentage': 0}
        
        # Compare recent vs older engagement
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        self._days_ago(v['published_at']) <= 30]
        
        older_videos = [v for v in self.videos 
                       if v.get('published_at') and 
                       30 < self._days_ago(v['published_at']) <= 90]
        
        def calculate_avg_engagement(videos):
            if not videos:
                return 0
            
            total_engagement = 0
            total_views = 0
            
            for v in videos:
                views = v.get('view_count', 0) or 0
                likes = v.get('like_count', 0) or 0
                comments = v.get('comment_count', 0) or 0
                
                engagement = likes + comments
                total_engagement += engagement
                total_views += views
            
            return (total_engagement / total_views * 100) if total_views > 0 else 0
        
        recent_engagement = calculate_avg_engagement(recent_videos)
        older_engagement = calculate_avg_engagement(older_videos)
        
        if older_engagement > 0:
            decline_percentage = ((older_engagement - recent_engagement) / older_engagement) * 100
        else:
            decline_percentage = 0
        
        # Alert level
        if decline_percentage >= 40:
            alert_level = 'Critical Alert'
        elif decline_percentage >= 25:
            alert_level = 'High Alert'
        elif decline_percentage >= 15:
            alert_level = 'Moderate Alert'
        elif decline_percentage >= 5:
            alert_level = 'Low Alert'
        else:
            alert_level = 'No Alert'
        
        return {
            'alert_level': alert_level,
            'decline_percentage': round(decline_percentage, 1),
            'recent_engagement_rate': round(recent_engagement, 2),
            'older_engagement_rate': round(older_engagement, 2),
            'recent_videos_count': len(recent_videos),
            'older_videos_count': len(older_videos),
            'recommendations': [
                'Review recent content for engagement issues',
                'Improve video titles and thumbnails',
                'Focus on audience interaction',
                'Analyze competitor engagement strategies'
            ] if decline_percentage >= 15 else [
                'Monitor engagement trends',
                'Maintain content quality'
            ]
        }
    
    def _calculate_monetization_fragility(self) -> Dict[str, Any]:
        """Calculate monetization fragility index."""
        if not self.videos:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        # Factors:
        # 1. Revenue dependency on top videos (40%)
        revenue_dependency = self._calculate_revenue_dependency_risk()
        dependency_score = revenue_dependency.get('score', 0)
        
        # 2. Viral dependency (30%)
        viral_dependency = self._calculate_viral_dependency_index()
        viral_score = viral_dependency.get('index', 0)
        
        # 3. Shorts dependency (20%)
        shorts_dependency = self._calculate_shorts_dependency_risk()
        shorts_score = shorts_dependency.get('score', 0)
        
        # 4. Upload inconsistency (10%)
        upload_risk = self._calculate_upload_inconsistency_risk()
        upload_score = upload_risk.get('score', 0)
        
        # Fragility index (weighted average)
        fragility_index = (
            dependency_score * 0.40 +
            viral_score * 0.30 +
            shorts_score * 0.20 +
            upload_score * 0.10
        )
        
        return {
            'index': round(fragility_index, 1),
            'level': 'Highly Fragile' if fragility_index >= 70 else \
                    'Fragile' if fragility_index >= 50 else \
                    'Moderately Fragile' if fragility_index >= 30 else \
                    'Stable' if fragility_index >= 15 else 'Very Stable',
            'components': {
                'revenue_dependency': round(dependency_score, 1),
                'viral_dependency': round(viral_score, 1),
                'shorts_dependency': round(shorts_score, 1),
                'upload_consistency': round(upload_score, 1)
            },
            'recommendations': [
                'Diversify revenue sources',
                'Reduce dependency on viral content',
                'Maintain consistent upload schedule',
                'Balance content formats'
            ] if fragility_index >= 50 else [
                'Continue monitoring monetization stability',
                'Maintain current diversification'
            ]
        }
    
    def _calculate_revenue_diversification(self) -> Dict[str, Any]:
        """Calculate revenue diversification score."""
        if not self.videos:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Calculate revenue per video
        video_revenues = []
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            revenue = (monetized_views / 1000) * rpm
            video_revenues.append(revenue)
        
        total_revenue = sum(video_revenues)
        
        if total_revenue == 0:
            return {'score': 0, 'level': 'No Revenue'}
        
        # Calculate Gini coefficient (measure of inequality)
        # Lower Gini = more diversified
        sorted_revenues = sorted(video_revenues)
        n = len(sorted_revenues)
        
        if n == 0:
            return {'score': 0, 'level': 'No Data'}
        
        # Calculate Gini coefficient
        cumsum = 0
        for i, revenue in enumerate(sorted_revenues):
            cumsum += (i + 1) * revenue
        
        gini = (2 * cumsum) / (n * total_revenue) - (n + 1) / n
        gini = max(0, min(1, gini))  # Clamp between 0 and 1
        
        # Convert to diversification score (inverse of Gini)
        diversification_score = (1 - gini) * 100
        
        return {
            'score': round(diversification_score, 1),
            'level': 'Highly Diversified' if diversification_score >= 80 else \
                    'Well Diversified' if diversification_score >= 60 else \
                    'Moderately Diversified' if diversification_score >= 40 else \
                    'Low Diversification' if diversification_score >= 20 else 'Very Low Diversification',
            'gini_coefficient': round(gini, 3),
            'total_videos': n,
            'total_revenue': round(total_revenue, 2)
        }
    
    def _calculate_channel_age(self) -> int:
        """Calculate channel age in days."""
        if not self.videos:
            return 0
        
        videos_with_dates = [v for v in self.videos if v.get('published_at')]
        if not videos_with_dates:
            return 0
        
        oldest_video = min(videos_with_dates, 
                          key=lambda x: self._parse_date(x.get('published_at')) or datetime.max)
        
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
            'revenue_dependency_risk': {'score': 0},
            'viral_dependency_index': {'index': 0},
            'shorts_dependency_risk': {'score': 0},
            'upload_inconsistency_risk': {'score': 0},
            'revenue_drop_warning': {'warning_level': 'Insufficient Data'},
            'channel_stability_score': {'score': 0},
            'content_concentration_risk': {'score': 0},
            'engagement_decline_alert': {'alert_level': 'Insufficient Data'},
            'monetization_fragility_index': {'index': 0},
            'revenue_diversification_score': {'score': 0},
            'summary': {}
        }


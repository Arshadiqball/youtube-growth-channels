"""Performance Analytics Engine for YouTube channel performance tracking and analysis."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class PerformanceAnalytics:
    """Comprehensive performance analytics engine for YouTube channels."""
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Dict[str, Any]):
        """
        Initialize Performance Analytics Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, comment_count, 
                   published_at, duration_seconds, is_short, etc.
            channel_info: Channel information including subscriber_count, view_count, etc.
        """
        self.videos = videos
        self.channel_info = channel_info
        self.subscriber_count = channel_info.get('subscriber_count', 0) or 0
        self.total_channel_views = channel_info.get('view_count', 0) or 0
        
    def calculate_performance_analytics(self) -> Dict[str, Any]:
        """Calculate comprehensive performance analytics."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            total_views_tracker = self._calculate_total_views_tracker()
            growth_trend = self._calculate_growth_trend()
            subscriber_growth_rate = self._calculate_subscriber_growth_rate()
            upload_frequency = self._calculate_upload_frequency()
            views_per_subscriber = self._calculate_views_per_subscriber()
            activity_score = self._calculate_activity_score()
            consistency_index = self._calculate_consistency_index()
            momentum_score = self._calculate_momentum_score()
            maturity_stage = self._calculate_maturity_stage()
            breakout_probability = self._calculate_breakout_probability()
            
            return {
                'total_views_tracker': total_views_tracker,
                'growth_trend': growth_trend,
                'subscriber_growth_rate': subscriber_growth_rate,
                'upload_frequency': upload_frequency,
                'views_per_subscriber': views_per_subscriber,
                'activity_score': activity_score,
                'consistency_index': consistency_index,
                'momentum_score': momentum_score,
                'maturity_stage': maturity_stage,
                'breakout_probability': breakout_probability,
                'summary': {
                    'total_videos': len(self.videos),
                    'total_views': total_views_tracker.get('total_views', 0),
                    'subscriber_count': self.subscriber_count,
                    'channel_age_days': self._calculate_channel_age()
                }
            }
            
        except Exception as e:
            logger.error("Error calculating performance analytics", error=str(e))
            return self._empty_response()
    
    def _calculate_total_views_tracker(self) -> Dict[str, Any]:
        """Track total channel views over time."""
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        
        # Calculate views by time period
        now = datetime.now()
        views_last_30_days = 0
        views_last_90_days = 0
        views_last_180_days = 0
        views_last_year = 0
        
        for video in self.videos:
            if not video.get('published_at'):
                continue
            
            published_at = video['published_at']
            if isinstance(published_at, str):
                try:
                    published_at = datetime.fromisoformat(published_at.replace('Z', '+00:00'))
                except:
                    continue
            
            if not isinstance(published_at, datetime):
                continue
            
            # Remove timezone for comparison
            if published_at.tzinfo:
                published_at = published_at.replace(tzinfo=None)
            
            video_views = video.get('view_count', 0) or 0
            days_ago = (now - published_at).days
            
            if days_ago <= 30:
                views_last_30_days += video_views
            if days_ago <= 90:
                views_last_90_days += video_views
            if days_ago <= 180:
                views_last_180_days += video_views
            if days_ago <= 365:
                views_last_year += video_views
        
        # Calculate growth rate
        growth_rate_30d = 0
        if views_last_90_days > views_last_180_days and views_last_180_days > 0:
            growth_rate_30d = ((views_last_30_days - (views_last_90_days - views_last_30_days)) / 
                              (views_last_90_days - views_last_30_days) * 100) if (views_last_90_days - views_last_30_days) > 0 else 0
        
        return {
            'total_views': total_views,
            'views_last_30_days': views_last_30_days,
            'views_last_90_days': views_last_90_days,
            'views_last_180_days': views_last_180_days,
            'views_last_year': views_last_year,
            'growth_rate_30d': round(growth_rate_30d, 2),
            'trend': 'Growing' if growth_rate_30d > 5 else 'Declining' if growth_rate_30d < -5 else 'Stable'
        }
    
    def _calculate_growth_trend(self) -> Dict[str, Any]:
        """Monitor channel growth trend over time."""
        if len(self.videos) < 4:
            return {'trend': 'Insufficient Data', 'direction': 'Unknown', 'strength': 0}
        
        # Group videos by month
        monthly_views = defaultdict(int)
        for video in self.videos:
            if not video.get('published_at'):
                continue
            
            published_at = video['published_at']
            if isinstance(published_at, str):
                try:
                    published_at = datetime.fromisoformat(published_at.replace('Z', '+00:00'))
                except:
                    continue
            
            if not isinstance(published_at, datetime):
                continue
            
            if published_at.tzinfo:
                published_at = published_at.replace(tzinfo=None)
            
            month_key = published_at.strftime('%Y-%m')
            monthly_views[month_key] += video.get('view_count', 0) or 0
        
        if len(monthly_views) < 2:
            return {'trend': 'Insufficient Data', 'direction': 'Unknown', 'strength': 0}
        
        # Sort by month
        sorted_months = sorted(monthly_views.keys())
        recent_months = sorted_months[-3:] if len(sorted_months) >= 3 else sorted_months
        older_months = sorted_months[:-3] if len(sorted_months) > 3 else []
        
        if not older_months:
            return {'trend': 'Insufficient Data', 'direction': 'Unknown', 'strength': 0}
        
        recent_avg = statistics.mean([monthly_views[m] for m in recent_months])
        older_avg = statistics.mean([monthly_views[m] for m in older_months])
        
        if older_avg == 0:
            growth_percentage = 100 if recent_avg > 0 else 0
        else:
            growth_percentage = ((recent_avg - older_avg) / older_avg) * 100
        
        # Determine trend
        if growth_percentage > 20:
            trend = 'Strong Growth'
            direction = 'Up'
            strength = min(100, int(growth_percentage / 2))
        elif growth_percentage > 5:
            trend = 'Moderate Growth'
            direction = 'Up'
            strength = min(100, int(growth_percentage * 2))
        elif growth_percentage > -5:
            trend = 'Stable'
            direction = 'Flat'
            strength = 50
        elif growth_percentage > -20:
            trend = 'Moderate Decline'
            direction = 'Down'
            strength = min(100, int(abs(growth_percentage) * 2))
        else:
            trend = 'Strong Decline'
            direction = 'Down'
            strength = min(100, int(abs(growth_percentage) / 2))
        
        return {
            'trend': trend,
            'direction': direction,
            'strength': strength,
            'growth_percentage': round(growth_percentage, 2),
            'recent_avg_views': round(recent_avg, 0),
            'older_avg_views': round(older_avg, 0)
        }
    
    def _calculate_subscriber_growth_rate(self) -> Dict[str, Any]:
        """Calculate subscriber growth rate."""
        # Estimate subscriber growth based on views and engagement
        # Higher views and engagement typically correlate with subscriber growth
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_likes = sum(v.get('like_count', 0) or 0 for v in self.videos)
        total_comments = sum(v.get('comment_count', 0) or 0 for v in self.videos)
        
        # Estimate conversion rate (views to subscribers)
        # Industry average: ~1-3% of views convert to subscribers for growing channels
        engagement_rate = ((total_likes + total_comments) / total_views * 100) if total_views > 0 else 0
        
        # Higher engagement = higher conversion rate
        conversion_rate = 0.01 + (min(engagement_rate, 5.0) / 5.0) * 0.02  # 1-3%
        estimated_subscribers_from_views = int(total_views * conversion_rate)
        
        # Calculate growth rate
        if self.subscriber_count > 0:
            # Estimate growth based on recent activity
            recent_videos = [v for v in self.videos 
                           if v.get('published_at') and 
                           self._days_ago(v['published_at']) <= 30]
            
            if recent_videos:
                recent_views = sum(v.get('view_count', 0) or 0 for v in recent_videos)
                estimated_monthly_growth = int(recent_views * conversion_rate)
                growth_rate = (estimated_monthly_growth / self.subscriber_count * 100) if self.subscriber_count > 0 else 0
            else:
                growth_rate = 0
                estimated_monthly_growth = 0
        else:
            growth_rate = 0
            estimated_monthly_growth = 0
        
        return {
            'current_subscribers': self.subscriber_count,
            'estimated_monthly_growth': estimated_monthly_growth,
            'growth_rate_percentage': round(growth_rate, 2),
            'conversion_rate': round(conversion_rate * 100, 3),
            'trend': 'Growing' if growth_rate > 1 else 'Stable' if growth_rate > -1 else 'Declining'
        }
    
    def _calculate_upload_frequency(self) -> Dict[str, Any]:
        """Analyze upload frequency patterns."""
        if not self.videos:
            return {'frequency': 'No Data', 'videos_per_week': 0, 'videos_per_month': 0}
        
        # Calculate channel age
        oldest_video = min((v for v in self.videos if v.get('published_at')), 
                          key=lambda x: self._parse_date(x.get('published_at')),
                          default=None)
        
        if not oldest_video:
            return {'frequency': 'No Data', 'videos_per_week': 0, 'videos_per_month': 0}
        
        oldest_date = self._parse_date(oldest_video.get('published_at'))
        newest_date = max((self._parse_date(v.get('published_at')) 
                          for v in self.videos if v.get('published_at')),
                          default=datetime.now())
        
        if oldest_date is None or newest_date is None:
            return {'frequency': 'No Data', 'videos_per_week': 0, 'videos_per_month': 0}
        
        channel_age_days = (newest_date - oldest_date).days
        if channel_age_days == 0:
            channel_age_days = 1
        
        total_videos = len(self.videos)
        videos_per_week = (total_videos / channel_age_days) * 7
        videos_per_month = (total_videos / channel_age_days) * 30
        
        # Recent frequency (last 30 days)
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        self._days_ago(v['published_at']) <= 30]
        recent_frequency = len(recent_videos)
        
        # Determine frequency category
        if videos_per_week >= 3:
            frequency = 'Very High'
        elif videos_per_week >= 1.5:
            frequency = 'High'
        elif videos_per_week >= 0.5:
            frequency = 'Moderate'
        elif videos_per_week >= 0.2:
            frequency = 'Low'
        else:
            frequency = 'Very Low'
        
        return {
            'frequency': frequency,
            'videos_per_week': round(videos_per_week, 2),
            'videos_per_month': round(videos_per_month, 2),
            'total_videos': total_videos,
            'channel_age_days': channel_age_days,
            'recent_uploads_30d': recent_frequency,
            'trend': 'Increasing' if recent_frequency > videos_per_week * 4.33 else 
                     'Decreasing' if recent_frequency < videos_per_week * 2 else 'Stable'
        }
    
    def _calculate_views_per_subscriber(self) -> Dict[str, Any]:
        """Calculate views per subscriber ratio."""
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        
        if self.subscriber_count == 0:
            return {
                'ratio': 0,
                'total_views': total_views,
                'subscriber_count': 0,
                'status': 'No Subscribers'
            }
        
        ratio = total_views / self.subscriber_count
        
        # Industry benchmarks:
        # < 5: Low engagement
        # 5-15: Average
        # 15-30: Good
        # > 30: Excellent
        if ratio < 5:
            status = 'Low Engagement'
        elif ratio < 15:
            status = 'Average'
        elif ratio < 30:
            status = 'Good'
        else:
            status = 'Excellent'
        
        return {
            'ratio': round(ratio, 2),
            'total_views': total_views,
            'subscriber_count': self.subscriber_count,
            'status': status
        }
    
    def _calculate_activity_score(self) -> Dict[str, Any]:
        """Calculate channel activity score (0-100)."""
        score = 0
        
        # Upload frequency (40 points)
        upload_freq = self._calculate_upload_frequency()
        videos_per_week = upload_freq.get('videos_per_week', 0)
        if videos_per_week >= 3:
            score += 40
        elif videos_per_week >= 1.5:
            score += 30
        elif videos_per_week >= 0.5:
            score += 20
        elif videos_per_week >= 0.2:
            score += 10
        
        # Recent activity (30 points)
        recent_videos = [v for v in self.videos 
                        if v.get('published_at') and 
                        self._days_ago(v['published_at']) <= 30]
        if len(recent_videos) >= 10:
            score += 30
        elif len(recent_videos) >= 5:
            score += 20
        elif len(recent_videos) >= 2:
            score += 10
        
        # Consistency (30 points)
        consistency = self._calculate_consistency_index()
        consistency_score = consistency.get('score', 0)
        score += int(consistency_score * 0.3)
        
        return {
            'score': min(100, score),
            'level': 'Very Active' if score >= 80 else 
                    'Active' if score >= 60 else 
                    'Moderate' if score >= 40 else 
                    'Low' if score >= 20 else 'Inactive'
        }
    
    def _calculate_consistency_index(self) -> Dict[str, Any]:
        """Calculate performance consistency index (0-100)."""
        if len(self.videos) < 4:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Calculate coefficient of variation for views
        views = [v.get('view_count', 0) or 0 for v in self.videos]
        if not views or statistics.mean(views) == 0:
            return {'score': 0, 'level': 'No Data'}
        
        cv = statistics.stdev(views) / statistics.mean(views) if statistics.mean(views) > 0 else 1.0
        
        # Lower CV = more consistent
        # CV < 0.5: Very consistent (score 90-100)
        # CV < 1.0: Consistent (score 70-90)
        # CV < 1.5: Moderate (score 50-70)
        # CV < 2.0: Inconsistent (score 30-50)
        # CV >= 2.0: Very inconsistent (score 0-30)
        
        if cv < 0.5:
            score = 100 - int(cv * 20)
            level = 'Very Consistent'
        elif cv < 1.0:
            score = 90 - int((cv - 0.5) * 40)
            level = 'Consistent'
        elif cv < 1.5:
            score = 70 - int((cv - 1.0) * 40)
            level = 'Moderate'
        elif cv < 2.0:
            score = 50 - int((cv - 1.5) * 40)
            level = 'Inconsistent'
        else:
            score = max(0, 30 - int((cv - 2.0) * 15))
            level = 'Very Inconsistent'
        
        return {
            'score': max(0, min(100, score)),
            'level': level,
            'coefficient_of_variation': round(cv, 2)
        }
    
    def _calculate_momentum_score(self) -> Dict[str, Any]:
        """Calculate channel momentum score (0-100)."""
        score = 0
        
        # Recent growth (40 points)
        growth_trend = self._calculate_growth_trend()
        growth_percentage = growth_trend.get('growth_percentage', 0)
        if growth_percentage > 20:
            score += 40
        elif growth_percentage > 10:
            score += 30
        elif growth_percentage > 5:
            score += 20
        elif growth_percentage > 0:
            score += 10
        
        # Upload frequency trend (30 points)
        upload_freq = self._calculate_upload_frequency()
        if upload_freq.get('trend') == 'Increasing':
            score += 30
        elif upload_freq.get('trend') == 'Stable':
            score += 15
        
        # Engagement trend (30 points)
        if len(self.videos) >= 6:
            recent_videos = sorted([v for v in self.videos if v.get('published_at')], 
                                 key=lambda x: self._parse_date(x.get('published_at')),
                                 reverse=True)[:6]
            older_videos = sorted([v for v in self.videos if v.get('published_at')], 
                                key=lambda x: self._parse_date(x.get('published_at')),
                                reverse=True)[6:12] if len(self.videos) >= 12 else []
            
            if older_videos:
                recent_engagement = statistics.mean([
                    ((v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)) / 
                    max(v.get('view_count', 1) or 1, 1) * 100
                    for v in recent_videos if v.get('view_count', 0) > 0
                ]) if recent_videos else 0
                
                older_engagement = statistics.mean([
                    ((v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)) / 
                    max(v.get('view_count', 1) or 1, 1) * 100
                    for v in older_videos if v.get('view_count', 0) > 0
                ]) if older_videos else 0
                
                if recent_engagement > older_engagement * 1.1:
                    score += 30
                elif recent_engagement > older_engagement:
                    score += 20
                elif recent_engagement > older_engagement * 0.9:
                    score += 10
        
        return {
            'score': min(100, score),
            'level': 'High Momentum' if score >= 70 else 
                    'Moderate Momentum' if score >= 40 else 
                    'Low Momentum' if score >= 20 else 'No Momentum'
        }
    
    def _calculate_maturity_stage(self) -> Dict[str, Any]:
        """Detect channel maturity stage."""
        channel_age_days = self._calculate_channel_age()
        total_videos = len(self.videos)
        subscriber_count = self.subscriber_count
        
        # Determine stage based on multiple factors
        if channel_age_days < 90:
            stage = 'New'
            description = 'Channel is less than 3 months old'
        elif channel_age_days < 365:
            if subscriber_count < 1000:
                stage = 'Early Growth'
                description = 'Channel is growing but still in early stages'
            else:
                stage = 'Rapid Growth'
                description = 'Channel is experiencing rapid growth'
        elif channel_age_days < 1095:  # 3 years
            if subscriber_count < 10000:
                stage = 'Developing'
                description = 'Channel is developing its audience'
            elif subscriber_count < 100000:
                stage = 'Established'
                description = 'Channel has established a solid audience'
            else:
                stage = 'Mature'
                description = 'Channel has reached maturity'
        else:
            if subscriber_count < 50000:
                stage = 'Established'
                description = 'Channel is well-established'
            else:
                stage = 'Mature'
                description = 'Channel is fully mature'
        
        return {
            'stage': stage,
            'description': description,
            'channel_age_days': channel_age_days,
            'total_videos': total_videos,
            'subscriber_count': subscriber_count
        }
    
    def _calculate_breakout_probability(self) -> Dict[str, Any]:
        """Calculate breakout probability score (0-100)."""
        score = 0
        
        # Upload consistency (25 points)
        upload_freq = self._calculate_upload_frequency()
        if upload_freq.get('frequency') in ['Very High', 'High']:
            score += 25
        elif upload_freq.get('frequency') == 'Moderate':
            score += 15
        elif upload_freq.get('frequency') == 'Low':
            score += 5
        
        # Growth momentum (25 points)
        momentum = self._calculate_momentum_score()
        momentum_score = momentum.get('score', 0)
        score += int(momentum_score * 0.25)
        
        # Engagement quality (25 points)
        views_per_sub = self._calculate_views_per_subscriber()
        ratio = views_per_sub.get('ratio', 0)
        if ratio >= 30:
            score += 25
        elif ratio >= 15:
            score += 20
        elif ratio >= 5:
            score += 10
        
        # Recent performance (25 points)
        growth_trend = self._calculate_growth_trend()
        growth_percentage = growth_trend.get('growth_percentage', 0)
        if growth_percentage > 20:
            score += 25
        elif growth_percentage > 10:
            score += 20
        elif growth_percentage > 5:
            score += 15
        elif growth_percentage > 0:
            score += 10
        
        return {
            'probability': min(100, score),
            'level': 'Very High' if score >= 75 else 
                    'High' if score >= 50 else 
                    'Moderate' if score >= 30 else 
                    'Low' if score >= 15 else 'Very Low',
            'factors': {
                'upload_consistency': upload_freq.get('frequency', 'Unknown'),
                'momentum': momentum.get('level', 'Unknown'),
                'engagement': views_per_sub.get('status', 'Unknown'),
                'growth': growth_trend.get('trend', 'Unknown')
            }
        }
    
    def _calculate_channel_age(self) -> int:
        """Calculate channel age in days."""
        if not self.videos:
            return 0
        
        oldest_video = min((v for v in self.videos if v.get('published_at')), 
                          key=lambda x: self._parse_date(x.get('published_at')),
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
            'total_views_tracker': {'total_views': 0},
            'growth_trend': {'trend': 'No Data'},
            'subscriber_growth_rate': {'growth_rate_percentage': 0},
            'upload_frequency': {'frequency': 'No Data'},
            'views_per_subscriber': {'ratio': 0},
            'activity_score': {'score': 0},
            'consistency_index': {'score': 0},
            'momentum_score': {'score': 0},
            'maturity_stage': {'stage': 'Unknown'},
            'breakout_probability': {'probability': 0},
            'summary': {}
        }


"""Video-Level Intelligence Engine for individual video performance and revenue analysis."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class VideoIntelligence:
    """Comprehensive video-level intelligence engine."""
    
    # Base RPM values
    BASE_RPM_LONG_FORM = 2.5
    BASE_RPM_SHORTS = 0.05
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Optional[Dict[str, Any]] = None):
        """
        Initialize Video Intelligence Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, comment_count, 
                   published_at, duration_seconds, is_short, etc.
            channel_info: Optional channel information
        """
        self.videos = videos
        self.channel_info = channel_info or {}
        
    def calculate_video_intelligence(self) -> Dict[str, Any]:
        """Calculate comprehensive video-level intelligence."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            revenue_per_video = self._calculate_revenue_per_video()
            performance_ranking = self._calculate_performance_ranking()
            evergreen_scores = self._calculate_evergreen_scores()
            viral_spike_impact = self._calculate_viral_spike_impact()
            age_vs_revenue_curve = self._calculate_age_vs_revenue_curve()
            revenue_decay = self._calculate_revenue_decay()
            revenue_per_minute = self._calculate_revenue_per_minute()
            upload_to_revenue_efficiency = self._calculate_upload_to_revenue_efficiency()
            lifecycle_value = self._calculate_lifecycle_value_predictor()
            performance_by_length = self._calculate_performance_by_length()
            
            return {
                'revenue_per_video': revenue_per_video,
                'performance_ranking': performance_ranking,
                'evergreen_scores': evergreen_scores,
                'viral_spike_impact': viral_spike_impact,
                'age_vs_revenue_curve': age_vs_revenue_curve,
                'revenue_decay': revenue_decay,
                'revenue_per_minute': revenue_per_minute,
                'upload_to_revenue_efficiency': upload_to_revenue_efficiency,
                'lifecycle_value_predictor': lifecycle_value,
                'performance_by_length': performance_by_length,
                'summary': {
                    'total_videos': len(self.videos),
                    'total_estimated_revenue': sum(v.get('estimated_revenue', 0) for v in revenue_per_video.get('videos', []))
                }
            }
            
        except Exception as e:
            logger.error("Error calculating video intelligence", error=str(e))
            return self._empty_response()
    
    def _calculate_revenue_per_video(self) -> Dict[str, Any]:
        """Estimate revenue per video."""
        video_revenues = []
        total_revenue = 0
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            is_short = video.get('is_short', False) or (video.get('is_short', 0) == 1)
            
            # Calculate monetized views (60-80% typically monetized)
            monetization_rate = 0.70
            monetized_views = int(views * monetization_rate)
            
            # Use appropriate RPM
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM_LONG_FORM
            
            # Calculate revenue
            revenue = (monetized_views / 1000) * rpm
            
            video_revenues.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:60] + '...' if len(video.get('title', '')) > 60 else video.get('title', ''),
                'views': views,
                'monetized_views': monetized_views,
                'estimated_revenue': round(revenue, 2),
                'rpm': round(rpm, 2),
                'is_short': is_short
            })
            
            total_revenue += revenue
        
        # Sort by revenue
        video_revenues.sort(key=lambda x: x['estimated_revenue'], reverse=True)
        
        return {
            'total_revenue': round(total_revenue, 2),
            'average_revenue_per_video': round(total_revenue / len(self.videos), 2) if self.videos else 0,
            'videos': video_revenues[:100]  # Top 100 videos
        }
    
    def _calculate_performance_ranking(self) -> Dict[str, Any]:
        """Rank videos by performance using composite score."""
        ranked_videos = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            likes = video.get('like_count', 0) or 0
            comments = video.get('comment_count', 0) or 0
            published_at = video.get('published_at')
            
            # Calculate engagement rate
            engagement_rate = 0.0
            if views > 0:
                engagement_rate = ((likes + comments) / views) * 100
            
            # Calculate age in days
            age_days = 0
            if published_at:
                age_days = self._days_ago(published_at)
            
            # Composite score: views (50%) + engagement (30%) + recency (20%)
            # Normalize views (log scale, max 10M = 100)
            views_score = min(math.log10(views + 1) / 7.0 * 100, 100) if views > 0 else 0
            
            # Normalize engagement (max 10% = 100)
            engagement_score = min(engagement_rate * 10, 100)
            
            # Recency score (newer = better, max 365 days)
            recency_score = max(0, 100 - (age_days / 365.0 * 100)) if age_days > 0 else 50
            
            composite_score = (views_score * 0.5) + (engagement_score * 0.3) + (recency_score * 0.2)
            
            ranked_videos.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:60] + '...' if len(video.get('title', '')) > 60 else video.get('title', ''),
                'views': views,
                'likes': likes,
                'comments': comments,
                'engagement_rate': round(engagement_rate, 2),
                'age_days': age_days,
                'performance_score': round(composite_score, 2),
                'rank': 0  # Will be set after sorting
            })
        
        # Sort by performance score
        ranked_videos.sort(key=lambda x: x['performance_score'], reverse=True)
        
        # Assign ranks
        for i, video in enumerate(ranked_videos):
            video['rank'] = i + 1
        
        return {
            'top_performers': ranked_videos[:50],
            'total_ranked': len(ranked_videos)
        }
    
    def _calculate_evergreen_scores(self) -> Dict[str, Any]:
        """Calculate evergreen revenue score for videos."""
        evergreen_videos = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            published_at = video.get('published_at')
            
            if not published_at or views == 0:
                continue
            
            age_days = self._days_ago(published_at)
            if age_days < 30:
                continue  # Too new to be evergreen
            
            # Calculate views per day
            views_per_day = views / age_days if age_days > 0 else 0
            
            # Recent views (last 30 days estimate - assume 10% of total if video is older)
            if age_days > 30:
                recent_views_estimate = views * 0.1  # Rough estimate
                recent_views_per_day = recent_views_estimate / 30
            else:
                recent_views_per_day = views_per_day
            
            # Evergreen score: higher if views per day is consistent over time
            # Videos with consistent views over long periods score higher
            consistency_factor = min(1.0, recent_views_per_day / max(views_per_day * 0.3, 1))
            age_factor = min(1.0, age_days / 365.0)  # Older videos can be more evergreen
            
            evergreen_score = (consistency_factor * 0.6 + age_factor * 0.4) * 100
            
            # Estimate future revenue potential
            estimated_monthly_revenue = (recent_views_per_day * 30 / 1000) * self.BASE_RPM_LONG_FORM
            
            evergreen_videos.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:60] + '...' if len(video.get('title', '')) > 60 else video.get('title', ''),
                'age_days': age_days,
                'total_views': views,
                'views_per_day': round(views_per_day, 2),
                'recent_views_per_day': round(recent_views_per_day, 2),
                'evergreen_score': round(evergreen_score, 2),
                'estimated_monthly_revenue': round(estimated_monthly_revenue, 2)
            })
        
        # Sort by evergreen score
        evergreen_videos.sort(key=lambda x: x['evergreen_score'], reverse=True)
        
        return {
            'evergreen_videos': evergreen_videos[:50],
            'average_score': round(statistics.mean([v['evergreen_score'] for v in evergreen_videos]), 2) if evergreen_videos else 0
        }
    
    def _calculate_viral_spike_impact(self) -> Dict[str, Any]:
        """Calculate viral spike revenue impact."""
        viral_videos = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            published_at = video.get('published_at')
            
            if not published_at or views == 0:
                continue
            
            age_days = self._days_ago(published_at)
            if age_days < 7:
                continue  # Too new to determine if viral
            
            # Calculate views per day
            views_per_day = views / age_days if age_days > 0 else 0
            
            # Estimate if video had a viral spike
            # Viral videos typically have very high views in short time
            # If views_per_day > 10,000, likely had viral spike
            viral_threshold = 10000
            
            if views_per_day >= viral_threshold:
                # Estimate spike revenue (first 7 days typically get 30-50% of total views)
                spike_percentage = 0.40  # 40% of views in first week
                spike_views = int(views * spike_percentage)
                spike_revenue = (spike_views / 1000) * self.BASE_RPM_LONG_FORM
                
                # Total revenue
                total_revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
                
                viral_videos.append({
                    'video_id': video.get('id', ''),
                    'title': video.get('title', '')[:60] + '...' if len(video.get('title', '')) > 60 else video.get('title', ''),
                    'total_views': views,
                    'views_per_day': round(views_per_day, 0),
                    'spike_views': spike_views,
                    'spike_revenue': round(spike_revenue, 2),
                    'total_revenue': round(total_revenue, 2),
                    'spike_percentage': round(spike_percentage * 100, 1),
                    'viral_score': min(100, int(views_per_day / 100))
                })
        
        # Sort by viral score
        viral_videos.sort(key=lambda x: x['viral_score'], reverse=True)
        
        total_spike_revenue = sum(v['spike_revenue'] for v in viral_videos)
        
        return {
            'viral_videos': viral_videos[:30],
            'total_spike_revenue': round(total_spike_revenue, 2),
            'viral_count': len(viral_videos)
        }
    
    def _calculate_age_vs_revenue_curve(self) -> Dict[str, Any]:
        """Analyze video age vs revenue relationship."""
        age_buckets = {
            '0-30 days': {'videos': [], 'total_revenue': 0, 'avg_revenue': 0},
            '31-90 days': {'videos': [], 'total_revenue': 0, 'avg_revenue': 0},
            '91-180 days': {'videos': [], 'total_revenue': 0, 'avg_revenue': 0},
            '181-365 days': {'videos': [], 'total_revenue': 0, 'avg_revenue': 0},
            '1-2 years': {'videos': [], 'total_revenue': 0, 'avg_revenue': 0},
            '2+ years': {'videos': [], 'total_revenue': 0, 'avg_revenue': 0}
        }
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            published_at = video.get('published_at')
            
            if not published_at:
                continue
            
            age_days = self._days_ago(published_at)
            revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
            
            if age_days <= 30:
                bucket = '0-30 days'
            elif age_days <= 90:
                bucket = '31-90 days'
            elif age_days <= 180:
                bucket = '91-180 days'
            elif age_days <= 365:
                bucket = '181-365 days'
            elif age_days <= 730:
                bucket = '1-2 years'
            else:
                bucket = '2+ years'
            
            age_buckets[bucket]['videos'].append(video.get('id', ''))
            age_buckets[bucket]['total_revenue'] += revenue
        
        # Calculate averages
        for bucket, data in age_buckets.items():
            if len(data['videos']) > 0:
                data['avg_revenue'] = round(data['total_revenue'] / len(data['videos']), 2)
                data['total_revenue'] = round(data['total_revenue'], 2)
            data['video_count'] = len(data['videos'])
        
        return {
            'age_buckets': age_buckets,
            'insights': self._generate_age_insights(age_buckets)
        }
    
    def _calculate_revenue_decay(self) -> Dict[str, Any]:
        """Analyze revenue decay patterns."""
        decay_analysis = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            published_at = video.get('published_at')
            
            if not published_at or views == 0:
                continue
            
            age_days = self._days_ago(published_at)
            if age_days < 30:
                continue
            
            # Calculate views per day
            views_per_day = views / age_days if age_days > 0 else 0
            
            # Estimate decay rate
            # Assume first 30 days get 50% of views, rest spread over time
            if age_days > 30:
                estimated_recent_views = views * 0.1  # Last 30 days estimate
                recent_views_per_day = estimated_recent_views / 30
                decay_rate = (recent_views_per_day / max(views_per_day, 1)) * 100
            else:
                decay_rate = 100  # No decay yet
            
            total_revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
            
            decay_analysis.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:50] + '...' if len(video.get('title', '')) > 50 else video.get('title', ''),
                'age_days': age_days,
                'total_views': views,
                'views_per_day': round(views_per_day, 2),
                'decay_rate': round(decay_rate, 2),
                'total_revenue': round(total_revenue, 2),
                'decay_category': 'High Decay' if decay_rate < 30 else 'Moderate Decay' if decay_rate < 60 else 'Low Decay'
            })
        
        # Sort by decay rate
        decay_analysis.sort(key=lambda x: x['decay_rate'])
        
        return {
            'decay_analysis': decay_analysis[:50],
            'average_decay_rate': round(statistics.mean([v['decay_rate'] for v in decay_analysis]), 2) if decay_analysis else 0
        }
    
    def _calculate_revenue_per_minute(self) -> Dict[str, Any]:
        """Calculate revenue per minute of content."""
        revenue_per_minute_data = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            duration_seconds = video.get('duration_seconds', 0) or 0
            
            if duration_seconds == 0 or views == 0:
                continue
            
            duration_minutes = duration_seconds / 60
            revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
            rpm_per_minute = revenue / duration_minutes if duration_minutes > 0 else 0
            
            revenue_per_minute_data.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:50] + '...' if len(video.get('title', '')) > 50 else video.get('title', ''),
                'duration_minutes': round(duration_minutes, 2),
                'views': views,
                'revenue': round(revenue, 2),
                'revenue_per_minute': round(rpm_per_minute, 2)
            })
        
        # Sort by revenue per minute
        revenue_per_minute_data.sort(key=lambda x: x['revenue_per_minute'], reverse=True)
        
        # Calculate averages by length category
        length_categories = {
            '0-5 min': [],
            '5-10 min': [],
            '10-20 min': [],
            '20-30 min': [],
            '30+ min': []
        }
        
        for video_data in revenue_per_minute_data:
            duration = video_data['duration_minutes']
            if duration <= 5:
                length_categories['0-5 min'].append(video_data)
            elif duration <= 10:
                length_categories['5-10 min'].append(video_data)
            elif duration <= 20:
                length_categories['10-20 min'].append(video_data)
            elif duration <= 30:
                length_categories['20-30 min'].append(video_data)
            else:
                length_categories['30+ min'].append(video_data)
        
        category_averages = {}
        for category, videos in length_categories.items():
            if videos:
                category_averages[category] = round(
                    statistics.mean([v['revenue_per_minute'] for v in videos]), 2
                )
        
        return {
            'top_videos': revenue_per_minute_data[:30],
            'category_averages': category_averages,
            'overall_average': round(statistics.mean([v['revenue_per_minute'] for v in revenue_per_minute_data]), 2) if revenue_per_minute_data else 0
        }
    
    def _calculate_upload_to_revenue_efficiency(self) -> Dict[str, Any]:
        """Calculate upload-to-revenue efficiency score."""
        efficiency_scores = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            published_at = video.get('published_at')
            
            if not published_at or views == 0:
                continue
            
            age_days = self._days_ago(published_at)
            if age_days == 0:
                age_days = 1
            
            revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
            
            # Efficiency: revenue per day since upload
            revenue_per_day = revenue / age_days
            
            # Normalize efficiency score (0-100)
            # High efficiency: > $10/day, Medium: $1-10/day, Low: < $1/day
            if revenue_per_day >= 10:
                efficiency_score = 100
            elif revenue_per_day >= 1:
                efficiency_score = 50 + (revenue_per_day - 1) / 9 * 50
            else:
                efficiency_score = revenue_per_day * 50
            
            efficiency_scores.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:50] + '...' if len(video.get('title', '')) > 50 else video.get('title', ''),
                'age_days': age_days,
                'total_revenue': round(revenue, 2),
                'revenue_per_day': round(revenue_per_day, 2),
                'efficiency_score': round(efficiency_score, 2),
                'efficiency_level': 'High' if efficiency_score >= 70 else 'Medium' if efficiency_score >= 40 else 'Low'
            })
        
        # Sort by efficiency score
        efficiency_scores.sort(key=lambda x: x['efficiency_score'], reverse=True)
        
        return {
            'efficiency_scores': efficiency_scores[:50],
            'average_efficiency': round(statistics.mean([v['efficiency_score'] for v in efficiency_scores]), 2) if efficiency_scores else 0
        }
    
    def _calculate_lifecycle_value_predictor(self) -> Dict[str, Any]:
        """Predict content lifecycle value."""
        lifecycle_predictions = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            published_at = video.get('published_at')
            
            if not published_at or views == 0:
                continue
            
            age_days = self._days_ago(published_at)
            current_revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
            
            # Predict future revenue based on current trajectory
            if age_days < 30:
                # Very new, predict based on current views per day
                views_per_day = views / age_days if age_days > 0 else 0
                predicted_90d_revenue = (views_per_day * 90 / 1000) * self.BASE_RPM_LONG_FORM
                predicted_1y_revenue = (views_per_day * 365 / 1000) * self.BASE_RPM_LONG_FORM
            elif age_days < 90:
                # Predict based on recent trend
                views_per_day = views / age_days
                predicted_90d_revenue = current_revenue * 1.5  # Estimate 50% more
                predicted_1y_revenue = (views_per_day * 365 / 1000) * self.BASE_RPM_LONG_FORM
            else:
                # Older video, predict based on decay model
                views_per_day = views / age_days
                # Assume 20% of remaining views in next year
                predicted_90d_revenue = current_revenue * 0.15
                predicted_1y_revenue = current_revenue * 0.20
            
            lifecycle_predictions.append({
                'video_id': video.get('id', ''),
                'title': video.get('title', '')[:50] + '...' if len(video.get('title', '')) > 50 else video.get('title', ''),
                'age_days': age_days,
                'current_revenue': round(current_revenue, 2),
                'predicted_90d_revenue': round(predicted_90d_revenue, 2),
                'predicted_1y_revenue': round(predicted_1y_revenue, 2),
                'total_lifecycle_value': round(current_revenue + predicted_1y_revenue, 2)
            })
        
        # Sort by lifecycle value
        lifecycle_predictions.sort(key=lambda x: x['total_lifecycle_value'], reverse=True)
        
        return {
            'predictions': lifecycle_predictions[:50],
            'total_predicted_value': round(sum(v['total_lifecycle_value'] for v in lifecycle_predictions), 2)
        }
    
    def _calculate_performance_by_length(self) -> Dict[str, Any]:
        """Analyze performance by video length."""
        length_categories = {
            '0-5 min': {'videos': [], 'total_views': 0, 'total_revenue': 0, 'avg_views': 0, 'avg_revenue': 0},
            '5-10 min': {'videos': [], 'total_views': 0, 'total_revenue': 0, 'avg_views': 0, 'avg_revenue': 0},
            '10-20 min': {'videos': [], 'total_views': 0, 'total_revenue': 0, 'avg_views': 0, 'avg_revenue': 0},
            '20-30 min': {'videos': [], 'total_views': 0, 'total_revenue': 0, 'avg_views': 0, 'avg_revenue': 0},
            '30+ min': {'videos': [], 'total_views': 0, 'total_revenue': 0, 'avg_views': 0, 'avg_revenue': 0}
        }
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            duration_seconds = video.get('duration_seconds', 0) or 0
            
            if duration_seconds == 0:
                continue
            
            duration_minutes = duration_seconds / 60
            revenue = (views / 1000) * self.BASE_RPM_LONG_FORM
            
            if duration_minutes <= 5:
                category = '0-5 min'
            elif duration_minutes <= 10:
                category = '5-10 min'
            elif duration_minutes <= 20:
                category = '10-20 min'
            elif duration_minutes <= 30:
                category = '20-30 min'
            else:
                category = '30+ min'
            
            length_categories[category]['videos'].append(video.get('id', ''))
            length_categories[category]['total_views'] += views
            length_categories[category]['total_revenue'] += revenue
        
        # Calculate averages
        for category, data in length_categories.items():
            if len(data['videos']) > 0:
                data['avg_views'] = round(data['total_views'] / len(data['videos']), 0)
                data['avg_revenue'] = round(data['total_revenue'] / len(data['videos']), 2)
                data['total_revenue'] = round(data['total_revenue'], 2)
            data['video_count'] = len(data['videos'])
        
        return {
            'length_categories': length_categories,
            'best_performing_length': max(length_categories.items(), key=lambda x: x[1]['avg_revenue'])[0] if any(c['avg_revenue'] > 0 for c in length_categories.values()) else 'N/A'
        }
    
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
    
    def _generate_age_insights(self, age_buckets: Dict[str, Any]) -> List[str]:
        """Generate insights from age vs revenue analysis."""
        insights = []
        
        # Find best performing age bucket
        best_bucket = max(age_buckets.items(), key=lambda x: x[1].get('avg_revenue', 0))
        if best_bucket[1].get('avg_revenue', 0) > 0:
            insights.append(f"Best performing age group: {best_bucket[0]} with ${best_bucket[1]['avg_revenue']} average revenue")
        
        # Check for revenue consistency
        revenues = [b['avg_revenue'] for b in age_buckets.values() if b['avg_revenue'] > 0]
        if revenues and len(revenues) > 1:
            cv = statistics.stdev(revenues) / statistics.mean(revenues) if statistics.mean(revenues) > 0 else 0
            if cv < 0.3:
                insights.append("Revenue is consistent across different video ages")
            elif cv > 0.7:
                insights.append("Revenue varies significantly by video age")
        
        return insights
    
    def _empty_response(self) -> Dict[str, Any]:
        """Return empty response structure."""
        return {
            'revenue_per_video': {'videos': [], 'total_revenue': 0},
            'performance_ranking': {'top_performers': []},
            'evergreen_scores': {'evergreen_videos': []},
            'viral_spike_impact': {'viral_videos': []},
            'age_vs_revenue_curve': {'age_buckets': {}},
            'revenue_decay': {'decay_analysis': []},
            'revenue_per_minute': {'top_videos': []},
            'upload_to_revenue_efficiency': {'efficiency_scores': []},
            'lifecycle_value_predictor': {'predictions': []},
            'performance_by_length': {'length_categories': {}},
            'summary': {}
        }


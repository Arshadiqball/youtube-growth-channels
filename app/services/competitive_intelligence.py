"""Competitive Intelligence Engine for competitive analysis and benchmarking."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class CompetitiveIntelligence:
    """Comprehensive competitive intelligence engine."""
    
    BASE_RPM = 2.5
    BASE_RPM_SHORTS = 0.05
    
    # Industry benchmarks (based on public data)
    INDUSTRY_BENCHMARKS = {
        'revenue_per_1000_views': 1.75,  # Average RPM across all niches
        'engagement_rate': 3.5,  # Average engagement rate %
        'views_per_subscriber': 15,  # Average views per subscriber
        'upload_frequency_per_month': 8,  # Average uploads per month
        'revenue_per_subscriber_monthly': 0.15,  # Average monthly revenue per subscriber
        'viral_video_percentage': 5,  # Top 5% of videos are "viral"
        'content_diversity_score': 65,  # Average content diversity
        'channel_stability': 60,  # Average stability score
    }
    
    # Niche-specific benchmarks (multipliers)
    NICHE_BENCHMARKS = {
        'finance': {'rpm_multiplier': 1.4, 'engagement_multiplier': 1.2, 'growth_multiplier': 1.3},
        'tech': {'rpm_multiplier': 1.2, 'engagement_multiplier': 1.1, 'growth_multiplier': 1.2},
        'gaming': {'rpm_multiplier': 0.8, 'engagement_multiplier': 1.5, 'growth_multiplier': 0.9},
        'education': {'rpm_multiplier': 1.1, 'engagement_multiplier': 1.0, 'growth_multiplier': 1.1},
        'entertainment': {'rpm_multiplier': 0.9, 'engagement_multiplier': 1.3, 'growth_multiplier': 1.0},
        'lifestyle': {'rpm_multiplier': 1.0, 'engagement_multiplier': 1.1, 'growth_multiplier': 1.0},
        'default': {'rpm_multiplier': 1.0, 'engagement_multiplier': 1.0, 'growth_multiplier': 1.0}
    }
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Dict[str, Any]):
        """
        Initialize Competitive Intelligence Engine.
        
        Args:
            videos: List of video dictionaries with view_count, like_count, comment_count, 
                   published_at, duration_seconds, is_short, etc.
            channel_info: Channel information including subscriber_count, view_count, etc.
        """
        self.videos = videos
        self.channel_info = channel_info
        self.subscriber_count = channel_info.get('subscriber_count', 0) or 0
        self.total_channel_views = channel_info.get('view_count', 0) or 0
        
        # Infer niche from content (simple keyword-based)
        self.channel_niche = self._infer_niche()
        
    def calculate_competitive_intelligence(self) -> Dict[str, Any]:
        """Calculate comprehensive competitive intelligence."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            revenue_benchmark = self._calculate_revenue_benchmark()
            revenue_gap_analysis = self._calculate_revenue_gap_analysis()
            market_position = self._calculate_market_position()
            niche_dominance = self._calculate_niche_dominance()
            strategic_advantage = self._calculate_strategic_advantage()
            growth_comparison = self._calculate_growth_comparison()
            engagement_benchmark = self._calculate_engagement_benchmark()
            upload_strategy_comparison = self._calculate_upload_strategy_comparison()
            topic_overlap = self._calculate_topic_overlap()
            competitive_threat = self._calculate_competitive_threat()
            
            return {
                'revenue_benchmark': revenue_benchmark,
                'revenue_gap_analysis': revenue_gap_analysis,
                'market_position_score': market_position,
                'niche_dominance_indicator': niche_dominance,
                'strategic_advantage_index': strategic_advantage,
                'growth_comparison': growth_comparison,
                'engagement_benchmark': engagement_benchmark,
                'upload_strategy_comparison': upload_strategy_comparison,
                'topic_overlap_analysis': topic_overlap,
                'competitive_threat_level': competitive_threat,
                'summary': {
                    'total_videos': len(self.videos),
                    'subscriber_count': self.subscriber_count,
                    'inferred_niche': self.channel_niche,
                    'market_position': market_position.get('position', 'Unknown')
                }
            }
            
        except Exception as e:
            logger.error("Error calculating competitive intelligence", error=str(e))
            return self._empty_response()
    
    def _infer_niche(self) -> str:
        """Infer channel niche from video titles and content."""
        if not self.videos:
            return 'default'
        
        # Simple keyword-based niche detection
        niche_keywords = {
            'finance': ['money', 'invest', 'stock', 'crypto', 'trading', 'finance', 'wealth', 'business'],
            'tech': ['tech', 'technology', 'software', 'app', 'code', 'programming', 'ai', 'gadget'],
            'gaming': ['game', 'gaming', 'play', 'gamer', 'stream', 'esports', 'console'],
            'education': ['learn', 'tutorial', 'how to', 'course', 'education', 'study', 'teach'],
            'entertainment': ['funny', 'comedy', 'prank', 'challenge', 'react', 'entertainment'],
            'lifestyle': ['lifestyle', 'vlog', 'daily', 'routine', 'life', 'day in the life']
        }
        
        title_text = ' '.join([(v.get('title', '') or '').lower() for v in self.videos[:50]])
        
        niche_scores = {}
        for niche, keywords in niche_keywords.items():
            score = sum(1 for keyword in keywords if keyword in title_text)
            niche_scores[niche] = score
        
        if niche_scores:
            return max(niche_scores.items(), key=lambda x: x[1])[0]
        
        return 'default'
    
    def _calculate_revenue_benchmark(self) -> Dict[str, Any]:
        """Calculate revenue benchmark vs competitors."""
        if not self.videos:
            return {'benchmark_performance': 'Insufficient Data'}
        
        # Calculate channel metrics
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            total_revenue += (monetized_views / 1000) * rpm
        
        # Calculate benchmarks
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            monthly_revenue = (total_revenue / channel_age_days) * 30
            monthly_uploads = (len(self.videos) / channel_age_days) * 30
        else:
            monthly_revenue = total_revenue / 12
            monthly_uploads = len(self.videos) / 12
        
        # Industry benchmark (adjusted for niche)
        niche_benchmark = self.NICHE_BENCHMARKS.get(self.channel_niche, self.NICHE_BENCHMARKS['default'])
        benchmark_rpm = self.INDUSTRY_BENCHMARKS['revenue_per_1000_views'] * niche_benchmark['rpm_multiplier']
        benchmark_monthly_revenue = (total_views / channel_age_days * 30 / 1000 * benchmark_rpm) if channel_age_days > 0 else (total_views / 12 / 1000 * benchmark_rpm)
        
        # Performance vs benchmark
        performance_ratio = (monthly_revenue / benchmark_monthly_revenue * 100) if benchmark_monthly_revenue > 0 else 0
        
        return {
            'channel_monthly_revenue': round(monthly_revenue, 2),
            'benchmark_monthly_revenue': round(benchmark_monthly_revenue, 2),
            'performance_percentage': round(performance_ratio, 1),
            'performance_level': 'Above Average' if performance_ratio >= 120 else \
                               'Average' if performance_ratio >= 80 else \
                               'Below Average' if performance_ratio >= 50 else 'Significantly Below',
            'rpm_vs_benchmark': round(self.BASE_RPM / benchmark_rpm * 100, 1),
            'currency': 'USD'
        }
    
    def _calculate_revenue_gap_analysis(self) -> Dict[str, Any]:
        """Calculate competitive revenue gap analysis."""
        if not self.videos:
            return {'gap_percentage': 0}
        
        # Calculate current revenue
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            total_revenue += (monetized_views / 1000) * rpm
        
        # Calculate potential revenue (top 25% of channels in niche)
        niche_benchmark = self.NICHE_BENCHMARKS.get(self.channel_niche, self.NICHE_BENCHMARKS['default'])
        top_25_rpm = self.INDUSTRY_BENCHMARKS['revenue_per_1000_views'] * niche_benchmark['rpm_multiplier'] * 1.5
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        potential_revenue = (total_views * 0.70 / 1000) * top_25_rpm
        
        # Calculate gap
        revenue_gap = potential_revenue - total_revenue
        gap_percentage = (revenue_gap / potential_revenue * 100) if potential_revenue > 0 else 0
        
        return {
            'current_revenue': round(total_revenue, 2),
            'potential_revenue': round(potential_revenue, 2),
            'revenue_gap': round(revenue_gap, 2),
            'gap_percentage': round(gap_percentage, 1),
            'gap_level': 'Large Gap' if gap_percentage >= 40 else \
                        'Moderate Gap' if gap_percentage >= 20 else \
                        'Small Gap' if gap_percentage >= 10 else 'Minimal Gap',
            'currency': 'USD'
        }
    
    def _calculate_market_position(self) -> Dict[str, Any]:
        """Calculate market position score."""
        if not self.videos or self.subscriber_count == 0:
            return {'score': 0, 'position': 'Unknown'}
        
        # Factors:
        # 1. Subscriber count percentile (30%)
        # 2. Revenue performance (30%)
        # 3. Engagement rate (20%)
        # 4. Upload consistency (20%)
        
        # Subscriber percentile (estimate based on typical distribution)
        if self.subscriber_count >= 1000000:
            sub_score = 100
        elif self.subscriber_count >= 500000:
            sub_score = 80
        elif self.subscriber_count >= 100000:
            sub_score = 60
        elif self.subscriber_count >= 50000:
            sub_score = 40
        elif self.subscriber_count >= 10000:
            sub_score = 25
        else:
            sub_score = 10
        
        # Revenue performance
        revenue_benchmark = self._calculate_revenue_benchmark()
        revenue_perf = revenue_benchmark.get('performance_percentage', 0)
        revenue_score = min(100, revenue_perf)
        
        # Engagement rate
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_engagement = sum(
            (v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)
            for v in self.videos
        )
        engagement_rate = (total_engagement / total_views * 100) if total_views > 0 else 0
        benchmark_engagement = self.INDUSTRY_BENCHMARKS['engagement_rate']
        engagement_score = min(100, (engagement_rate / benchmark_engagement) * 100)
        
        # Upload consistency
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            uploads_per_month = (len(self.videos) / channel_age_days) * 30
            benchmark_uploads = self.INDUSTRY_BENCHMARKS['upload_frequency_per_month']
            upload_score = min(100, (uploads_per_month / benchmark_uploads) * 100)
        else:
            upload_score = 50
        
        # Weighted score
        market_position_score = (
            sub_score * 0.30 +
            revenue_score * 0.30 +
            engagement_score * 0.20 +
            upload_score * 0.20
        )
        
        # Position classification
        if market_position_score >= 80:
            position = 'Market Leader'
        elif market_position_score >= 60:
            position = 'Strong Competitor'
        elif market_position_score >= 40:
            position = 'Established Player'
        elif market_position_score >= 20:
            position = 'Emerging Channel'
        else:
            position = 'New Entrant'
        
        return {
            'score': round(market_position_score, 1),
            'position': position,
            'components': {
                'subscriber_score': round(sub_score, 1),
                'revenue_score': round(revenue_score, 1),
                'engagement_score': round(engagement_score, 1),
                'upload_score': round(upload_score, 1)
            }
        }
    
    def _calculate_niche_dominance(self) -> Dict[str, Any]:
        """Calculate niche dominance indicator."""
        if not self.videos:
            return {'indicator': 0, 'level': 'Insufficient Data'}
        
        # Factors:
        # 1. Content consistency in niche (40%)
        # 2. Performance vs niche average (30%)
        # 3. Engagement vs niche average (30%)
        
        # Content consistency (from title analysis)
        title_words = defaultdict(int)
        for v in self.videos:
            title = (v.get('title', '') or '').lower()
            words = title.split()[:5]
            for word in words:
                if len(word) > 3:
                    title_words[word] += 1
        
        if title_words:
            top_word_count = max(title_words.values())
            total_word_usage = sum(title_words.values())
            consistency_ratio = (top_word_count / total_word_usage) if total_word_usage > 0 else 0
            consistency_score = min(100, consistency_ratio * 200)  # Higher = more consistent
        else:
            consistency_score = 50
        
        # Performance vs niche
        revenue_benchmark = self._calculate_revenue_benchmark()
        performance_percentage = revenue_benchmark.get('performance_percentage', 100)
        performance_score = min(100, performance_percentage)
        
        # Engagement vs niche
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_engagement = sum(
            (v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)
            for v in self.videos
        )
        engagement_rate = (total_engagement / total_views * 100) if total_views > 0 else 0
        niche_benchmark = self.NICHE_BENCHMARKS.get(self.channel_niche, self.NICHE_BENCHMARKS['default'])
        benchmark_engagement = self.INDUSTRY_BENCHMARKS['engagement_rate'] * niche_benchmark['engagement_multiplier']
        engagement_score = min(100, (engagement_rate / benchmark_engagement) * 100) if benchmark_engagement > 0 else 50
        
        # Dominance indicator
        dominance_indicator = (
            consistency_score * 0.40 +
            performance_score * 0.30 +
            engagement_score * 0.30
        )
        
        return {
            'indicator': round(dominance_indicator, 1),
            'level': 'Dominant' if dominance_indicator >= 80 else \
                    'Strong' if dominance_indicator >= 60 else \
                    'Moderate' if dominance_indicator >= 40 else \
                    'Weak' if dominance_indicator >= 20 else 'Very Weak',
            'niche': self.channel_niche,
            'components': {
                'content_consistency': round(consistency_score, 1),
                'performance_score': round(performance_score, 1),
                'engagement_score': round(engagement_score, 1)
            }
        }
    
    def _calculate_strategic_advantage(self) -> Dict[str, Any]:
        """Calculate strategic advantage index."""
        if not self.videos:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        # Factors:
        # 1. Unique content angle (30%)
        # 2. Engagement quality (25%)
        # 3. Upload consistency (25%)
        # 4. Revenue efficiency (20%)
        
        # Unique content angle (based on title diversity)
        title_words = defaultdict(int)
        for v in self.videos:
            title = (v.get('title', '') or '').lower()
            words = title.split()[:5]
            for word in words:
                if len(word) > 3:
                    title_words[word] += 1
        
        unique_words = len(title_words)
        diversity_score = min(100, unique_words * 2)  # More unique words = more diverse
        
        # Engagement quality
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_engagement = sum(
            (v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)
            for v in self.videos
        )
        engagement_rate = (total_engagement / total_views * 100) if total_views > 0 else 0
        benchmark_engagement = self.INDUSTRY_BENCHMARKS['engagement_rate']
        engagement_quality_score = min(100, (engagement_rate / benchmark_engagement) * 100)
        
        # Upload consistency
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            uploads_per_month = (len(self.videos) / channel_age_days) * 30
            benchmark_uploads = self.INDUSTRY_BENCHMARKS['upload_frequency_per_month']
            consistency_score = min(100, (uploads_per_month / benchmark_uploads) * 100)
        else:
            consistency_score = 50
        
        # Revenue efficiency
        total_revenue = 0
        for v in self.videos:
            views = v.get('view_count', 0) or 0
            is_short = bool(v.get('is_short', False) or (v.get('is_short', 0) == 1))
            monetization_rate = 0.70
            monetized_views = views * monetization_rate
            rpm = self.BASE_RPM_SHORTS if is_short else self.BASE_RPM
            total_revenue += (monetized_views / 1000) * rpm
        
        if self.subscriber_count > 0:
            revenue_per_sub = total_revenue / self.subscriber_count
            benchmark_revenue_per_sub = self.INDUSTRY_BENCHMARKS['revenue_per_subscriber_monthly']
            efficiency_score = min(100, (revenue_per_sub / benchmark_revenue_per_sub) * 100) if benchmark_revenue_per_sub > 0 else 50
        else:
            efficiency_score = 50
        
        # Strategic advantage index
        advantage_index = (
            diversity_score * 0.30 +
            engagement_quality_score * 0.25 +
            consistency_score * 0.25 +
            efficiency_score * 0.20
        )
        
        return {
            'index': round(advantage_index, 1),
            'level': 'High Advantage' if advantage_index >= 75 else \
                    'Moderate Advantage' if advantage_index >= 55 else \
                    'Low Advantage' if advantage_index >= 35 else 'Minimal Advantage',
            'components': {
                'content_diversity': round(diversity_score, 1),
                'engagement_quality': round(engagement_quality_score, 1),
                'upload_consistency': round(consistency_score, 1),
                'revenue_efficiency': round(efficiency_score, 1)
            }
        }
    
    def _calculate_growth_comparison(self) -> Dict[str, Any]:
        """Calculate competitive growth comparison."""
        if len(self.videos) < 6:
            return {'comparison': 'Insufficient Data'}
        
        # Compare recent vs older performance
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min)
        
        if len(sorted_videos) < 6:
            return {'comparison': 'Insufficient Data'}
        
        # Divide into periods
        period_size = len(sorted_videos) // 3
        period1 = sorted_videos[:period_size]
        period2 = sorted_videos[period_size:period_size*2]
        period3 = sorted_videos[period_size*2:]
        
        def calculate_period_views(period_videos):
            return sum(v.get('view_count', 0) or 0 for v in period_videos)
        
        views1 = calculate_period_views(period1)
        views2 = calculate_period_views(period2)
        views3 = calculate_period_views(period3)
        
        # Calculate growth rates
        if views1 > 0:
            growth_1_to_2 = ((views2 - views1) / views1) * 100
        else:
            growth_1_to_2 = 0
        
        if views2 > 0:
            growth_2_to_3 = ((views3 - views2) / views2) * 100
        else:
            growth_2_to_3 = 0
        
        avg_growth = (growth_1_to_2 + growth_2_to_3) / 2
        
        # Industry average growth (estimated)
        industry_avg_growth = 5.0  # 5% average monthly growth
        
        # Comparison
        if avg_growth >= industry_avg_growth * 2:
            comparison = 'Significantly Above Average'
            performance_level = 'Excellent'
        elif avg_growth >= industry_avg_growth * 1.5:
            comparison = 'Above Average'
            performance_level = 'Good'
        elif avg_growth >= industry_avg_growth:
            comparison = 'Average'
            performance_level = 'Average'
        elif avg_growth >= industry_avg_growth * 0.5:
            comparison = 'Below Average'
            performance_level = 'Below Average'
        else:
            comparison = 'Significantly Below Average'
            performance_level = 'Poor'
        
        return {
            'comparison': comparison,
            'performance_level': performance_level,
            'channel_growth_rate': round(avg_growth, 2),
            'industry_average_growth': industry_avg_growth,
            'growth_difference': round(avg_growth - industry_avg_growth, 2),
            'period1_views': views1,
            'period2_views': views2,
            'period3_views': views3
        }
    
    def _calculate_engagement_benchmark(self) -> Dict[str, Any]:
        """Calculate engagement benchmark comparison."""
        if not self.videos:
            return {'benchmark_performance': 'Insufficient Data'}
        
        # Calculate channel engagement
        total_views = sum(v.get('view_count', 0) or 0 for v in self.videos)
        total_engagement = sum(
            (v.get('like_count', 0) or 0) + (v.get('comment_count', 0) or 0)
            for v in self.videos
        )
        engagement_rate = (total_engagement / total_views * 100) if total_views > 0 else 0
        
        # Industry benchmark (adjusted for niche)
        niche_benchmark = self.NICHE_BENCHMARKS.get(self.channel_niche, self.NICHE_BENCHMARKS['default'])
        benchmark_engagement = self.INDUSTRY_BENCHMARKS['engagement_rate'] * niche_benchmark['engagement_multiplier']
        
        # Performance vs benchmark
        performance_ratio = (engagement_rate / benchmark_engagement * 100) if benchmark_engagement > 0 else 0
        
        return {
            'channel_engagement_rate': round(engagement_rate, 2),
            'benchmark_engagement_rate': round(benchmark_engagement, 2),
            'performance_percentage': round(performance_ratio, 1),
            'performance_level': 'Above Average' if performance_ratio >= 120 else \
                               'Average' if performance_ratio >= 80 else \
                               'Below Average' if performance_ratio >= 50 else 'Significantly Below',
            'total_views': total_views,
            'total_engagement': total_engagement
        }
    
    def _calculate_upload_strategy_comparison(self) -> Dict[str, Any]:
        """Calculate upload strategy comparison."""
        if not self.videos:
            return {'comparison': 'Insufficient Data'}
        
        # Calculate channel metrics
        channel_age_days = self._calculate_channel_age()
        if channel_age_days > 0:
            uploads_per_month = (len(self.videos) / channel_age_days) * 30
        else:
            uploads_per_month = len(self.videos) / 12
        
        # Calculate consistency
        videos_with_dates = [v for v in self.videos if v.get('published_at')]
        if len(videos_with_dates) >= 2:
            sorted_videos = sorted(videos_with_dates,
                                  key=lambda x: self._parse_date(x.get('published_at')) or datetime.min)
            gaps = []
            for i in range(1, len(sorted_videos)):
                date1 = self._parse_date(sorted_videos[i-1].get('published_at'))
                date2 = self._parse_date(sorted_videos[i].get('published_at'))
                if date1 and date2:
                    gap_days = (date2 - date1).days
                    if gap_days > 0:
                        gaps.append(gap_days)
            
            if gaps:
                avg_gap = statistics.mean(gaps)
                gap_std = statistics.stdev(gaps) if len(gaps) > 1 else 0
                consistency_score = 100 - min(100, (gap_std / avg_gap * 100) if avg_gap > 0 else 0)
            else:
                consistency_score = 50
        else:
            consistency_score = 50
        
        # Industry benchmarks
        benchmark_uploads = self.INDUSTRY_BENCHMARKS['upload_frequency_per_month']
        benchmark_consistency = 70  # Industry average consistency
        
        # Comparison
        upload_performance = (uploads_per_month / benchmark_uploads * 100) if benchmark_uploads > 0 else 0
        consistency_performance = (consistency_score / benchmark_consistency * 100) if benchmark_consistency > 0 else 0
        
        overall_performance = (upload_performance + consistency_performance) / 2
        
        if overall_performance >= 120:
            strategy_level = 'Superior Strategy'
        elif overall_performance >= 100:
            strategy_level = 'Above Average Strategy'
        elif overall_performance >= 80:
            strategy_level = 'Average Strategy'
        elif overall_performance >= 60:
            strategy_level = 'Below Average Strategy'
        else:
            strategy_level = 'Poor Strategy'
        
        return {
            'strategy_level': strategy_level,
            'uploads_per_month': round(uploads_per_month, 1),
            'benchmark_uploads_per_month': benchmark_uploads,
            'consistency_score': round(consistency_score, 1),
            'benchmark_consistency': benchmark_consistency,
            'upload_performance': round(upload_performance, 1),
            'consistency_performance': round(consistency_performance, 1),
            'overall_performance': round(overall_performance, 1)
        }
    
    def _calculate_topic_overlap(self) -> Dict[str, Any]:
        """Calculate topic overlap analysis."""
        if not self.videos:
            return {'overlap_score': 0}
        
        # Analyze title patterns to identify topics
        topic_keywords = defaultdict(int)
        
        # Common topic keywords (industry-wide)
        common_topics = {
            'tutorial': ['how to', 'tutorial', 'learn', 'guide', 'step'],
            'review': ['review', 'test', 'unboxing', 'comparison'],
            'entertainment': ['funny', 'prank', 'challenge', 'react'],
            'news': ['news', 'update', 'latest', 'breaking'],
            'lifestyle': ['day in', 'routine', 'vlog', 'lifestyle']
        }
        
        for v in self.videos:
            title = (v.get('title', '') or '').lower()
            for topic, keywords in common_topics.items():
                if any(keyword in title for keyword in keywords):
                    topic_keywords[topic] += 1
        
        # Calculate topic distribution
        total_topic_videos = sum(topic_keywords.values())
        if total_topic_videos > 0:
            topic_distribution = {topic: (count / total_topic_videos * 100) 
                                for topic, count in topic_keywords.items()}
        else:
            topic_distribution = {}
        
        # Overlap score (higher = more overlap with common topics)
        # Channels with high overlap may face more competition
        if topic_distribution:
            max_topic_share = max(topic_distribution.values())
            overlap_score = min(100, max_topic_share * 2)  # Higher concentration = higher overlap
        else:
            overlap_score = 0
        
        return {
            'overlap_score': round(overlap_score, 1),
            'overlap_level': 'High Overlap' if overlap_score >= 60 else \
                           'Moderate Overlap' if overlap_score >= 40 else \
                           'Low Overlap' if overlap_score >= 20 else 'Minimal Overlap',
            'topic_distribution': {k: round(v, 1) for k, v in topic_distribution.items()},
            'primary_topic': max(topic_distribution.items(), key=lambda x: x[1])[0] if topic_distribution else 'Unknown',
            'recommendations': [
                'Differentiate content to reduce competition',
                'Find unique angles within popular topics',
                'Explore less saturated topic areas'
            ] if overlap_score >= 50 else [
                'Maintain unique content positioning',
                'Continue exploring differentiated topics'
            ]
        }
    
    def _calculate_competitive_threat(self) -> Dict[str, Any]:
        """Calculate competitive threat level score."""
        if not self.videos:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Factors:
        # 1. Market position (30%)
        # 2. Topic overlap (25%)
        # 3. Growth rate vs industry (25%)
        # 4. Engagement vs competitors (20%)
        
        market_position = self._calculate_market_position()
        position_score = market_position.get('score', 0)
        # Lower position = higher threat
        position_threat = 100 - position_score
        
        topic_overlap = self._calculate_topic_overlap()
        overlap_score = topic_overlap.get('overlap_score', 0)
        # Higher overlap = higher threat
        
        growth_comparison = self._calculate_growth_comparison()
        growth_rate = growth_comparison.get('channel_growth_rate', 0)
        industry_avg = growth_comparison.get('industry_average_growth', 5.0)
        if growth_rate < industry_avg:
            growth_threat = min(100, ((industry_avg - growth_rate) / industry_avg) * 100)
        else:
            growth_threat = 0
        
        engagement_benchmark = self._calculate_engagement_benchmark()
        engagement_perf = engagement_benchmark.get('performance_percentage', 100)
        if engagement_perf < 100:
            engagement_threat = min(100, 100 - engagement_perf)
        else:
            engagement_threat = 0
        
        # Threat score
        threat_score = (
            position_threat * 0.30 +
            overlap_score * 0.25 +
            growth_threat * 0.25 +
            engagement_threat * 0.20
        )
        
        return {
            'score': round(threat_score, 1),
            'level': 'High Threat' if threat_score >= 70 else \
                    'Moderate Threat' if threat_score >= 50 else \
                    'Low Threat' if threat_score >= 30 else 'Minimal Threat',
            'components': {
                'position_threat': round(position_threat, 1),
                'overlap_threat': round(overlap_score, 1),
                'growth_threat': round(growth_threat, 1),
                'engagement_threat': round(engagement_threat, 1)
            },
            'recommendations': [
                'Strengthen market position',
                'Differentiate content strategy',
                'Improve growth rate',
                'Enhance engagement rates'
            ] if threat_score >= 50 else [
                'Monitor competitive landscape',
                'Maintain current advantages'
            ]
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
            'revenue_benchmark': {'benchmark_performance': 'Insufficient Data'},
            'revenue_gap_analysis': {'gap_percentage': 0},
            'market_position_score': {'score': 0},
            'niche_dominance_indicator': {'indicator': 0},
            'strategic_advantage_index': {'index': 0},
            'growth_comparison': {'comparison': 'Insufficient Data'},
            'engagement_benchmark': {'benchmark_performance': 'Insufficient Data'},
            'upload_strategy_comparison': {'comparison': 'Insufficient Data'},
            'topic_overlap_analysis': {'overlap_score': 0},
            'competitive_threat_level': {'score': 0},
            'summary': {}
        }


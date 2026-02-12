"""Report generation with charts and visualizations."""
import os
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend
import matplotlib.pyplot as plt
import seaborn as sns
from typing import Dict, Any, List
from datetime import datetime
from app.utils.logging import get_logger

logger = get_logger(__name__)

# Set style
sns.set_style("whitegrid")
plt.rcParams['figure.figsize'] = (12, 8)


class ReportGenerator:
    """Generate visual reports and charts."""
    
    def __init__(
        self,
        channel_info: Dict[str, Any],
        videos: List[Dict[str, Any]],
        timing_analysis: Dict[str, Any],
        frequency_analysis: Dict[str, Any],
        metadata_analysis: Dict[str, Any],
        topic_clusters: List[Dict[str, Any]],
        engagement_analysis: Dict[str, Any],
        shorts_long_comparison: Dict[str, Any],
        thumbnail_analysis: Dict[str, Any],
        ranking_signals: Dict[str, Any],
        strategy_blueprint: Dict[str, Any],
    ):
        self.channel_info = channel_info
        self.videos = videos
        self.timing = timing_analysis
        self.frequency = frequency_analysis
        self.metadata = metadata_analysis
        self.topics = topic_clusters
        self.engagement = engagement_analysis
        self.shorts_long = shorts_long_comparison
        self.thumbnails = thumbnail_analysis
        self.ranking = ranking_signals
        self.strategy = strategy_blueprint
        
        # Create reports directory
        self.reports_dir = "reports/charts"
        os.makedirs(self.reports_dir, exist_ok=True)
    
    def generate_charts(self) -> Dict[str, str]:
        """Generate all charts and return file paths."""
        charts = {}
        
        try:
            charts['upload_timing_heatmap'] = self._generate_timing_heatmap()
            charts['publishing_frequency'] = self._generate_frequency_chart()
            charts['topic_clusters'] = self._generate_topic_clusters_chart()
            charts['engagement_analysis'] = self._generate_engagement_chart()
            charts['shorts_vs_long'] = self._generate_shorts_long_chart()
        except Exception as e:
            logger.error("Failed to generate charts", error=str(e))
        
        return charts
    
    def _generate_timing_heatmap(self) -> str:
        """Generate upload timing heatmap."""
        try:
            heatmap_data = self.timing.get('day_hour_heatmap', {})
            if not heatmap_data:
                return ""
            
            # Prepare data
            days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            hours = [str(h) for h in range(24)]
            
            matrix = []
            for day in days:
                row = [heatmap_data.get(day, {}).get(hour, 0) for hour in hours]
                matrix.append(row)
            
            # Create heatmap
            fig, ax = plt.subplots(figsize=(14, 8))
            sns.heatmap(
                matrix,
                xticklabels=[f"{h}:00" for h in range(24)],
                yticklabels=days,
                annot=False,
                fmt='d',
                cmap='YlOrRd',
                cbar_kws={'label': 'Upload Count'}
            )
            ax.set_title('Upload Timing Heatmap: Day of Week vs Hour', fontsize=16, pad=20)
            ax.set_xlabel('Hour of Day (UTC)', fontsize=12)
            ax.set_ylabel('Day of Week', fontsize=12)
            plt.tight_layout()
            
            filename = f"{self.reports_dir}/timing_heatmap_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
            plt.savefig(filename, dpi=150, bbox_inches='tight')
            plt.close()
            
            return filename
        except Exception as e:
            logger.error("Failed to generate timing heatmap", error=str(e))
            return ""
    
    def _generate_frequency_chart(self) -> str:
        """Generate publishing frequency chart."""
        try:
            fig, ax = plt.subplots(figsize=(12, 6))
            
            avg_per_week = self.frequency.get('avg_uploads_per_week', 0)
            consistency = self.frequency.get('upload_consistency_score', 0)
            
            # Bar chart
            categories = ['Avg Uploads/Week', 'Consistency Score']
            values = [avg_per_week, consistency * 10]  # Scale consistency to 0-10
            
            bars = ax.bar(categories, values, color=['#3498db', '#2ecc71'])
            ax.set_ylabel('Value', fontsize=12)
            ax.set_title('Publishing Frequency Analysis', fontsize=16, pad=20)
            ax.set_ylim(0, max(values) * 1.2 if values else 10)
            
            # Add value labels on bars
            for bar in bars:
                height = bar.get_height()
                ax.text(bar.get_x() + bar.get_width()/2., height,
                       f'{height:.2f}',
                       ha='center', va='bottom')
            
            plt.tight_layout()
            
            filename = f"{self.reports_dir}/frequency_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
            plt.savefig(filename, dpi=150, bbox_inches='tight')
            plt.close()
            
            return filename
        except Exception as e:
            logger.error("Failed to generate frequency chart", error=str(e))
            return ""
    
    def _generate_topic_clusters_chart(self) -> str:
        """Generate topic clusters visualization."""
        try:
            if not self.topics:
                return ""
            
            fig, ax = plt.subplots(figsize=(12, 8))
            
            cluster_ids = [f"Cluster {c['cluster_id']}" for c in self.topics]
            avg_views = [c['avg_views'] for c in self.topics]
            
            bars = ax.barh(cluster_ids, avg_views, color=sns.color_palette("husl", len(cluster_ids)))
            ax.set_xlabel('Average Views', fontsize=12)
            ax.set_title('Topic Clusters Performance', fontsize=16, pad=20)
            
            # Add value labels
            for i, (bar, views) in enumerate(zip(bars, avg_views)):
                ax.text(views, bar.get_y() + bar.get_height()/2,
                       f'{views:,.0f}',
                       ha='left', va='center', fontweight='bold')
            
            plt.tight_layout()
            
            filename = f"{self.reports_dir}/topics_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
            plt.savefig(filename, dpi=150, bbox_inches='tight')
            plt.close()
            
            return filename
        except Exception as e:
            logger.error("Failed to generate topic clusters chart", error=str(e))
            return ""
    
    def _generate_engagement_chart(self) -> str:
        """Generate engagement analysis chart."""
        try:
            fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 6))
            
            # Like and comment rates
            like_rate = self.engagement.get('avg_like_rate', 0) * 100
            comment_rate = self.engagement.get('avg_comment_rate', 0) * 100
            
            ax1.bar(['Like Rate', 'Comment Rate'], [like_rate, comment_rate], 
                   color=['#e74c3c', '#3498db'])
            ax1.set_ylabel('Rate (%)', fontsize=12)
            ax1.set_title('Engagement Rates', fontsize=14)
            ax1.set_ylim(0, max(like_rate, comment_rate) * 1.2 if max(like_rate, comment_rate) > 0 else 5)
            
            # Question and CTA frequency
            question_freq = self.engagement.get('question_in_title_frequency', 0) * 100
            cta_freq = self.engagement.get('cta_phrases_frequency', 0) * 100
            
            ax2.bar(['Questions in Titles', 'CTA Phrases'], [question_freq, cta_freq],
                   color=['#f39c12', '#9b59b6'])
            ax2.set_ylabel('Frequency (%)', fontsize=12)
            ax2.set_title('Engagement Tactics Usage', fontsize=14)
            ax2.set_ylim(0, max(question_freq, cta_freq) * 1.2 if max(question_freq, cta_freq) > 0 else 100)
            
            plt.suptitle('Engagement Analysis', fontsize=16, y=1.02)
            plt.tight_layout()
            
            filename = f"{self.reports_dir}/engagement_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
            plt.savefig(filename, dpi=150, bbox_inches='tight')
            plt.close()
            
            return filename
        except Exception as e:
            logger.error("Failed to generate engagement chart", error=str(e))
            return ""
    
    def _generate_shorts_long_chart(self) -> str:
        """Generate Shorts vs Long-form comparison chart."""
        try:
            fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 6))
            
            # View efficiency
            shorts_eff = self.shorts_long.get('shorts_view_efficiency', 0)
            long_eff = self.shorts_long.get('long_view_efficiency', 0)
            
            ax1.bar(['Shorts', 'Long-form'], [shorts_eff, long_eff],
                   color=['#e74c3c', '#3498db'])
            ax1.set_ylabel('Views per Minute', fontsize=12)
            ax1.set_title('View Efficiency', fontsize=14)
            
            # Average views
            shorts_views = self.shorts_long.get('shorts_avg_views', 0)
            long_views = self.shorts_long.get('long_avg_views', 0)
            
            ax2.bar(['Shorts', 'Long-form'], [shorts_views, long_views],
                   color=['#e74c3c', '#3498db'])
            ax2.set_ylabel('Average Views', fontsize=12)
            ax2.set_title('Average Views', fontsize=14)
            
            plt.suptitle('Shorts vs Long-form Comparison', fontsize=16, y=1.02)
            plt.tight_layout()
            
            filename = f"{self.reports_dir}/shorts_long_{datetime.now().strftime('%Y%m%d_%H%M%S')}.png"
            plt.savefig(filename, dpi=150, bbox_inches='tight')
            plt.close()
            
            return filename
        except Exception as e:
            logger.error("Failed to generate shorts/long chart", error=str(e))
            return ""


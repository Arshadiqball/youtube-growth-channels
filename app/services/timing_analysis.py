"""Upload timing intelligence analysis."""
import pandas as pd
import numpy as np
from typing import List, Dict, Any
from datetime import datetime
from collections import defaultdict
import pytz
from app.utils.logging import get_logger

logger = get_logger(__name__)


class TimingAnalysis:
    """Analyze upload timing patterns."""
    
    DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
        self.df = self._prepare_dataframe()
    
    def _prepare_dataframe(self) -> pd.DataFrame:
        """Prepare DataFrame from video data."""
        # Pakistan timezone (PKT - UTC+5)
        pkt = pytz.timezone('Asia/Karachi')
        utc = pytz.UTC
        
        data = []
        for video in self.videos:
            try:
                published_at_utc = datetime.fromisoformat(
                    video['published_at'].replace('Z', '+00:00')
                )
                # Ensure UTC timezone
                if published_at_utc.tzinfo is None:
                    published_at_utc = utc.localize(published_at_utc)
                else:
                    published_at_utc = published_at_utc.astimezone(utc)
                
                # Convert to Pakistan time
                published_at_pkt = published_at_utc.astimezone(pkt)
                
                data.append({
                    'video_id': video['id'],
                    'published_at': published_at_utc,
                    'published_at_pkt': published_at_pkt,
                    'day_of_week': published_at_pkt.strftime('%A'),
                    'hour': published_at_pkt.hour,
                    'hour_utc': published_at_utc.hour,
                    'views': video.get('view_count', 0),
                    'is_short': video.get('is_short', 0),
                })
            except Exception as e:
                logger.warning("Failed to parse video date", video_id=video.get('id'), error=str(e))
                continue
        
        return pd.DataFrame(data)
    
    def analyze(self) -> Dict[str, Any]:
        """Perform complete timing analysis."""
        if self.df.empty:
            return self._empty_result()
        
        best_hours_data = self._get_best_hours()
        
        return {
            'best_upload_days': self._get_best_days(),
            'best_upload_hours': [h['pkt'] for h in best_hours_data],  # For backward compatibility
            'best_upload_hours_detailed': best_hours_data,  # Detailed with UTC conversion
            'day_hour_heatmap': self._create_heatmap(),
            'day_hour_heatmap_pkt': self._create_heatmap_pkt(),  # Pakistan time heatmap
            'shorts_timing': self._analyze_shorts_timing(),
            'long_timing': self._analyze_long_timing(),
            'correlation_upload_time_vs_views': self._correlation_analysis(),
            'timezone': 'Asia/Karachi (PKT - UTC+5)',
        }
    
    def _get_best_days(self) -> List[str]:
        """Get best upload days by average views."""
        if self.df.empty:
            return []
        
        day_views = self.df.groupby('day_of_week')['views'].mean().sort_values(ascending=False)
        return day_views.head(3).index.tolist()
    
    def _get_best_hours(self) -> List[str]:
        """Get best upload hours by average views (in Pakistan time)."""
        if self.df.empty:
            return []
        
        hour_views = self.df.groupby('hour')['views'].mean().sort_values(ascending=False)
        best_hours = hour_views.head(3).index.tolist()
        # Return hours in Pakistan time with UTC conversion info
        result = []
        for h in best_hours:
            # Calculate UTC equivalent (PKT is UTC+5)
            utc_hour = (h - 5) % 24
            result.append({
                'pkt': f"{h:02d}:00",
                'utc': f"{utc_hour:02d}:00",
                'hour': h
            })
        return result
    
    def _create_heatmap(self) -> Dict[str, Dict[str, int]]:
        """Create day vs hour heatmap data (UTC)."""
        if self.df.empty:
            return {}
        
        heatmap = defaultdict(lambda: defaultdict(int))
        
        for _, row in self.df.iterrows():
            day = row['day_of_week']
            hour = row['hour_utc']
            heatmap[day][str(hour)] = heatmap[day].get(str(hour), 0) + 1
        
        # Ensure all days and hours are represented
        result = {}
        for day in self.DAYS:
            result[day] = {str(h): heatmap[day].get(str(h), 0) for h in range(24)}
        
        return result
    
    def _create_heatmap_pkt(self) -> Dict[str, Dict[str, int]]:
        """Create day vs hour heatmap data (Pakistan time)."""
        if self.df.empty:
            return {}
        
        heatmap = defaultdict(lambda: defaultdict(int))
        
        for _, row in self.df.iterrows():
            day = row['day_of_week']
            hour = row['hour']  # Already in PKT
            heatmap[day][str(hour)] = heatmap[day].get(str(hour), 0) + 1
        
        # Ensure all days and hours are represented
        result = {}
        for day in self.DAYS:
            result[day] = {str(h): heatmap[day].get(str(h), 0) for h in range(24)}
        
        return result
    
    def _analyze_shorts_timing(self) -> Dict[str, Any]:
        """Analyze Shorts upload timing."""
        shorts_df = self.df[self.df['is_short'] == 1]
        
        if shorts_df.empty:
            return {'best_days': [], 'best_hours': [], 'avg_views': 0}
        
        best_days = shorts_df.groupby('day_of_week')['views'].mean().sort_values(ascending=False).head(3).index.tolist()
        best_hours = shorts_df.groupby('hour')['views'].mean().sort_values(ascending=False).head(3).index.tolist()
        
        return {
            'best_days': best_days,
            'best_hours': [f"{h:02d}:00 PKT" for h in best_hours],
            'best_hours_detailed': [{'pkt': f"{h:02d}:00", 'utc': f"{(h-5)%24:02d}:00", 'hour': h} for h in best_hours],
            'avg_views': float(shorts_df['views'].mean()),
            'total_shorts': len(shorts_df)
        }
    
    def _analyze_long_timing(self) -> Dict[str, Any]:
        """Analyze long-form video upload timing."""
        long_df = self.df[self.df['is_short'] == 0]
        
        if long_df.empty:
            return {'best_days': [], 'best_hours': [], 'avg_views': 0}
        
        best_days = long_df.groupby('day_of_week')['views'].mean().sort_values(ascending=False).head(3).index.tolist()
        best_hours = long_df.groupby('hour')['views'].mean().sort_values(ascending=False).head(3).index.tolist()
        
        return {
            'best_days': best_days,
            'best_hours': [f"{h:02d}:00 PKT" for h in best_hours],
            'best_hours_detailed': [{'pkt': f"{h:02d}:00", 'utc': f"{(h-5)%24:02d}:00", 'hour': h} for h in best_hours],
            'avg_views': float(long_df['views'].mean()),
            'total_long': len(long_df)
        }
    
    def _correlation_analysis(self) -> Dict[str, float]:
        """Analyze correlation between upload time and views."""
        if self.df.empty:
            return {}
        
        # Day correlation
        day_encoded = pd.Categorical(self.df['day_of_week'], categories=self.DAYS).codes
        day_corr = np.corrcoef(day_encoded, self.df['views'])[0, 1]
        
        # Hour correlation
        hour_corr = np.corrcoef(self.df['hour'], self.df['views'])[0, 1]
        
        return {
            'day_of_week': float(day_corr) if not np.isnan(day_corr) else 0.0,
            'hour': float(hour_corr) if not np.isnan(hour_corr) else 0.0,
        }
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'best_upload_days': [],
            'best_upload_hours': [],
            'day_hour_heatmap': {},
            'shorts_timing': {'best_days': [], 'best_hours': [], 'avg_views': 0},
            'long_timing': {'best_days': [], 'best_hours': [], 'avg_views': 0},
            'correlation_upload_time_vs_views': {},
        }


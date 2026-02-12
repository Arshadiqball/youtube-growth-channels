"""Publishing frequency analysis."""
import pandas as pd
import numpy as np
from typing import List, Dict, Any
from datetime import datetime, timedelta
from app.utils.logging import get_logger

logger = get_logger(__name__)


class FrequencyAnalysis:
    """Analyze publishing frequency patterns."""
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
        self.df = self._prepare_dataframe()
    
    def _prepare_dataframe(self) -> pd.DataFrame:
        """Prepare DataFrame from video data."""
        data = []
        for video in self.videos:
            try:
                published_at = datetime.fromisoformat(
                    video['published_at'].replace('Z', '+00:00')
                )
                data.append({
                    'video_id': video['id'],
                    'published_at': published_at,
                    'date': published_at.date(),
                    'views': video.get('view_count', 0),
                })
            except Exception as e:
                logger.warning("Failed to parse video date", video_id=video.get('id'), error=str(e))
                continue
        
        if not data:
            return pd.DataFrame()
        
        df = pd.DataFrame(data)
        df = df.sort_values('published_at')
        return df
    
    def analyze(self) -> Dict[str, Any]:
        """Perform complete frequency analysis."""
        if self.df.empty:
            return self._empty_result()
        
        return {
            'avg_uploads_per_week': self._calculate_weekly_average(),
            'upload_streak_patterns': self._detect_streaks(),
            'growth_phases': self._detect_growth_phases(),
            'upload_consistency_score': self._calculate_consistency(),
        }
    
    def _calculate_weekly_average(self) -> float:
        """Calculate average uploads per week."""
        if self.df.empty:
            return 0.0
        
        # Get date range
        first_date = self.df['published_at'].min()
        last_date = self.df['published_at'].max()
        
        if first_date == last_date:
            return float(len(self.df))
        
        weeks = (last_date - first_date).days / 7.0
        if weeks == 0:
            return float(len(self.df))
        
        return float(len(self.df) / weeks)
    
    def _detect_streaks(self) -> List[Dict[str, Any]]:
        """Detect upload streak patterns."""
        if self.df.empty:
            return []
        
        streaks = []
        current_streak = []
        
        # Group by date
        daily_uploads = self.df.groupby('date').size().reset_index(name='count')
        daily_uploads = daily_uploads.sort_values('date')
        
        for _, row in daily_uploads.iterrows():
            if row['count'] > 0:
                current_streak.append({
                    'date': row['date'].isoformat(),
                    'uploads': int(row['count'])
                })
            else:
                if len(current_streak) >= 3:  # Minimum streak length
                    streaks.append({
                        'start_date': current_streak[0]['date'],
                        'end_date': current_streak[-1]['date'],
                        'length_days': len(current_streak),
                        'total_uploads': sum(s['uploads'] for s in current_streak)
                    })
                current_streak = []
        
        # Add final streak if exists
        if len(current_streak) >= 3:
            streaks.append({
                'start_date': current_streak[0]['date'],
                'end_date': current_streak[-1]['date'],
                'length_days': len(current_streak),
                'total_uploads': sum(s['uploads'] for s in current_streak)
            })
        
        return sorted(streaks, key=lambda x: x['length_days'], reverse=True)[:5]
    
    def _detect_growth_phases(self) -> List[Dict[str, Any]]:
        """Detect growth phases based on upload frequency."""
        if self.df.empty or len(self.df) < 10:
            return []
        
        # Calculate monthly upload counts (remove timezone to avoid warnings)
        self.df['published_at_naive'] = self.df['published_at'].dt.tz_localize(None) if self.df['published_at'].dt.tz else self.df['published_at']
        self.df['year_month'] = self.df['published_at_naive'].dt.to_period('M')
        monthly = self.df.groupby('year_month').size().reset_index(name='count')
        monthly['year_month_str'] = monthly['year_month'].astype(str)
        
        # Detect phases based on upload frequency changes
        phases = []
        if len(monthly) < 2:
            return []
        
        monthly['change'] = monthly['count'].pct_change()
        
        current_phase_start = 0
        for i in range(1, len(monthly)):
            change = monthly.iloc[i]['change']
            
            # Significant change threshold (30%)
            if abs(change) > 0.3:
                phases.append({
                    'start': monthly.iloc[current_phase_start]['year_month_str'],
                    'end': monthly.iloc[i-1]['year_month_str'],
                    'avg_uploads_per_month': float(monthly.iloc[current_phase_start:i]['count'].mean()),
                    'phase_type': 'growth' if change > 0 else 'decline'
                })
                current_phase_start = i
        
        # Add final phase
        phases.append({
            'start': monthly.iloc[current_phase_start]['year_month_str'],
            'end': monthly.iloc[-1]['year_month_str'],
            'avg_uploads_per_month': float(monthly.iloc[current_phase_start:]['count'].mean()),
            'phase_type': 'stable'
        })
        
        return phases
    
    def _calculate_consistency(self) -> float:
        """Calculate upload consistency score (0-1)."""
        if self.df.empty:
            return 0.0
        
        # Calculate coefficient of variation of weekly uploads (remove timezone to avoid warnings)
        if 'published_at_naive' not in self.df.columns:
            self.df['published_at_naive'] = self.df['published_at'].dt.tz_localize(None) if self.df['published_at'].dt.tz else self.df['published_at']
        self.df['week'] = self.df['published_at_naive'].dt.to_period('W')
        weekly = self.df.groupby('week').size()
        
        if len(weekly) < 2:
            return 1.0
        
        mean_weekly = weekly.mean()
        std_weekly = weekly.std()
        
        if mean_weekly == 0:
            return 0.0
        
        cv = std_weekly / mean_weekly
        # Convert to consistency score (lower CV = higher consistency)
        consistency = max(0.0, 1.0 - min(1.0, cv))
        
        return float(consistency)
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'avg_uploads_per_week': 0.0,
            'upload_streak_patterns': [],
            'growth_phases': [],
            'upload_consistency_score': 0.0,
        }


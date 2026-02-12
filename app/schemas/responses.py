"""Response schemas."""
from pydantic import BaseModel
from typing import List, Dict, Optional, Any
from datetime import datetime


class AnalysisJobResponse(BaseModel):
    """Analysis job status response."""
    job_id: str
    status: str
    channel_id: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class UploadTimingAnalysis(BaseModel):
    """Upload timing analysis results."""
    best_upload_days: List[str]
    best_upload_hours: List[str]
    day_hour_heatmap: Dict[str, Dict[str, int]]  # {day: {hour: count}}
    shorts_timing: Dict[str, Any]
    long_timing: Dict[str, Any]
    correlation_upload_time_vs_views: Dict[str, float]


class PublishingFrequencyAnalysis(BaseModel):
    """Publishing frequency analysis."""
    avg_uploads_per_week: float
    upload_streak_patterns: List[Dict[str, Any]]
    growth_phases: List[Dict[str, Any]]
    upload_consistency_score: float


class MetadataAnalysis(BaseModel):
    """Title and metadata analysis."""
    top_ngrams: List[Dict[str, Any]]
    common_keywords: List[str]
    capitalization_patterns: Dict[str, Any]
    hook_styles: Dict[str, int]  # {"How to": count, "Number": count, etc.}
    emoji_usage_frequency: float
    title_length_stats: Dict[str, float]


class TopicCluster(BaseModel):
    """Topic cluster information."""
    cluster_id: int
    topic_keywords: List[str]
    video_count: int
    avg_views: float
    avg_engagement_rate: float
    top_videos: List[str]  # Video IDs


class EngagementAnalysis(BaseModel):
    """Engagement analysis results."""
    avg_like_rate: float
    avg_comment_rate: float
    engagement_velocity: Dict[str, float]
    question_in_title_frequency: float
    cta_phrases_frequency: float
    top_cta_phrases: List[str]


class ShortsLongComparison(BaseModel):
    """Shorts vs Long-form comparison."""
    shorts_view_efficiency: float  # views per minute
    long_view_efficiency: float
    shorts_avg_views: float
    long_avg_views: float
    shorts_avg_engagement_rate: float
    long_avg_engagement_rate: float
    topic_differences: Dict[str, Any]
    timing_differences: Dict[str, Any]


class ThumbnailAnalysis(BaseModel):
    """Thumbnail pattern analysis."""
    dominant_colors: List[str]
    face_presence_rate: float
    text_density_avg: float
    brightness_avg: float
    contrast_avg: float


class RankingSignals(BaseModel):
    """Ranking pattern signals."""
    top_performers_metadata_similarities: Dict[str, Any]
    top_performers_publish_times: List[str]
    overperforming_video_patterns: List[Dict[str, Any]]
    baseline_views: float


class StrategyBlueprint(BaseModel):
    """Replicable strategy blueprint."""
    upload_schedule: Dict[str, Any]
    content_strategy: Dict[str, Any]
    title_formula: str
    thumbnail_guidelines: str
    engagement_tactics: List[str]
    topic_focus: List[str]
    step_by_step_playbook: List[str]


class AnalysisResult(BaseModel):
    """Complete analysis result."""
    channel_id: str
    channel_title: str
    videos_analyzed: int
    analysis_date: datetime
    upload_timing: UploadTimingAnalysis
    publishing_frequency: PublishingFrequencyAnalysis
    metadata: MetadataAnalysis
    topic_clusters: List[TopicCluster]
    engagement: EngagementAnalysis
    shorts_vs_long: ShortsLongComparison
    thumbnails: ThumbnailAnalysis
    ranking_signals: RankingSignals
    strategy_blueprint: StrategyBlueprint
    charts: Dict[str, str]  # Chart file paths


class KeywordAnalysisJobResponse(BaseModel):
    """Keyword analysis job response."""
    job_id: str
    status: str
    base_keyword: str
    region: str
    created_at: datetime
    completed_at: Optional[datetime] = None


class KeywordResult(BaseModel):
    """Individual keyword analysis result."""
    keyword: str
    word_count: int
    is_long_tail: bool
    volume_score: float
    competition_score: float
    opportunity_score: float
    trend_score: float
    trend_velocity: float
    is_trending: bool
    youtube_rank_potential: float
    google_rank_potential: float
    search_result_count: int


class KeywordExplorerResult(BaseModel):
    """Complete keyword explorer result."""
    base_keyword: str
    region: str
    total_keywords_analyzed: int
    keywords: List[KeywordResult]
    top_opportunities: List[KeywordResult]
    trending_keywords: List[KeywordResult]
    long_tail_keywords: List[KeywordResult]
    analysis_date: datetime


class SEOAnalysisJobResponse(BaseModel):
    """SEO analysis job response."""
    job_id: str
    status: str
    target_keyword: str
    region: str
    created_at: datetime
    completed_at: Optional[datetime] = None


class ChecklistItem(BaseModel):
    """SEO checklist item."""
    item: str
    status: bool
    priority: str
    category: str
    tip: str


class SEOAnalysisResult(BaseModel):
    """Complete SEO analysis result."""
    seo_score: float
    title_score: float
    description_score: float
    tag_score: float
    keyword_match_score: float
    ranking_probability: float
    ranking_tier: str
    intent_aligned: bool
    optimization_steps: List[str]
    improvements: Dict[str, List[str]]
    checklist: List[ChecklistItem]
    recommended_tags: List[str]
    suggested_title: str
    optimized_description: str
    intent_analysis: Dict[str, Any]
    ranking_prediction: Dict[str, Any]
    title_analysis: Dict[str, Any]
    description_analysis: Dict[str, Any]
    tag_analysis: Dict[str, Any]


class SEOABTestResult(BaseModel):
    """A/B test comparison result."""
    version_a: Dict[str, Any]
    version_b: Dict[str, Any]
    winner: str
    winner_title: str
    score_difference: float
    ctr_difference: float
    ranking_difference: float
    recommendation: str


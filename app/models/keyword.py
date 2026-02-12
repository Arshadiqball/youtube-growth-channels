"""Keyword analysis models."""
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, JSON, Text
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()


class KeywordAnalysis(Base):
    """Keyword analysis result model."""
    __tablename__ = "keyword_analyses"
    
    id = Column(String, primary_key=True)
    keyword = Column(String, nullable=False, index=True)
    base_keyword = Column(String, nullable=False, index=True)
    region = Column(String, default="US")
    
    # Scores
    volume_score = Column(Float, default=0.0)
    competition_score = Column(Float, default=0.0)
    opportunity_score = Column(Float, default=0.0)
    trend_score = Column(Float, default=0.0)
    is_trending = Column(Boolean, default=False)
    
    # Metrics
    search_result_count = Column(Integer, default=0)
    avg_views_top_10 = Column(Float, default=0.0)
    upload_frequency_30d = Column(Integer, default=0)
    avg_channel_subscribers = Column(Float, default=0.0)
    keyword_in_title_ratio = Column(Float, default=0.0)
    keyword_in_tags_ratio = Column(Float, default=0.0)
    
    # SERP Data
    youtube_rank_potential = Column(Float, default=0.0)
    google_rank_potential = Column(Float, default=0.0)
    
    # Metadata
    word_count = Column(Integer, default=0)
    is_long_tail = Column(Boolean, default=False)
    trend_velocity = Column(Float, default=0.0)
    
    # Raw data
    raw_data = Column(JSON, default=dict)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class KeywordAnalysisJob(Base):
    """Background job for keyword analysis."""
    __tablename__ = "keyword_analysis_jobs"
    
    id = Column(String, primary_key=True)
    base_keyword = Column(String, nullable=False)
    region = Column(String, default="US")
    status = Column(String, default="pending")  # pending, processing, completed, failed
    filters = Column(JSON, default=dict)
    
    # Results
    result = Column(JSON, default=dict)
    error_message = Column(Text)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)


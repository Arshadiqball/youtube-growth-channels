"""SEO analysis models."""
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, JSON, Text
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()


class SEOAnalysis(Base):
    """SEO analysis result model."""
    __tablename__ = "seo_analyses"
    
    id = Column(String, primary_key=True)
    video_id = Column(String, index=True)
    channel_id = Column(String, index=True)
    target_keyword = Column(String, nullable=False, index=True)
    region = Column(String, default="US")
    
    # Scores
    seo_score = Column(Float, default=0.0)
    title_score = Column(Float, default=0.0)
    description_score = Column(Float, default=0.0)
    tag_score = Column(Float, default=0.0)
    keyword_match_score = Column(Float, default=0.0)
    ranking_probability = Column(Float, default=0.0)
    
    # Metadata
    title = Column(Text)
    description = Column(Text)
    tags = Column(JSON, default=list)
    
    # Optimized versions
    suggested_title = Column(Text)
    optimized_description = Column(Text)
    recommended_tags = Column(JSON, default=list)
    
    # Analysis results
    analysis_result = Column(JSON, default=dict)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SEOAnalysisJob(Base):
    """Background job for SEO analysis."""
    __tablename__ = "seo_analysis_jobs"
    
    id = Column(String, primary_key=True)
    video_id = Column(String)
    channel_id = Column(String, index=True)
    target_keyword = Column(String, nullable=False)
    region = Column(String, default="US")
    status = Column(String, default="pending")  # pending, processing, completed, failed
    
    # Input data
    title = Column(Text)
    description = Column(Text)
    tags = Column(JSON, default=list)
    
    # Results
    result = Column(JSON, default=dict)
    error_message = Column(Text)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)


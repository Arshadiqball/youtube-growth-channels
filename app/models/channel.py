"""Channel and video database models."""
from sqlalchemy import Column, String, Integer, DateTime, Float, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.models.database import Base


class Channel(Base):
    """YouTube channel model."""
    __tablename__ = "channels"
    
    id = Column(String, primary_key=True)  # YouTube channel ID
    title = Column(String, nullable=False)
    description = Column(Text)
    custom_url = Column(String)
    subscriber_count = Column(Integer)
    video_count = Column(Integer)
    view_count = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    videos = relationship("Video", back_populates="channel", cascade="all, delete-orphan")
    analysis_jobs = relationship("AnalysisJob", back_populates="channel")


class Video(Base):
    """YouTube video model."""
    __tablename__ = "videos"
    
    id = Column(String, primary_key=True)  # YouTube video ID
    channel_id = Column(String, ForeignKey("channels.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text)
    tags = Column(JSON)  # List of tags
    published_at = Column(DateTime, nullable=False)
    duration_seconds = Column(Integer)
    view_count = Column(Integer, default=0)
    like_count = Column(Integer, default=0)
    comment_count = Column(Integer, default=0)
    thumbnail_url = Column(String)
    category_id = Column(Integer)
    is_short = Column(Integer, default=0)  # 0 = long-form, 1 = short
    created_at = Column(DateTime, default=datetime.utcnow)
    
    channel = relationship("Channel", back_populates="videos")


class AnalysisJob(Base):
    """Analysis job tracking model."""
    __tablename__ = "analysis_jobs"
    
    id = Column(String, primary_key=True)  # UUID
    channel_id = Column(String, ForeignKey("channels.id"), nullable=False)
    status = Column(String, default="pending")  # pending, processing, completed, failed
    result = Column(JSON)  # Analysis results
    error_message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
    
    channel = relationship("Channel", back_populates="analysis_jobs")


"""Request schemas."""
from pydantic import BaseModel, HttpUrl, field_validator
from typing import Optional, Dict, Any, List


class AnalyzeChannelRequest(BaseModel):
    """Request to analyze a YouTube channel."""
    channel_url: str
    
    @field_validator("channel_url")
    @classmethod
    def validate_channel_url(cls, v: str) -> str:
        """Validate YouTube channel URL format."""
        if not any(domain in v.lower() for domain in ["youtube.com", "youtu.be"]):
            raise ValueError("Invalid YouTube URL")
        return v


class KeywordExplorerRequest(BaseModel):
    """Request for keyword exploration."""
    keyword: str
    region: str = "US"
    filters: Optional[Dict[str, Any]] = None


class SEOAnalysisRequest(BaseModel):
    """Request for SEO analysis."""
    title: str
    description: str
    tags: List[str]
    target_keyword: str
    region: str = "US"
    channel_id: Optional[str] = None
    video_id: Optional[str] = None


class SEOABTestRequest(BaseModel):
    """Request for A/B title testing."""
    title_a: str
    title_b: str
    description: str
    tags: List[str]
    target_keyword: str
    region: str = "US"
    channel_id: Optional[str] = None
    keyword_data: Optional[Dict[str, Any]] = None


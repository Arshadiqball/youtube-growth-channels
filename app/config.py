"""Application configuration."""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings."""
    
    # YouTube API (optional for migrations, required for API operations)
    youtube_api_key: Optional[str] = None
    
    # Database
    database_url: str = "sqlite:///./youtube_audit.db"  # Default to SQLite for easy setup
    
    # Redis
    redis_url: str = "redis://localhost:6379/0"
    
    # Application
    app_env: str = "development"
    log_level: str = "INFO"
    max_videos_to_analyze: Optional[int] = None  # None means analyze all videos
    
    # API
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        env_file_encoding = "utf-8"


settings = Settings()


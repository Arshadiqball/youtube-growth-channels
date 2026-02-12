"""YouTube URL parsing utilities."""
import re
from typing import Optional
from urllib.parse import urlparse, parse_qs


def extract_channel_id_from_url(url: str) -> Optional[str]:
    """
    Extract YouTube channel ID from various URL formats.
    
    Supports:
    - https://youtube.com/@channelname
    - https://youtube.com/channel/UCxxxxx
    - https://youtube.com/c/channelname
    - https://youtube.com/user/channelname
    """
    # Handle @username format - keep the @ prefix to identify it as a handle
    match = re.search(r'youtube\.com/@([^/?]+)', url)
    if match:
        return f"@{match.group(1)}"
    
    # Handle /channel/UCxxxxx format (actual channel ID)
    match = re.search(r'youtube\.com/channel/([^/?]+)', url)
    if match:
        return match.group(1)
    
    # Handle /c/channelname format (custom URL)
    match = re.search(r'youtube\.com/c/([^/?]+)', url)
    if match:
        return match.group(1)
    
    # Handle /user/channelname format (legacy username)
    match = re.search(r'youtube\.com/user/([^/?]+)', url)
    if match:
        return match.group(1)
    
    return None


def extract_video_id_from_url(url: str) -> Optional[str]:
    """Extract video ID from YouTube URL."""
    patterns = [
        r'(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)',
        r'youtube\.com\/embed\/([^&\n?#]+)',
    ]
    
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    
    return None


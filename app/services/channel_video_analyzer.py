"""Analyze top videos from a channel for keyword and SEO insights."""
from typing import List, Dict, Any
from collections import Counter
import re
from app.services.competitor_analyzer import CompetitorAnalyzer
from app.utils.logging import get_logger

logger = get_logger(__name__)


class ChannelVideoAnalyzer:
    """Analyze top videos from a channel for keyword and SEO patterns."""
    
    def __init__(self, youtube_service):
        self.youtube_service = youtube_service
    
    def get_top_videos(self, videos: List[Dict[str, Any]], top_n: int = 30) -> List[Dict[str, Any]]:
        """
        Get top N videos sorted by performance.
        
        Uses a composite score: views (60%) + engagement (40%)
        """
        if not videos:
            return []
        
        scored_videos = []
        for video in videos:
            views = video.get('view_count', 0)
            likes = video.get('like_count', 0)
            comments = video.get('comment_count', 0)
            
            # Calculate engagement rate
            engagement_rate = 0.0
            if views > 0:
                engagement_rate = ((likes + comments) / views) * 100
            
            # Composite score: views (60%) + engagement (40%)
            # Normalize views (assume max 10M for scoring)
            normalized_views = min(views / 10_000_000, 1.0) * 100
            normalized_engagement = min(engagement_rate / 10, 1.0) * 100  # Max 10% engagement
            
            composite_score = (normalized_views * 0.6) + (normalized_engagement * 0.4)
            
            scored_videos.append({
                **video,
                'composite_score': composite_score,
                'engagement_rate': engagement_rate
            })
        
        # Sort by composite score
        scored_videos.sort(key=lambda x: x['composite_score'], reverse=True)
        
        return scored_videos[:top_n]
    
    def extract_keywords_from_videos(self, videos: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Extract keywords from top videos for keyword explorer.
        
        Returns:
            Dictionary with keyword frequency, top keywords, and patterns
        """
        if not videos:
            return self._empty_keyword_result()
        
        try:
            # Extract keywords from titles, descriptions, and tags
            title_keywords = []
            description_keywords = []
            tag_keywords = []
            
            for video in videos:
                # Title keywords
                title_words = self._extract_keywords_from_text(video.get('title', ''))
                title_keywords.extend(title_words)
                
                # Description keywords (first 500 chars)
                desc_text = video.get('description', '')[:500]
                desc_words = self._extract_keywords_from_text(desc_text)
                description_keywords.extend(desc_words)
                
                # Tag keywords
                tags = video.get('tags', [])
                for tag in tags:
                    tag_words = self._extract_keywords_from_text(tag)
                    tag_keywords.extend(tag_words)
            
            # Combine and count
            all_keywords = title_keywords + description_keywords + tag_keywords
            keyword_counts = Counter(all_keywords)
            
            # Get top keywords
            top_keywords = [
                {'keyword': kw, 'count': count, 'frequency': count / len(videos)}
                for kw, count in keyword_counts.most_common(50)
            ]
            
            # Identify high-performing keywords (keywords in top 10 videos)
            top_10_videos = videos[:10]
            high_performing_keywords = self._identify_high_performing_keywords(
                top_10_videos, keyword_counts
            )
            
            # Extract long-tail keywords (3+ words)
            long_tail_keywords = self._extract_long_tail_keywords(videos)
            
            return {
                'total_videos_analyzed': len(videos),
                'top_keywords': top_keywords,
                'high_performing_keywords': high_performing_keywords,
                'long_tail_keywords': long_tail_keywords[:30],
                'keyword_diversity': len(keyword_counts),
                'most_common_keywords': [kw['keyword'] for kw in top_keywords[:20]]
            }
            
        except Exception as e:
            logger.error("Error extracting keywords from videos", error=str(e))
            return self._empty_keyword_result()
    
    def extract_seo_patterns_from_videos(self, videos: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Extract SEO patterns from top videos for SEO Studio.
        
        Returns:
            Dictionary with title patterns, description patterns, tag patterns
        """
        if not videos:
            return self._empty_seo_result()
        
        try:
            # Analyze titles
            titles = [v.get('title', '') for v in videos]
            title_patterns = self._analyze_title_patterns(titles)
            
            # Analyze descriptions
            descriptions = [v.get('description', '')[:500] for v in videos]
            description_patterns = self._analyze_description_patterns(descriptions)
            
            # Analyze tags
            all_tags = []
            for video in videos:
                all_tags.extend(video.get('tags', []))
            tag_patterns = self._analyze_tag_patterns(all_tags, videos)
            
            # Get common patterns from top performers
            top_10_videos = videos[:10]
            top_performer_patterns = self._analyze_top_performer_patterns(top_10_videos)
            
            return {
                'title_patterns': title_patterns,
                'description_patterns': description_patterns,
                'tag_patterns': tag_patterns,
                'top_performer_patterns': top_performer_patterns,
                'recommended_tags': tag_patterns.get('most_common_tags', [])[:15],
                'avg_title_length': title_patterns.get('avg_length', 0),
                'avg_description_length': description_patterns.get('avg_length', 0)
            }
            
        except Exception as e:
            logger.error("Error extracting SEO patterns", error=str(e))
            return self._empty_seo_result()
    
    def _extract_keywords_from_text(self, text: str) -> List[str]:
        """Extract keywords from text (removes stopwords)."""
        if not text:
            return []
        
        stopwords = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
            'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
            'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that',
            'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
            'video', 'youtube', 'channel', 'new', 'how', 'what', 'why', 'when', 'where'
        }
        
        # Extract words (2+ characters)
        words = re.findall(r'\b[a-z]{2,}\b', text.lower())
        keywords = [w for w in words if w not in stopwords]
        
        return keywords
    
    def _identify_high_performing_keywords(
        self, 
        top_videos: List[Dict[str, Any]], 
        keyword_counts: Counter
    ) -> List[Dict[str, Any]]:
        """Identify keywords that appear in high-performing videos."""
        high_perf_keywords = []
        
        for video in top_videos:
            title = video.get('title', '').lower()
            tags = [t.lower() for t in video.get('tags', [])]
            views = video.get('view_count', 0)
            
            # Check which keywords appear in this video
            for keyword, count in keyword_counts.most_common(30):
                if keyword in title or any(keyword in tag for tag in tags):
                    high_perf_keywords.append({
                        'keyword': keyword,
                        'video_views': views,
                        'video_id': video.get('id'),
                        'video_title': video.get('title', '')
                    })
        
        # Deduplicate and sort
        seen = set()
        unique = []
        for item in high_perf_keywords:
            if item['keyword'] not in seen:
                seen.add(item['keyword'])
                unique.append(item)
        
        return sorted(unique, key=lambda x: x['video_views'], reverse=True)[:20]
    
    def _extract_long_tail_keywords(self, videos: List[Dict[str, Any]]) -> List[str]:
        """Extract long-tail keywords (3+ words) from videos."""
        long_tail = []
        
        for video in videos:
            title = video.get('title', '')
            # Extract phrases of 3+ words
            words = title.lower().split()
            for i in range(len(words) - 2):
                phrase = ' '.join(words[i:i+3])
                if len(phrase) > 10:  # Minimum length
                    long_tail.append(phrase)
        
        # Count and return top
        long_tail_counts = Counter(long_tail)
        return [kw for kw, _ in long_tail_counts.most_common(30)]
    
    def _analyze_title_patterns(self, titles: List[str]) -> Dict[str, Any]:
        """Analyze title patterns."""
        if not titles:
            return {}
        
        lengths = [len(t) for t in titles]
        avg_length = sum(lengths) / len(lengths) if lengths else 0
        
        # Check for power words
        power_words = ['ultimate', 'complete', 'best', 'top', 'amazing', 'tutorial', 'guide', 'how to']
        power_word_usage = sum(1 for title in titles if any(pw in title.lower() for pw in power_words))
        
        # Check for numbers
        number_usage = sum(1 for title in titles if re.search(r'\d+', title))
        
        return {
            'avg_length': round(avg_length, 1),
            'min_length': min(lengths) if lengths else 0,
            'max_length': max(lengths) if lengths else 0,
            'power_word_usage_rate': round(power_word_usage / len(titles) * 100, 1) if titles else 0,
            'number_usage_rate': round(number_usage / len(titles) * 100, 1) if titles else 0
        }
    
    def _analyze_description_patterns(self, descriptions: List[str]) -> Dict[str, Any]:
        """Analyze description patterns."""
        if not descriptions:
            return {}
        
        lengths = [len(d) for d in descriptions]
        avg_length = sum(lengths) / len(lengths) if lengths else 0
        
        # Check for CTAs
        cta_words = ['subscribe', 'like', 'comment', 'share', 'watch']
        cta_usage = sum(1 for desc in descriptions if any(cta in desc.lower() for cta in cta_words))
        
        # Check for timestamps
        timestamp_pattern = r'\d{1,2}:\d{2}(?::\d{2})?'
        timestamp_usage = sum(1 for desc in descriptions if re.search(timestamp_pattern, desc))
        
        return {
            'avg_length': round(avg_length, 1),
            'cta_usage_rate': round(cta_usage / len(descriptions) * 100, 1) if descriptions else 0,
            'timestamp_usage_rate': round(timestamp_usage / len(descriptions) * 100, 1) if descriptions else 0
        }
    
    def _analyze_tag_patterns(
        self, 
        all_tags: List[str], 
        videos: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Analyze tag patterns."""
        if not all_tags:
            return {}
        
        tag_counts = Counter(all_tags)
        most_common_tags = [tag for tag, _ in tag_counts.most_common(30)]
        
        # Average tag count per video
        tag_counts_per_video = [len(v.get('tags', [])) for v in videos]
        avg_tag_count = sum(tag_counts_per_video) / len(tag_counts_per_video) if tag_counts_per_video else 0
        
        # Long-tail tags
        long_tail_tags = [tag for tag in all_tags if len(tag.split()) >= 3]
        
        return {
            'most_common_tags': most_common_tags,
            'avg_tag_count': round(avg_tag_count, 1),
            'long_tail_tag_count': len(set(long_tail_tags)),
            'total_unique_tags': len(set(all_tags))
        }
    
    def _analyze_top_performer_patterns(
        self, 
        top_videos: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Analyze patterns from top performing videos."""
        if not top_videos:
            return {}
        
        # Common keywords in top performers
        top_titles = [v.get('title', '') for v in top_videos]
        top_keywords = []
        for title in top_titles:
            top_keywords.extend(self._extract_keywords_from_text(title))
        
        top_keyword_counts = Counter(top_keywords)
        common_keywords = [kw for kw, _ in top_keyword_counts.most_common(10)]
        
        # Common tags
        top_tags = []
        for video in top_videos:
            top_tags.extend(video.get('tags', []))
        top_tag_counts = Counter(top_tags)
        common_tags = [tag for tag, _ in top_tag_counts.most_common(10)]
        
        return {
            'common_keywords': common_keywords,
            'common_tags': common_tags,
            'avg_views': sum(v.get('view_count', 0) for v in top_videos) / len(top_videos) if top_videos else 0
        }
    
    def _empty_keyword_result(self) -> Dict[str, Any]:
        return {
            'total_videos_analyzed': 0,
            'top_keywords': [],
            'high_performing_keywords': [],
            'long_tail_keywords': [],
            'keyword_diversity': 0,
            'most_common_keywords': []
        }
    
    def _empty_seo_result(self) -> Dict[str, Any]:
        return {
            'title_patterns': {},
            'description_patterns': {},
            'tag_patterns': {},
            'top_performer_patterns': {},
            'recommended_tags': [],
            'avg_title_length': 0,
            'avg_description_length': 0
        }
    
    def analyze_videos_seo(
        self, 
        videos: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Perform comprehensive SEO analysis on multiple videos.
        
        Returns:
            Aggregated SEO analysis with scores, patterns, and recommendations
        """
        if not videos:
            return self._empty_seo_analysis_result()
        
        try:
            from app.services.seo_studio.seo_engine import SEOEngine
            seo_engine = SEOEngine()
            
            all_analyses = []
            total_seo_score = 0
            total_title_score = 0
            total_description_score = 0
            total_tag_score = 0
            total_ranking_probability = 0
            
            # Analyze each video
            for video in videos:
                title = video.get('title', '')
                description = video.get('description', '')
                tags = video.get('tags', [])
                
                if not title:
                    continue
                
                # Extract target keyword from title (first few words)
                target_keyword = ' '.join(title.split()[:3]) if title else 'youtube'
                
                # Perform SEO analysis
                analysis = seo_engine.analyze_seo(
                    title=title,
                    description=description or '',
                    tags=tags if isinstance(tags, list) else [],
                    target_keyword=target_keyword,
                    region='US',
                    channel_data={
                        'authority_score': 50  # Default, can be improved
                    }
                )
                
                all_analyses.append({
                    'video_id': video.get('id'),
                    'video_title': title,
                    'views': video.get('view_count', 0),
                    'analysis': analysis
                })
                
                total_seo_score += analysis.get('seo_score', 0)
                total_title_score += analysis.get('title_score', 0)
                total_description_score += analysis.get('description_score', 0)
                total_tag_score += analysis.get('tag_score', 0)
                total_ranking_probability += analysis.get('ranking_probability', 0)
            
            num_analyzed = len(all_analyses)
            if num_analyzed == 0:
                return self._empty_seo_analysis_result()
            
            # Calculate averages
            avg_seo_score = total_seo_score / num_analyzed
            avg_title_score = total_title_score / num_analyzed
            avg_description_score = total_description_score / num_analyzed
            avg_tag_score = total_tag_score / num_analyzed
            avg_ranking_probability = total_ranking_probability / num_analyzed
            
            # Identify best and worst performing videos by SEO score
            sorted_by_seo = sorted(all_analyses, key=lambda x: x['analysis'].get('seo_score', 0), reverse=True)
            best_videos = sorted_by_seo[:5]
            worst_videos = sorted_by_seo[-5:] if len(sorted_by_seo) > 5 else []
            
            # Aggregate common issues and recommendations
            all_improvements = {
                'title': [],
                'description': [],
                'tags': []
            }
            
            for analysis_data in all_analyses:
                improvements = analysis_data['analysis'].get('improvements', {})
                for category in ['title', 'description', 'tags']:
                    if improvements.get(category):
                        all_improvements[category].extend(improvements[category])
            
            # Count most common issues
            from collections import Counter
            common_title_issues = Counter(all_improvements['title']).most_common(5)
            common_description_issues = Counter(all_improvements['description']).most_common(5)
            common_tag_issues = Counter(all_improvements['tags']).most_common(5)
            
            return {
                'videos_analyzed': num_analyzed,
                'avg_seo_score': round(avg_seo_score, 2),
                'avg_title_score': round(avg_title_score, 2),
                'avg_description_score': round(avg_description_score, 2),
                'avg_tag_score': round(avg_tag_score, 2),
                'avg_ranking_probability': round(avg_ranking_probability, 3),
                'best_performing_videos': [
                    {
                        'video_id': v['video_id'],
                        'title': v['video_title'],
                        'seo_score': v['analysis'].get('seo_score', 0),
                        'views': v['views']
                    }
                    for v in best_videos
                ],
                'worst_performing_videos': [
                    {
                        'video_id': v['video_id'],
                        'title': v['video_title'],
                        'seo_score': v['analysis'].get('seo_score', 0),
                        'views': v['views']
                    }
                    for v in worst_videos
                ],
                'common_issues': {
                    'title': [issue for issue, _ in common_title_issues],
                    'description': [issue for issue, _ in common_description_issues],
                    'tags': [issue for issue, _ in common_tag_issues]
                },
                'detailed_analyses': all_analyses  # Include all analyses for matching with videos
            }
            
        except Exception as e:
            logger.error("Error analyzing videos SEO", error=str(e))
            return self._empty_seo_analysis_result()
    
    def _empty_seo_analysis_result(self) -> Dict[str, Any]:
        return {
            'videos_analyzed': 0,
            'avg_seo_score': 0,
            'avg_title_score': 0,
            'avg_description_score': 0,
            'avg_tag_score': 0,
            'avg_ranking_probability': 0,
            'best_performing_videos': [],
            'worst_performing_videos': [],
            'common_issues': {'title': [], 'description': [], 'tags': []}
        }


"""Niche Intelligence Engine for content and niche analysis."""
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict, Counter
import re
import math
import statistics
from app.utils.logging import get_logger

logger = get_logger(__name__)


class NicheIntelligence:
    """Comprehensive niche and content intelligence engine."""
    
    # Common niche keywords mapping
    NICHE_KEYWORDS = {
        'tech': ['technology', 'tech', 'software', 'app', 'coding', 'programming', 'developer', 'tutorial', 'review', 'gadget', 'iphone', 'android'],
        'gaming': ['game', 'gaming', 'playthrough', 'walkthrough', 'review', 'stream', 'esports', 'fps', 'rpg', 'minecraft', 'fortnite'],
        'education': ['learn', 'tutorial', 'how to', 'course', 'lesson', 'education', 'study', 'explain', 'guide', 'tips', 'tricks'],
        'finance': ['money', 'finance', 'invest', 'stock', 'crypto', 'bitcoin', 'trading', 'budget', 'saving', 'wealth', 'business'],
        'fitness': ['workout', 'fitness', 'gym', 'exercise', 'training', 'health', 'diet', 'nutrition', 'muscle', 'weight loss'],
        'cooking': ['recipe', 'cooking', 'food', 'kitchen', 'baking', 'chef', 'meal', 'dish', 'tasty', 'delicious'],
        'travel': ['travel', 'trip', 'vacation', 'destination', 'tour', 'adventure', 'explore', 'journey', 'vlog', 'traveling'],
        'lifestyle': ['lifestyle', 'daily', 'routine', 'vlog', 'day in my life', 'morning routine', 'evening routine', 'productivity'],
        'beauty': ['makeup', 'beauty', 'skincare', 'cosmetics', 'tutorial', 'review', 'hair', 'fashion', 'style', 'glam'],
        'entertainment': ['funny', 'comedy', 'prank', 'challenge', 'reaction', 'entertainment', 'viral', 'meme', 'compilation'],
        'music': ['music', 'song', 'album', 'artist', 'cover', 'performance', 'concert', 'instrument', 'piano', 'guitar'],
        'sports': ['sport', 'football', 'soccer', 'basketball', 'baseball', 'tennis', 'olympics', 'athlete', 'training'],
        'news': ['news', 'breaking', 'update', 'current events', 'politics', 'world', 'report', 'analysis', 'commentary'],
        'science': ['science', 'experiment', 'research', 'discovery', 'physics', 'chemistry', 'biology', 'space', 'nature'],
        'automotive': ['car', 'vehicle', 'automotive', 'review', 'driving', 'race', 'motorcycle', 'truck', 'modification']
    }
    
    # Revenue multipliers by niche (relative to average)
    NICHE_REVENUE_MULTIPLIERS = {
        'tech': 1.8,
        'finance': 2.5,
        'education': 1.5,
        'gaming': 1.2,
        'fitness': 1.6,
        'cooking': 1.4,
        'travel': 1.3,
        'lifestyle': 1.5,
        'beauty': 1.4,
        'entertainment': 1.1,
        'music': 1.0,
        'sports': 1.3,
        'news': 1.7,
        'science': 1.6,
        'automotive': 1.5
    }
    
    BASE_RPM = 2.5
    
    def __init__(self, videos: List[Dict[str, Any]], channel_info: Optional[Dict[str, Any]] = None):
        """
        Initialize Niche Intelligence Engine.
        
        Args:
            videos: List of video dictionaries with title, description, tags, view_count, etc.
            channel_info: Optional channel information
        """
        self.videos = videos
        self.channel_info = channel_info or {}
        
    def calculate_niche_intelligence(self) -> Dict[str, Any]:
        """Calculate comprehensive niche intelligence."""
        try:
            if not self.videos:
                return self._empty_response()
            
            # Calculate all metrics
            niche_detection = self._detect_niche()
            topic_revenue_mapping = self._map_topic_to_revenue()
            keyword_revenue = self._predict_keyword_revenue()
            cluster_revenue = self._analyze_cluster_revenue()
            title_patterns = self._analyze_title_patterns()
            thumbnail_impact = self._calculate_thumbnail_impact()
            content_consistency = self._calculate_content_consistency()
            trend_adoption = self._calculate_trend_adoption()
            saturation_risk = self._calculate_saturation_risk()
            replicable_formula = self._detect_replicable_formula()
            
            return {
                'niche_detection': niche_detection,
                'topic_revenue_mapping': topic_revenue_mapping,
                'keyword_revenue_predictor': keyword_revenue,
                'cluster_revenue_analysis': cluster_revenue,
                'title_pattern_analysis': title_patterns,
                'thumbnail_impact_score': thumbnail_impact,
                'content_consistency_score': content_consistency,
                'trend_adoption_index': trend_adoption,
                'saturation_risk_score': saturation_risk,
                'replicable_formula': replicable_formula,
                'summary': {
                    'primary_niche': niche_detection.get('primary_niche', 'Unknown'),
                    'total_videos': len(self.videos)
                }
            }
            
        except Exception as e:
            logger.error("Error calculating niche intelligence", error=str(e))
            return self._empty_response()
    
    def _detect_niche(self) -> Dict[str, Any]:
        """AI-powered niche detection based on video content."""
        niche_scores = defaultdict(float)
        niche_video_counts = defaultdict(int)
        
        for video in self.videos:
            title = (video.get('title', '') or '').lower()
            description = (video.get('description', '') or '').lower()
            tags = video.get('tags', []) or []
            tags_text = ' '.join([str(tag).lower() for tag in tags if tag])
            
            combined_text = f"{title} {description} {tags_text}"
            
            # Score each niche
            for niche, keywords in self.NICHE_KEYWORDS.items():
                score = 0
                for keyword in keywords:
                    # Count occurrences
                    count = combined_text.count(keyword)
                    score += count * (2 if keyword in title else 1)  # Title matches weighted higher
                
                if score > 0:
                    niche_scores[niche] += score
                    niche_video_counts[niche] += 1
        
        # Normalize scores
        if niche_scores:
            max_score = max(niche_scores.values())
            normalized_scores = {niche: (score / max_score * 100) for niche, score in niche_scores.items()}
        else:
            normalized_scores = {}
        
        # Determine primary niche
        primary_niche = max(niche_scores.items(), key=lambda x: x[1])[0] if niche_scores else 'Unknown'
        
        # Calculate confidence
        total_score = sum(niche_scores.values())
        primary_score = niche_scores.get(primary_niche, 0)
        confidence = (primary_score / total_score * 100) if total_score > 0 else 0
        
        return {
            'primary_niche': primary_niche,
            'confidence': round(confidence, 2),
            'niche_scores': {niche: round(score, 2) for niche, score in normalized_scores.items()},
            'niche_video_counts': dict(niche_video_counts),
            'all_detected_niches': sorted(niche_scores.items(), key=lambda x: x[1], reverse=True)[:5]
        }
    
    def _map_topic_to_revenue(self) -> Dict[str, Any]:
        """Map topics to revenue performance."""
        topic_revenue = defaultdict(lambda: {'videos': [], 'total_revenue': 0, 'total_views': 0})
        
        niche_detection = self._detect_niche()
        primary_niche = niche_detection.get('primary_niche', 'Unknown')
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            revenue = (views / 1000) * self.BASE_RPM
            
            # Determine topic from title/description
            title = (video.get('title', '') or '').lower()
            
            # Map to topic based on keywords
            topic = 'General'
            for niche, keywords in self.NICHE_KEYWORDS.items():
                if any(keyword in title for keyword in keywords[:5]):  # Check top 5 keywords
                    topic = niche.capitalize()
                    break
            
            topic_revenue[topic]['videos'].append(video.get('id', ''))
            topic_revenue[topic]['total_revenue'] += revenue
            topic_revenue[topic]['total_views'] += views
        
        # Calculate averages
        topic_analysis = {}
        for topic, data in topic_revenue.items():
            video_count = len(data['videos'])
            if video_count > 0:
                topic_analysis[topic] = {
                    'video_count': video_count,
                    'total_revenue': round(data['total_revenue'], 2),
                    'total_views': data['total_views'],
                    'avg_revenue_per_video': round(data['total_revenue'] / video_count, 2),
                    'avg_views_per_video': round(data['total_views'] / video_count, 0)
                }
        
        # Sort by revenue
        sorted_topics = sorted(topic_analysis.items(), key=lambda x: x[1]['total_revenue'], reverse=True)
        
        return {
            'topic_revenue_map': dict(sorted_topics[:10]),
            'best_performing_topic': sorted_topics[0][0] if sorted_topics else 'N/A',
            'primary_niche_revenue': topic_analysis.get(primary_niche.capitalize(), {}).get('total_revenue', 0)
        }
    
    def _predict_keyword_revenue(self) -> Dict[str, Any]:
        """Predict revenue potential of keywords."""
        keyword_performance = defaultdict(lambda: {'videos': [], 'total_views': 0, 'total_revenue': 0})
        
        for video in self.videos:
            title = (video.get('title', '') or '').lower()
            views = video.get('view_count', 0) or 0
            revenue = (views / 1000) * self.BASE_RPM
            
            # Extract keywords from title (common words)
            words = re.findall(r'\b\w{4,}\b', title)  # Words with 4+ characters
            
            for word in words[:5]:  # Top 5 words from title
                if word not in ['this', 'that', 'with', 'from', 'your', 'what', 'when', 'where', 'video', 'watch']:
                    keyword_performance[word]['videos'].append(video.get('id', ''))
                    keyword_performance[word]['total_views'] += views
                    keyword_performance[word]['total_revenue'] += revenue
        
        # Calculate metrics and predict future revenue
        keyword_predictions = []
        for keyword, data in keyword_performance.items():
            if len(data['videos']) >= 2:  # Only keywords with multiple videos
                avg_revenue = data['total_revenue'] / len(data['videos'])
                avg_views = data['total_views'] / len(data['videos'])
                
                # Predict future revenue (assume similar performance)
                predicted_revenue = avg_revenue * 1.1  # 10% growth assumption
                
                keyword_predictions.append({
                    'keyword': keyword,
                    'video_count': len(data['videos']),
                    'avg_revenue': round(avg_revenue, 2),
                    'avg_views': round(avg_views, 0),
                    'total_revenue': round(data['total_revenue'], 2),
                    'predicted_revenue': round(predicted_revenue, 2),
                    'revenue_potential': 'High' if avg_revenue > 100 else 'Medium' if avg_revenue > 50 else 'Low'
                })
        
        # Sort by predicted revenue
        keyword_predictions.sort(key=lambda x: x['predicted_revenue'], reverse=True)
        
        return {
            'top_keywords': keyword_predictions[:20],
            'high_potential_keywords': [k for k in keyword_predictions if k['revenue_potential'] == 'High'][:10]
        }
    
    def _analyze_cluster_revenue(self) -> Dict[str, Any]:
        """Analyze revenue by content clusters."""
        # Group videos by similar titles (simple clustering)
        clusters = defaultdict(list)
        
        for video in self.videos:
            title = (video.get('title', '') or '').lower()
            # Extract main topic words
            words = re.findall(r'\b\w{5,}\b', title)[:3]  # Top 3 longer words
            cluster_key = ' '.join(sorted(words)) if words else 'Other'
            clusters[cluster_key].append(video)
        
        cluster_analysis = []
        for cluster_key, cluster_videos in clusters.items():
            if len(cluster_videos) >= 2:  # Only clusters with multiple videos
                total_views = sum(v.get('view_count', 0) or 0 for v in cluster_videos)
                total_revenue = (total_views / 1000) * self.BASE_RPM
                avg_revenue = total_revenue / len(cluster_videos)
                
                cluster_analysis.append({
                    'cluster_name': cluster_key[:50] + '...' if len(cluster_key) > 50 else cluster_key,
                    'video_count': len(cluster_videos),
                    'total_revenue': round(total_revenue, 2),
                    'avg_revenue_per_video': round(avg_revenue, 2),
                    'total_views': total_views,
                    'avg_views_per_video': round(total_views / len(cluster_videos), 0)
                })
        
        # Sort by total revenue
        cluster_analysis.sort(key=lambda x: x['total_revenue'], reverse=True)
        
        return {
            'clusters': cluster_analysis[:15],
            'total_clusters': len(cluster_analysis),
            'best_cluster': cluster_analysis[0] if cluster_analysis else None
        }
    
    def _analyze_title_patterns(self) -> Dict[str, Any]:
        """Analyze title patterns and their performance."""
        pattern_performance = defaultdict(lambda: {'videos': [], 'total_views': 0, 'total_revenue': 0})
        
        # Common title patterns
        patterns = {
            'How To': r'how\s+to',
            'Top 10': r'top\s+\d+',
            'Review': r'review',
            'Tutorial': r'tutorial',
            'Best': r'best\s+\w+',
            'Why': r'why\s+\w+',
            'What': r'what\s+\w+',
            'Challenge': r'challenge',
            'Reaction': r'reaction',
            'Unboxing': r'unboxing'
        }
        
        for video in self.videos:
            title = (video.get('title', '') or '').lower()
            views = video.get('view_count', 0) or 0
            revenue = (views / 1000) * self.BASE_RPM
            
            matched_patterns = []
            for pattern_name, pattern_regex in patterns.items():
                if re.search(pattern_regex, title, re.IGNORECASE):
                    matched_patterns.append(pattern_name)
                    pattern_performance[pattern_name]['videos'].append(video.get('id', ''))
                    pattern_performance[pattern_name]['total_views'] += views
                    pattern_performance[pattern_name]['total_revenue'] += revenue
        
        # Calculate performance metrics
        pattern_analysis = []
        for pattern, data in pattern_performance.items():
            if len(data['videos']) > 0:
                pattern_analysis.append({
                    'pattern': pattern,
                    'video_count': len(data['videos']),
                    'total_revenue': round(data['total_revenue'], 2),
                    'avg_revenue_per_video': round(data['total_revenue'] / len(data['videos']), 2),
                    'total_views': data['total_views'],
                    'avg_views_per_video': round(data['total_views'] / len(data['videos']), 0),
                    'performance_score': round((data['total_revenue'] / len(data['videos'])) / 10, 2)  # Normalized score
                })
        
        # Sort by performance score
        pattern_analysis.sort(key=lambda x: x['performance_score'], reverse=True)
        
        return {
            'patterns': pattern_analysis,
            'best_pattern': pattern_analysis[0] if pattern_analysis else None,
            'pattern_count': len(pattern_analysis)
        }
    
    def _calculate_thumbnail_impact(self) -> Dict[str, Any]:
        """Calculate thumbnail impact proxy score based on CTR indicators."""
        # Use view-to-engagement ratio as proxy for thumbnail effectiveness
        thumbnail_scores = []
        
        for video in self.videos:
            views = video.get('view_count', 0) or 0
            likes = video.get('like_count', 0) or 0
            comments = video.get('comment_count', 0) or 0
            
            if views == 0:
                continue
            
            # Engagement rate as proxy for thumbnail effectiveness
            engagement_rate = ((likes + comments) / views) * 100
            
            # Higher engagement = better thumbnail (assuming good thumbnail leads to better audience match)
            # Also consider views per day as indicator
            published_at = video.get('published_at')
            if published_at:
                age_days = self._days_ago(published_at)
                if age_days > 0:
                    views_per_day = views / age_days
                    # Combine engagement and views per day for thumbnail score
                    thumbnail_score = (engagement_rate * 0.6) + (min(views_per_day / 100, 1) * 40)
                else:
                    thumbnail_score = engagement_rate
            else:
                thumbnail_score = engagement_rate
            
            thumbnail_scores.append({
                'video_id': video.get('id', ''),
                'title': (video.get('title', '') or '')[:50] + '...' if len(video.get('title', '')) > 50 else video.get('title', ''),
                'views': views,
                'engagement_rate': round(engagement_rate, 2),
                'thumbnail_score': round(min(thumbnail_score, 100), 2),
                'score_level': 'High' if thumbnail_score >= 70 else 'Medium' if thumbnail_score >= 40 else 'Low'
            })
        
        # Sort by thumbnail score
        thumbnail_scores.sort(key=lambda x: x['thumbnail_score'], reverse=True)
        
        avg_score = statistics.mean([v['thumbnail_score'] for v in thumbnail_scores]) if thumbnail_scores else 0
        
        return {
            'video_scores': thumbnail_scores[:30],
            'average_score': round(avg_score, 2),
            'high_performing_count': len([v for v in thumbnail_scores if v['score_level'] == 'High'])
        }
    
    def _calculate_content_consistency(self) -> Dict[str, Any]:
        """Calculate content consistency score."""
        if len(self.videos) < 3:
            return {'score': 0, 'level': 'Insufficient Data'}
        
        # Analyze title consistency
        title_words = []
        for video in self.videos:
            title = (video.get('title', '') or '').lower()
            words = re.findall(r'\b\w{4,}\b', title)
            title_words.extend(words)
        
        # Count word frequency
        word_freq = Counter(title_words)
        common_words = [word for word, count in word_freq.most_common(10) if count >= 2]
        
        # Calculate consistency: percentage of videos using common words
        videos_with_common_words = 0
        for video in self.videos:
            title = (video.get('title', '') or '').lower()
            if any(word in title for word in common_words):
                videos_with_common_words += 1
        
        consistency_score = (videos_with_common_words / len(self.videos)) * 100
        
        # Analyze niche consistency
        niche_detection = self._detect_niche()
        primary_niche_videos = niche_detection.get('niche_video_counts', {}).get(niche_detection.get('primary_niche', ''), 0)
        niche_consistency = (primary_niche_videos / len(self.videos)) * 100 if self.videos else 0
        
        # Combined score
        final_score = (consistency_score * 0.5) + (niche_consistency * 0.5)
        
        return {
            'score': round(final_score, 2),
            'level': 'Very Consistent' if final_score >= 80 else 'Consistent' if final_score >= 60 else 'Moderate' if final_score >= 40 else 'Inconsistent',
            'title_consistency': round(consistency_score, 2),
            'niche_consistency': round(niche_consistency, 2),
            'common_words': common_words[:10]
        }
    
    def _calculate_trend_adoption(self) -> Dict[str, Any]:
        """Calculate trend adoption speed index."""
        if len(self.videos) < 4:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        # Analyze how quickly channel adopts new topics/patterns
        # Compare recent videos to older videos
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min,
                              reverse=True)
        
        if len(sorted_videos) < 4:
            return {'index': 0, 'level': 'Insufficient Data'}
        
        # Get recent and older video sets
        recent_videos = sorted_videos[:len(sorted_videos)//2]
        older_videos = sorted_videos[len(sorted_videos)//2:]
        
        # Extract topics from each set
        recent_topics = set()
        older_topics = set()
        
        for video in recent_videos:
            title = (video.get('title', '') or '').lower()
            words = re.findall(r'\b\w{5,}\b', title)[:3]
            recent_topics.update(words)
        
        for video in older_videos:
            title = (video.get('title', '') or '').lower()
            words = re.findall(r'\b\w{5,}\b', title)[:3]
            older_topics.update(words)
        
        # Calculate adoption speed: new topics in recent vs older
        new_topics = recent_topics - older_topics
        adoption_rate = (len(new_topics) / max(len(recent_topics), 1)) * 100
        
        # Normalize to 0-100 index
        adoption_index = min(100, adoption_rate * 2)
        
        return {
            'index': round(adoption_index, 2),
            'level': 'Fast Adopter' if adoption_index >= 60 else 'Moderate Adopter' if adoption_index >= 30 else 'Slow Adopter',
            'new_topics_count': len(new_topics),
            'adoption_rate': round(adoption_rate, 2)
        }
    
    def _calculate_saturation_risk(self) -> Dict[str, Any]:
        """Calculate content saturation risk score."""
        if len(self.videos) < 5:
            return {'score': 0, 'level': 'Insufficient Data', 'risk': 'Low'}
        
        # Analyze title similarity
        titles = [(v.get('title', '') or '').lower() for v in self.videos]
        
        # Calculate similarity between titles
        similar_pairs = 0
        total_pairs = 0
        
        for i in range(len(titles)):
            for j in range(i + 1, min(i + 10, len(titles))):  # Check next 10 videos
                total_pairs += 1
                words_i = set(re.findall(r'\b\w{4,}\b', titles[i]))
                words_j = set(re.findall(r'\b\w{4,}\b', titles[j]))
                
                if words_i and words_j:
                    similarity = len(words_i & words_j) / len(words_i | words_j)
                    if similarity > 0.5:  # 50% word overlap
                        similar_pairs += 1
        
        similarity_ratio = (similar_pairs / total_pairs * 100) if total_pairs > 0 else 0
        
        # Analyze view performance decline
        sorted_videos = sorted([v for v in self.videos if v.get('published_at')], 
                              key=lambda x: self._parse_date(x.get('published_at')) or datetime.min,
                              reverse=True)
        
        if len(sorted_videos) >= 10:
            recent_avg_views = statistics.mean([v.get('view_count', 0) or 0 for v in sorted_videos[:5]])
            older_avg_views = statistics.mean([v.get('view_count', 0) or 0 for v in sorted_videos[5:10]])
            
            if older_avg_views > 0:
                decline_rate = ((older_avg_views - recent_avg_views) / older_avg_views) * 100
            else:
                decline_rate = 0
        else:
            decline_rate = 0
        
        # Calculate saturation risk (higher similarity + decline = higher risk)
        saturation_score = (similarity_ratio * 0.6) + (max(decline_rate, 0) * 0.4)
        
        risk_level = 'High' if saturation_score >= 60 else 'Medium' if saturation_score >= 30 else 'Low'
        
        return {
            'score': round(saturation_score, 2),
            'level': risk_level,
            'risk': risk_level,
            'similarity_ratio': round(similarity_ratio, 2),
            'performance_decline': round(decline_rate, 2)
        }
    
    def _detect_replicable_formula(self) -> Dict[str, Any]:
        """Detect replicable content formulas."""
        # Find patterns in top-performing videos
        top_videos = sorted(self.videos, 
                           key=lambda x: x.get('view_count', 0) or 0, 
                           reverse=True)[:10]
        
        if not top_videos:
            return {'formulas': [], 'detected': False}
        
        # Analyze common patterns in top videos
        title_patterns = []
        common_words = []
        avg_duration = 0
        
        for video in top_videos:
            title = (video.get('title', '') or '').lower()
            title_patterns.append(title)
            
            words = re.findall(r'\b\w{4,}\b', title)
            common_words.extend(words)
            
            duration = video.get('duration_seconds', 0) or 0
            avg_duration += duration
        
        avg_duration = avg_duration / len(top_videos) if top_videos else 0
        
        # Find most common words
        word_freq = Counter(common_words)
        top_words = [word for word, count in word_freq.most_common(5)]
        
        # Detect formula patterns
        formulas = []
        
        # Pattern 1: Title structure
        if top_words:
            formulas.append({
                'type': 'Title Keywords',
                'pattern': f"Use keywords: {', '.join(top_words[:3])}",
                'confidence': min(100, len(top_words) * 20),
                'applied_in': len([v for v in top_videos if any(word in (v.get('title', '') or '').lower() for word in top_words)])
            })
        
        # Pattern 2: Video length
        if avg_duration > 0:
            duration_category = 'Long-form' if avg_duration > 600 else 'Medium' if avg_duration > 180 else 'Short'
            formulas.append({
                'type': 'Video Length',
                'pattern': f"Optimal length: {duration_category} ({round(avg_duration/60, 1)} min average)",
                'confidence': 75,
                'applied_in': len([v for v in top_videos if abs((v.get('duration_seconds', 0) or 0) - avg_duration) < avg_duration * 0.3])
            })
        
        # Pattern 3: Upload frequency (if we have dates)
        videos_with_dates = [v for v in top_videos if v.get('published_at')]
        if len(videos_with_dates) >= 3:
            dates = sorted([self._parse_date(v.get('published_at')) for v in videos_with_dates if self._parse_date(v.get('published_at'))])
            if len(dates) >= 2:
                avg_days_between = statistics.mean([(dates[i+1] - dates[i]).days for i in range(len(dates)-1)])
                formulas.append({
                    'type': 'Upload Frequency',
                    'pattern': f"Upload every {round(avg_days_between, 1)} days on average",
                    'confidence': 60,
                    'applied_in': len(videos_with_dates)
                })
        
        return {
            'formulas': formulas,
            'detected': len(formulas) > 0,
            'top_performing_videos_count': len(top_videos),
            'replicability_score': round(statistics.mean([f['confidence'] for f in formulas]), 2) if formulas else 0
        }
    
    def _days_ago(self, date_value) -> int:
        """Calculate days ago from a date."""
        if not date_value:
            return 9999
        
        date = self._parse_date(date_value)
        if date is None:
            return 9999
        
        return (datetime.now() - date).days
    
    def _parse_date(self, date_value) -> Optional[datetime]:
        """Parse a date value to datetime."""
        if not date_value:
            return None
        
        if isinstance(date_value, datetime):
            result = date_value
        elif isinstance(date_value, str):
            try:
                result = datetime.fromisoformat(date_value.replace('Z', '+00:00'))
            except:
                return None
        else:
            return None
        
        # Remove timezone for consistency
        if result.tzinfo:
            result = result.replace(tzinfo=None)
        
        return result
    
    def _empty_response(self) -> Dict[str, Any]:
        """Return empty response structure."""
        return {
            'niche_detection': {'primary_niche': 'Unknown', 'confidence': 0},
            'topic_revenue_mapping': {},
            'keyword_revenue_predictor': {'top_keywords': []},
            'cluster_revenue_analysis': {'clusters': []},
            'title_pattern_analysis': {'patterns': []},
            'thumbnail_impact_score': {'average_score': 0},
            'content_consistency_score': {'score': 0},
            'trend_adoption_index': {'index': 0},
            'saturation_risk_score': {'score': 0},
            'replicable_formula': {'formulas': []},
            'summary': {}
        }


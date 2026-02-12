"""Growth Advisor service based on TubeBuddy best practices."""
from typing import List, Dict, Any
from collections import Counter
import re
from app.utils.logging import get_logger

logger = get_logger(__name__)


class GrowthAdvisor:
    """Analyze channel for growth opportunities based on proven strategies."""
    
    def analyze_channel_growth(self, videos: List[Dict[str, Any]], analysis_results: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comprehensive growth analysis based on TubeBuddy recommendations.
        
        Analyzes:
        1. Channel Identity & Through Line
        2. CTR Optimization (Thumbnails & Titles)
        3. Repeatable Formats
        4. Description Optimization
        """
        if not videos:
            return self._empty_growth_analysis()
        
        try:
            # Analyze channel identity/through line
            identity_analysis = self._analyze_channel_identity(videos, analysis_results)
            
            # Analyze CTR potential (thumbnails & titles)
            ctr_analysis = self._analyze_ctr_optimization(videos, analysis_results)
            
            # Analyze repeatable formats
            format_analysis = self._analyze_repeatable_formats(videos)
            
            # Analyze descriptions
            description_analysis = self._analyze_descriptions(videos)
            
            # Calculate overall growth score
            growth_score = self._calculate_growth_score(
                identity_analysis, ctr_analysis, format_analysis, description_analysis
            )
            
            # Generate action plan
            action_plan = self._generate_action_plan(
                identity_analysis, ctr_analysis, format_analysis, description_analysis
            )
            
            # Generate recommendations
            recommendations = self._generate_recommendations(
                identity_analysis, ctr_analysis, format_analysis, description_analysis, videos
            )
            
            return {
                'growth_score': growth_score,
                'identity_analysis': identity_analysis,
                'ctr_analysis': ctr_analysis,
                'format_analysis': format_analysis,
                'description_analysis': description_analysis,
                'action_plan': action_plan,
                'recommendations': recommendations
            }
            
        except Exception as e:
            logger.error("Error in growth analysis", error=str(e), exc_info=True)
            return self._empty_growth_analysis()
    
    def _analyze_channel_identity(self, videos: List[Dict[str, Any]], analysis_results: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze channel identity and through line consistency."""
        if not videos:
            return {
                'score': 0,
                'has_clear_identity': False,
                'topic_diversity': 0,
                'through_line': None,
                'issues': ['No videos to analyze'],
                'recommendations': []
            }
        
        # Extract topics from titles and descriptions
        topics = []
        keywords = []
        
        for video in videos[:50]:  # Analyze top 50 videos
            title = video.get('title', '').lower()
            description = video.get('description', '').lower()[:500]
            
            # Extract keywords
            title_words = self._extract_keywords(title)
            keywords.extend(title_words)
            
            # Identify topic patterns
            topics.append({
                'title': video.get('title', ''),
                'keywords': title_words[:5]  # Top 5 keywords per video
            })
        
        # Calculate topic diversity
        all_keywords = [kw for topic in topics for kw in topic['keywords']]
        keyword_counts = Counter(all_keywords)
        unique_keywords = len(keyword_counts)
        total_keywords = len(all_keywords)
        diversity_ratio = unique_keywords / total_keywords if total_keywords > 0 else 0
        
        # Identify through line (most common keywords)
        top_keywords = [kw for kw, count in keyword_counts.most_common(10)]
        
        # Check if there's a clear through line
        # If top 5 keywords appear in >40% of videos, there's a through line
        through_line_strength = 0
        if top_keywords:
            videos_with_top_keywords = sum(
                1 for topic in topics 
                if any(kw in topic['keywords'] for kw in top_keywords[:5])
            )
            through_line_strength = videos_with_top_keywords / len(topics) if topics else 0
        
        # Score calculation
        # High score = low diversity (focused) + high through line strength
        identity_score = (through_line_strength * 0.7) + ((1 - min(diversity_ratio, 0.8)) * 0.3) * 100
        
        has_clear_identity = through_line_strength >= 0.4 and identity_score >= 60
        
        issues = []
        recommendations = []
        
        if not has_clear_identity:
            issues.append("Your channel lacks a clear through line - topics are too scattered")
            issues.append(f"Only {through_line_strength*100:.0f}% of videos share common themes")
            recommendations.append("Define a clear through line (e.g., 'budget filmmaking', 'tech for gamers')")
            recommendations.append("Focus on 2-3 core topics that connect all your content")
            recommendations.append("Study successful channels in your space to see their through line")
        else:
            recommendations.append(f"Your channel has a clear focus on: {', '.join(top_keywords[:3])}")
            recommendations.append("Continue building on this through line for consistent growth")
        
        if diversity_ratio > 0.7:
            issues.append("Topic diversity is too high - viewers don't know what to expect")
            recommendations.append("Narrow your focus to build a recognizable channel identity")
        
        return {
            'score': round(identity_score, 1),
            'has_clear_identity': has_clear_identity,
            'topic_diversity': round(diversity_ratio * 100, 1),
            'through_line_strength': round(through_line_strength * 100, 1),
            'top_keywords': top_keywords[:10],
            'through_line': ', '.join(top_keywords[:3]) if top_keywords else None,
            'issues': issues,
            'recommendations': recommendations
        }
    
    def _analyze_ctr_optimization(self, videos: List[Dict[str, Any]], analysis_results: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze CTR optimization potential (thumbnails and titles)."""
        if not videos:
            return {
                'score': 0,
                'title_analysis': {},
                'thumbnail_analysis': {},
                'issues': [],
                'recommendations': []
            }
        
        # Analyze titles
        titles = [v.get('title', '') for v in videos[:30]]
        title_lengths = [len(t) for t in titles if t]
        avg_title_length = sum(title_lengths) / len(title_lengths) if title_lengths else 0
        
        # Check for hooks
        hooks_found = {
            'how_to': sum(1 for t in titles if 'how to' in t.lower() or 'how-to' in t.lower()),
            'number': sum(1 for t in titles if re.search(r'\d+', t)),
            'question': sum(1 for t in titles if '?' in t),
            'you': sum(1 for t in titles if 'you' in t.lower() or 'your' in t.lower()),
        }
        
        hook_usage_rate = sum(hooks_found.values()) / len(titles) if titles else 0
        
        # Title length score (optimal: 40-60 characters)
        title_length_score = 0
        optimal_length_count = sum(1 for l in title_lengths if 40 <= l <= 60)
        if title_lengths:
            title_length_score = (optimal_length_count / len(title_lengths)) * 100
        
        # Analyze thumbnails (from analysis_results if available)
        thumbnail_analysis = analysis_results.get('thumbnails', {})
        dominant_colors = thumbnail_analysis.get('dominant_colors', [])
        has_faces = thumbnail_analysis.get('face_detection_rate', 0)
        contrast_score = thumbnail_analysis.get('avg_contrast', 0)
        
        # Calculate CTR score
        ctr_score = (
            (title_length_score * 0.3) +
            (hook_usage_rate * 100 * 0.3) +
            (has_faces * 0.2) +
            (min(contrast_score / 10, 1) * 100 * 0.2)
        )
        
        issues = []
        recommendations = []
        
        if title_length_score < 50:
            issues.append(f"Only {title_length_score:.0f}% of titles are optimal length (40-60 characters)")
            recommendations.append("Keep titles between 40-60 characters for better CTR")
        
        if hook_usage_rate < 0.5:
            issues.append(f"Only {hook_usage_rate*100:.0f}% of titles use proven hooks")
            recommendations.append("Add hooks like 'How to', numbers, questions, or 'You' to titles")
            recommendations.append("Design thumbnails and titles FIRST, then create the video")
        
        if has_faces < 0.3:
            issues.append("Few thumbnails include faces - faces increase CTR")
            recommendations.append("Include faces in thumbnails when possible")
            recommendations.append("Use high-contrast colors to make thumbnails pop")
        
        if contrast_score < 5:
            recommendations.append("Increase thumbnail contrast for better visibility in feeds")
        
        recommendations.append("Test multiple thumbnail/title combinations - swap if CTR < 5%")
        recommendations.append("Aim for 10%+ CTR to trigger YouTube's algorithm")
        
        return {
            'score': round(ctr_score, 1),
            'title_analysis': {
                'avg_length': round(avg_title_length, 1),
                'optimal_length_rate': round(title_length_score, 1),
                'hooks_found': hooks_found,
                'hook_usage_rate': round(hook_usage_rate * 100, 1)
            },
            'thumbnail_analysis': {
                'has_faces_rate': round(has_faces * 100, 1),
                'contrast_score': round(contrast_score, 1),
                'dominant_colors': dominant_colors[:5]
            },
            'issues': issues,
            'recommendations': recommendations
        }
    
    def _analyze_repeatable_formats(self, videos: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze if channel uses repeatable formats."""
        if not videos:
            return {
                'score': 0,
                'formats_identified': [],
                'format_consistency': 0,
                'issues': [],
                'recommendations': []
            }
        
        # Identify format patterns from titles
        formats = []
        for video in videos[:50]:
            title = video.get('title', '').lower()
            
            # Detect format patterns
            format_type = None
            if any(word in title for word in ['tutorial', 'how to', 'guide', 'step by step']):
                format_type = 'Tutorial/Guide'
            elif any(word in title for word in ['review', 'unboxing', 'first impressions']):
                format_type = 'Review/Unboxing'
            elif any(word in title for word in ['vs', 'comparison', 'versus']):
                format_type = 'Comparison'
            elif any(word in title for word in ['top', 'best', 'list']):
                format_type = 'List/Top X'
            elif any(word in title for word in ['challenge', 'series', 'episode']):
                format_type = 'Series/Challenge'
            elif '?' in title:
                format_type = 'Q&A/Explainer'
            else:
                format_type = 'Other'
            
            formats.append({
                'type': format_type,
                'title': video.get('title', ''),
                'views': video.get('view_count', 0)
            })
        
        # Count format frequency
        format_counts = Counter(f['type'] for f in formats)
        total_formats = len(formats)
        
        # Calculate consistency (if top 3 formats make up >60% of content)
        top_formats = format_counts.most_common(3)
        top_format_count = sum(count for _, count in top_formats)
        format_consistency = (top_format_count / total_formats) if total_formats > 0 else 0
        
        # Calculate average views per format
        format_performance = {}
        for format_type in format_counts.keys():
            format_videos = [f for f in formats if f['type'] == format_type]
            avg_views = sum(f['views'] for f in format_videos) / len(format_videos) if format_videos else 0
            format_performance[format_type] = {
                'count': format_counts[format_type],
                'avg_views': round(avg_views, 0),
                'percentage': round((format_counts[format_type] / total_formats) * 100, 1)
            }
        
        # Score calculation
        format_score = format_consistency * 100
        
        issues = []
        recommendations = []
        
        if format_consistency < 0.6:
            issues.append("Channel lacks consistent formats - content is too varied")
            issues.append(f"Top 3 formats only make up {format_consistency*100:.0f}% of content")
            recommendations.append("Build 2-3 repeatable formats and produce 5+ episodes of each")
            recommendations.append("Study successful channels in your niche to identify format patterns")
        else:
            top_format = top_formats[0][0] if top_formats else None
            recommendations.append(f"Your top format is '{top_format}' - consider doubling down")
        
        # Identify best performing format
        if format_performance:
            best_format = max(format_performance.items(), key=lambda x: x[1]['avg_views'])
            recommendations.append(f"'{best_format[0]}' performs best ({format_performance[best_format[0]]['avg_views']:.0f} avg views) - create more")
        
        recommendations.append("Create formats like TV series - predictable structure, fresh content")
        recommendations.append("Track which formats gain subs and engagement, cancel underperformers")
        
        return {
            'score': round(format_score, 1),
            'formats_identified': [
                {
                    'type': fmt_type,
                    'count': data['count'],
                    'avg_views': data['avg_views'],
                    'percentage': data['percentage']
                }
                for fmt_type, data in format_performance.items()
            ],
            'format_consistency': round(format_consistency * 100, 1),
            'top_formats': [fmt for fmt, _ in top_formats[:3]],
            'issues': issues,
            'recommendations': recommendations
        }
    
    def _analyze_descriptions(self, videos: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze description optimization for discoverability."""
        if not videos:
            return {
                'score': 0,
                'avg_length': 0,
                'keyword_usage': 0,
                'issues': [],
                'recommendations': []
            }
        
        descriptions = [v.get('description', '') for v in videos[:30]]
        description_lengths = [len(d) for d in descriptions if d]
        avg_length = sum(description_lengths) / len(description_lengths) if description_lengths else 0
        
        # Check for keywords in descriptions (first 200 chars are most important)
        keyword_usage = 0
        for video in videos[:30]:
            title = video.get('title', '').lower()
            description = video.get('description', '').lower()[:200]
            
            # Extract main keywords from title
            title_keywords = self._extract_keywords(title)[:3]
            if title_keywords and description:
                # Check if title keywords appear in description
                if any(kw in description for kw in title_keywords):
                    keyword_usage += 1
        
        keyword_usage_rate = keyword_usage / len(videos[:30]) if videos else 0
        
        # Optimal description length: 200+ characters
        optimal_length_count = sum(1 for l in description_lengths if l >= 200)
        optimal_length_rate = (optimal_length_count / len(description_lengths)) if description_lengths else 0
        
        # Score calculation
        description_score = (
            (optimal_length_rate * 0.5) +
            (keyword_usage_rate * 0.5)
        ) * 100
        
        issues = []
        recommendations = []
        
        if optimal_length_rate < 0.7:
            issues.append(f"Only {optimal_length_rate*100:.0f}% of descriptions meet minimum length (200+ chars)")
            recommendations.append("Write descriptions of at least 200 characters for better discoverability")
        
        if keyword_usage_rate < 0.6:
            issues.append(f"Only {keyword_usage_rate*100:.0f}% of descriptions include title keywords")
            recommendations.append("Include your title's main keywords in the first 200 characters of descriptions")
        
        recommendations.append("Use the first 200 characters to hook viewers and include key terms")
        recommendations.append("Add timestamps, links, and CTAs in descriptions")
        recommendations.append("Include related keywords naturally throughout the description")
        
        return {
            'score': round(description_score, 1),
            'avg_length': round(avg_length, 0),
            'optimal_length_rate': round(optimal_length_rate * 100, 1),
            'keyword_usage_rate': round(keyword_usage_rate * 100, 1),
            'issues': issues,
            'recommendations': recommendations
        }
    
    def _calculate_growth_score(self, identity: Dict, ctr: Dict, formats: Dict, descriptions: Dict) -> float:
        """Calculate overall growth health score."""
        return round(
            (identity['score'] * 0.3) +
            (ctr['score'] * 0.35) +
            (formats['score'] * 0.2) +
            (descriptions['score'] * 0.15),
            1
        )
    
    def _generate_action_plan(self, identity: Dict, ctr: Dict, formats: Dict, descriptions: Dict) -> List[str]:
        """Generate 3-step action plan."""
        plan = []
        
        # Step 1: Based on identity
        if identity['score'] < 60:
            plan.append({
                'step': 1,
                'title': 'Define Your Through Line',
                'description': identity['recommendations'][0] if identity['recommendations'] else 'Establish a clear channel identity',
                'priority': 'high'
            })
        else:
            plan.append({
                'step': 1,
                'title': 'Strengthen Your Through Line',
                'description': f"Continue focusing on: {identity.get('through_line', 'your core topics')}",
                'priority': 'medium'
            })
        
        # Step 2: Based on CTR
        if ctr['score'] < 60:
            plan.append({
                'step': 2,
                'title': 'Optimize Thumbnails & Titles',
                'description': 'Design click-worthy thumbnails and titles FIRST, then create videos. Test and swap if CTR < 5%',
                'priority': 'high'
            })
        else:
            plan.append({
                'step': 2,
                'title': 'Maintain CTR Excellence',
                'description': 'Keep testing thumbnails and titles. Aim for 10%+ CTR to trigger algorithm',
                'priority': 'medium'
            })
        
        # Step 3: Based on formats
        if formats['score'] < 60:
            plan.append({
                'step': 3,
                'title': 'Build Repeatable Formats',
                'description': 'Create 2-3 repeatable formats and produce 5+ episodes of each before changing course',
                'priority': 'high'
            })
        else:
            top_format = formats.get('top_formats', ['your best format'])[0] if formats.get('top_formats') else 'your best format'
            plan.append({
                'step': 3,
                'title': 'Double Down on Winning Formats',
                'description': f"Continue with '{top_format}' format and track performance metrics",
                'priority': 'medium'
            })
        
        return plan
    
    def _generate_recommendations(self, identity: Dict, ctr: Dict, formats: Dict, descriptions: Dict, videos: List[Dict]) -> List[Dict[str, Any]]:
        """Generate personalized growth recommendations."""
        recommendations = []
        
        # Combine all recommendations
        all_recs = (
            identity.get('recommendations', []) +
            ctr.get('recommendations', []) +
            formats.get('recommendations', []) +
            descriptions.get('recommendations', [])
        )
        
        # Add channel-specific recommendations
        if videos:
            total_views = sum(v.get('view_count', 0) for v in videos[:10])
            avg_views = total_views / min(10, len(videos))
            
            if avg_views < 1000:
                recommendations.append({
                    'category': 'Growth Strategy',
                    'title': 'Focus on Discoverability',
                    'description': 'Your videos need better discoverability. Prioritize SEO, thumbnails, and titles.',
                    'priority': 'high'
                })
        
        # Add general best practices
        recommendations.extend([
            {
                'category': 'Best Practice',
                'title': 'Monitor CTR in First 48 Hours',
                'description': 'Check YouTube Studio Analytics → Reach tab. If CTR < 5%, swap thumbnail/title immediately.',
                'priority': 'high'
            },
            {
                'category': 'Best Practice',
                'title': 'Consistency Beats Perfection',
                'description': 'Upload consistently on your best days/times. Regular uploads build audience expectations.',
                'priority': 'medium'
            }
        ])
        
        return recommendations
    
    def _extract_keywords(self, text: str) -> List[str]:
        """Extract meaningful keywords from text."""
        if not text:
            return []
        
        # Remove common stop words
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what', 'which', 'who', 'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just'}
        
        # Extract words (3+ characters, alphanumeric)
        words = re.findall(r'\b[a-z]{3,}\b', text.lower())
        keywords = [w for w in words if w not in stop_words]
        
        return keywords
    
    def _empty_growth_analysis(self) -> Dict[str, Any]:
        """Return empty growth analysis structure."""
        return {
            'growth_score': 0,
            'identity_analysis': {'score': 0, 'issues': [], 'recommendations': []},
            'ctr_analysis': {'score': 0, 'issues': [], 'recommendations': []},
            'format_analysis': {'score': 0, 'issues': [], 'recommendations': []},
            'description_analysis': {'score': 0, 'issues': [], 'recommendations': []},
            'action_plan': [],
            'recommendations': []
        }


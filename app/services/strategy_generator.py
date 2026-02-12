"""Generate replicable strategy blueprint."""
from typing import Dict, Any, List
from app.utils.logging import get_logger

logger = get_logger(__name__)


class StrategyGenerator:
    """Generate step-by-step strategy blueprint."""
    
    def __init__(
        self,
        timing_analysis: Dict[str, Any],
        frequency_analysis: Dict[str, Any],
        metadata_analysis: Dict[str, Any],
        topic_clusters: List[Dict[str, Any]],
        engagement_analysis: Dict[str, Any],
        shorts_long_comparison: Dict[str, Any],
        thumbnail_analysis: Dict[str, Any],
        ranking_signals: Dict[str, Any],
    ):
        self.timing = timing_analysis or {}
        self.frequency = frequency_analysis or {}
        self.metadata = metadata_analysis or {}
        self.topics = topic_clusters or []
        self.engagement = engagement_analysis or {}
        self.shorts_long = shorts_long_comparison or {}
        self.thumbnails = thumbnail_analysis or {}
        self.ranking = ranking_signals or {}
    
    def generate(self) -> Dict[str, Any]:
        """Generate complete strategy blueprint."""
        return {
            'upload_schedule': self._generate_upload_schedule(),
            'content_strategy': self._generate_content_strategy(),
            'title_formula': self._generate_title_formula(),
            'thumbnail_guidelines': self._generate_thumbnail_guidelines(),
            'engagement_tactics': self._generate_engagement_tactics(),
            'topic_focus': self._generate_topic_focus(),
            'step_by_step_playbook': self._generate_playbook(),
        }
    
    def _generate_upload_schedule(self) -> Dict[str, Any]:
        """Generate upload schedule recommendations."""
        best_days = self.timing.get('best_upload_days', [])
        best_hours = self.timing.get('best_upload_hours', [])
        avg_per_week = self.frequency.get('avg_uploads_per_week', 0)
        
        return {
            'recommended_days': best_days[:3] if best_days else ['Tuesday', 'Thursday', 'Friday'],
            'recommended_hours': best_hours[:3] if best_hours else ['18:00', '20:00', '21:00'],
            'target_uploads_per_week': round(avg_per_week, 1),
            'consistency_score': self.frequency.get('upload_consistency_score', 0),
        }
    
    def _generate_content_strategy(self) -> Dict[str, Any]:
        """Generate content strategy recommendations."""
        shorts_efficiency = self.shorts_long.get('shorts_view_efficiency', 0)
        long_efficiency = self.shorts_long.get('long_view_efficiency', 0)
        
        strategy = {
            'shorts_recommended': shorts_efficiency > long_efficiency * 0.5,
            'long_form_recommended': long_efficiency > 0,
            'optimal_mix': 'balanced' if abs(shorts_efficiency - long_efficiency) < long_efficiency * 0.3 else 'shorts_focused' if shorts_efficiency > long_efficiency else 'long_focused',
        }
        
        return strategy
    
    def _generate_title_formula(self) -> str:
        """Generate title formula based on patterns."""
        hooks = self.metadata.get('hook_styles', {})
        top_hook = max(hooks.items(), key=lambda x: x[1])[0] if hooks else 'how_to'
        
        title_length = self.metadata.get('title_length_stats', {}).get('mean', 50)
        optimal_length = f"{int(title_length - 10)}-{int(title_length + 10)} characters"
        
        capitalization = self.metadata.get('capitalization_patterns', {})
        top_cap = max(capitalization.items(), key=lambda x: x[1])[0] if capitalization else 'title_case'
        
        formula_parts = [
            f"Use {top_hook.replace('_', ' ')} hooks",
            f"Keep titles {optimal_length}",
            f"Use {top_cap.replace('_', ' ')} capitalization",
        ]
        
        if self.metadata.get('emoji_usage_frequency', 0) > 0.3:
            formula_parts.append("Include emojis strategically")
        
        return " | ".join(formula_parts)
    
    def _generate_thumbnail_guidelines(self) -> str:
        """Generate thumbnail guidelines."""
        guidelines = []
        
        colors = self.thumbnails.get('dominant_colors', [])
        if colors:
            guidelines.append(f"Use dominant colors: {', '.join(colors[:3])}")
        
        if self.thumbnails.get('face_presence_rate', 0) > 0.5:
            guidelines.append("Include faces in thumbnails")
        
        brightness = self.thumbnails.get('brightness_avg', 0.5)
        if brightness > 0.6:
            guidelines.append("Use bright, vibrant thumbnails")
        elif brightness < 0.4:
            guidelines.append("Use darker, moody thumbnails")
        
        contrast = self.thumbnails.get('contrast_avg', 0.3)
        if contrast > 0.4:
            guidelines.append("High contrast for visibility")
        
        return " | ".join(guidelines) if guidelines else "Follow standard thumbnail best practices"
    
    def _generate_engagement_tactics(self) -> List[str]:
        """Generate engagement tactics."""
        tactics = []
        
        if self.engagement.get('question_in_title_frequency', 0) > 0.3:
            tactics.append("Use questions in titles to drive engagement")
        
        cta_frequency = self.engagement.get('cta_phrases_frequency', 0)
        if cta_frequency > 0.5:
            top_ctas = self.engagement.get('top_cta_phrases', [])
            if top_ctas:
                tactics.append(f"Include CTAs like: {', '.join(top_ctas[:3])}")
        
        like_rate = self.engagement.get('avg_like_rate', 0)
        if like_rate > 0.02:
            tactics.append("High like rate suggests strong content quality - maintain consistency")
        
        return tactics if tactics else ["Focus on creating valuable, engaging content"]
    
    def _generate_topic_focus(self) -> List[str]:
        """Generate topic focus recommendations."""
        if not self.topics:
            return []
        
        # Get top 3 performing clusters
        top_clusters = sorted(self.topics, key=lambda x: x.get('avg_views', 0), reverse=True)[:3]
        
        focus_topics = []
        for cluster in top_clusters:
            keywords = cluster.get('topic_keywords', [])
            if keywords:
                focus_topics.append(f"{', '.join(keywords[:5])}")
        
        return focus_topics
    
    def _generate_playbook(self) -> List[str]:
        """Generate step-by-step playbook."""
        playbook = [
            "1. Upload Schedule:",
            f"   - Upload on: {', '.join(self._generate_upload_schedule()['recommended_days'])}",
            f"   - Best times: {', '.join(self._generate_upload_schedule()['recommended_hours'])}",
            f"   - Target: {self._generate_upload_schedule()['target_uploads_per_week']} videos per week",
            "",
            "2. Content Strategy:",
        ]
        
        content_strategy = self._generate_content_strategy()
        if content_strategy['shorts_recommended']:
            playbook.append("   - Focus on Shorts for higher view efficiency")
        if content_strategy['long_form_recommended']:
            playbook.append("   - Include long-form content for depth")
        
        playbook.extend([
            "",
            "3. Title Strategy:",
            f"   - {self._generate_title_formula()}",
            "",
            "4. Thumbnail Strategy:",
            f"   - {self._generate_thumbnail_guidelines()}",
            "",
            "5. Engagement Tactics:",
        ])
        
        for tactic in self._generate_engagement_tactics():
            playbook.append(f"   - {tactic}")
        
        playbook.extend([
            "",
            "6. Topic Focus:",
        ])
        
        topics = self._generate_topic_focus()
        if topics:
            for i, topic in enumerate(topics, 1):
                playbook.append(f"   - Cluster {i}: {topic}")
        else:
            playbook.append("   - Analyze top-performing videos for topic patterns")
        
        return playbook


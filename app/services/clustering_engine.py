"""Topic clustering using TF-IDF and KMeans."""
import pandas as pd
import numpy as np
from typing import List, Dict, Any
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.metrics.pairwise import cosine_similarity
from collections import Counter
from app.utils.logging import get_logger

logger = get_logger(__name__)


class ClusteringEngine:
    """Topic clustering engine for video content."""
    
    def __init__(self, videos: List[Dict[str, Any]], n_clusters: int = 5):
        self.videos = videos
        self.n_clusters = min(n_clusters, len(videos)) if videos else 5
        self.vectorizer = None
        self.kmeans = None
        self.cluster_labels = None
    
    def analyze(self) -> List[Dict[str, Any]]:
        """Perform topic clustering analysis."""
        if not self.videos or len(self.videos) < self.n_clusters:
            return []
        
        # Prepare text data
        texts = self._prepare_texts()
        
        if not texts:
            return []
        
        # Vectorize
        self.vectorizer = TfidfVectorizer(
            max_features=100,
            stop_words='english',
            ngram_range=(1, 2),
            min_df=2
        )
        
        try:
            tfidf_matrix = self.vectorizer.fit_transform(texts)
        except ValueError as e:
            logger.warning("TF-IDF vectorization failed", error=str(e))
            return []
        
        # Cluster
        self.kmeans = KMeans(
            n_clusters=self.n_clusters,
            random_state=42,
            n_init=10
        )
        
        try:
            self.cluster_labels = self.kmeans.fit_predict(tfidf_matrix)
        except Exception as e:
            logger.warning("Clustering failed", error=str(e))
            return []
        
        # Analyze clusters
        return self._analyze_clusters()
    
    def _prepare_texts(self) -> List[str]:
        """Prepare text data from videos."""
        texts = []
        
        for video in self.videos:
            # Combine title, description, and tags
            title = video.get('title', '')
            description = video.get('description', '')[:500]  # Limit description length
            tags = ' '.join(video.get('tags', []))
            
            combined = f"{title} {description} {tags}".strip()
            if combined:
                texts.append(combined)
            else:
                texts.append("")  # Placeholder for empty content
        
        return texts
    
    def _analyze_clusters(self) -> List[Dict[str, Any]]:
        """Analyze each cluster and extract insights."""
        clusters = []
        
        for cluster_id in range(self.n_clusters):
            cluster_videos = [
                (i, self.videos[i])
                for i, label in enumerate(self.cluster_labels)
                if label == cluster_id
            ]
            
            if not cluster_videos:
                continue
            
            video_indices, cluster_video_data = zip(*cluster_videos)
            
            # Calculate cluster statistics
            views = [v.get('view_count', 0) for v in cluster_video_data]
            likes = [v.get('like_count', 0) for v in cluster_video_data]
            comments = [v.get('comment_count', 0) for v in cluster_video_data]
            
            avg_views = np.mean(views) if views else 0
            avg_engagement = self._calculate_engagement_rate(cluster_video_data)
            
            # Extract keywords
            keywords = self._extract_cluster_keywords(cluster_id)
            
            # Get top performing videos
            top_videos = self._get_top_videos(cluster_video_data, video_indices, top_n=5)
            
            clusters.append({
                'cluster_id': cluster_id,
                'topic_keywords': keywords,
                'video_count': len(cluster_video_data),
                'avg_views': float(avg_views),
                'avg_engagement_rate': float(avg_engagement),
                'top_videos': top_videos,
            })
        
        # Sort by average views
        clusters.sort(key=lambda x: x['avg_views'], reverse=True)
        
        return clusters
    
    def _extract_cluster_keywords(self, cluster_id: int) -> List[str]:
        """Extract representative keywords for a cluster."""
        if self.vectorizer is None or self.kmeans is None:
            return []
        
        # Get cluster center
        cluster_center = self.kmeans.cluster_centers_[cluster_id]
        
        # Get feature names
        feature_names = self.vectorizer.get_feature_names_out()
        
        # Get top terms
        top_indices = cluster_center.argsort()[-10:][::-1]
        keywords = [feature_names[i] for i in top_indices]
        
        return keywords[:10]
    
    def _calculate_engagement_rate(self, videos: List[Dict[str, Any]]) -> float:
        """Calculate average engagement rate for videos."""
        if not videos:
            return 0.0
        
        engagement_rates = []
        for video in videos:
            views = video.get('view_count', 0)
            if views == 0:
                continue
            
            likes = video.get('like_count', 0)
            comments = video.get('comment_count', 0)
            engagement = (likes + comments) / views
            engagement_rates.append(engagement)
        
        return np.mean(engagement_rates) if engagement_rates else 0.0
    
    def _get_top_videos(self, videos: List[Dict[str, Any]], indices: tuple, top_n: int = 5) -> List[str]:
        """Get top performing video IDs in cluster."""
        video_scores = [
            (v.get('view_count', 0), v.get('id', ''))
            for v in videos
        ]
        video_scores.sort(reverse=True)
        return [vid for _, vid in video_scores[:top_n] if vid]


"""Thumbnail pattern analysis using OpenCV."""
import cv2
import numpy as np
from typing import List, Dict, Any, Optional
import requests
from io import BytesIO
from PIL import Image
from collections import Counter
from app.utils.logging import get_logger

logger = get_logger(__name__)


class ThumbnailAnalyzer:
    """Analyze thumbnail patterns and characteristics."""
    
    def __init__(self, videos: List[Dict[str, Any]]):
        self.videos = videos
        self.face_cascade = None
        self._load_face_cascade()
    
    def _load_face_cascade(self):
        """Load OpenCV face cascade classifier."""
        try:
            # Try to load the cascade
            cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            self.face_cascade = cv2.CascadeClassifier(cascade_path)
            if self.face_cascade is None or self.face_cascade.empty():
                logger.warning("Face cascade not loaded, face detection disabled")
                self.face_cascade = None
        except Exception as e:
            logger.warning("Failed to load face cascade", error=str(e))
            self.face_cascade = None
        except SystemError as e:
            # OpenCV can cause segfaults in multiprocessing - disable face detection
            logger.warning("OpenCV system error, disabling face detection", error=str(e))
            self.face_cascade = None
    
    def analyze(self) -> Dict[str, Any]:
        """Perform complete thumbnail analysis."""
        if not self.videos:
            return self._empty_result()
        
        thumbnails_data = []
        # Limit to 50 for performance and to avoid memory issues
        for video in self.videos[:50]:
            thumbnail_url = video.get('thumbnail_url')
            if not thumbnail_url:
                continue
            
            try:
                img_data = self._download_thumbnail(thumbnail_url)
                if img_data:
                    analysis = self._analyze_single_thumbnail(img_data)
                    if analysis:
                        thumbnails_data.append(analysis)
            except SystemError as e:
                # OpenCV can cause segfaults - skip this thumbnail
                logger.warning("OpenCV system error, skipping thumbnail", 
                             video_id=video.get('id'), 
                             error=str(e))
                continue
            except Exception as e:
                logger.warning("Failed to analyze thumbnail", 
                             video_id=video.get('id'), 
                             error=str(e))
                continue
        
        if not thumbnails_data:
            return self._empty_result()
        
        return self._aggregate_results(thumbnails_data)
    
    def _download_thumbnail(self, url: str) -> Optional[bytes]:
        """Download thumbnail image."""
        try:
            response = requests.get(url, timeout=5)
            response.raise_for_status()
            return response.content
        except Exception as e:
            logger.warning("Failed to download thumbnail", url=url, error=str(e))
            return None
    
    def _analyze_single_thumbnail(self, img_data: bytes) -> Optional[Dict[str, Any]]:
        """Analyze a single thumbnail image."""
        try:
            # Load image
            img = Image.open(BytesIO(img_data))
            img_array = np.array(img)
            
            # Validate image
            if img_array.size == 0:
                return None
            
            # Convert to BGR for OpenCV
            try:
                if len(img_array.shape) == 3:
                    if img_array.shape[2] == 4:  # RGBA
                        img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGBA2BGR)
                    else:  # RGB
                        img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
                else:
                    img_bgr = cv2.cvtColor(img_array, cv2.COLOR_GRAY2BGR)
            except (SystemError, cv2.error) as e:
                # OpenCV can segfault - skip this image
                logger.warning("OpenCV error converting image", error=str(e))
                return None
            
            # Analyze (wrap each in try/except to prevent segfaults)
            dominant_colors = []
            try:
                dominant_colors = self._extract_dominant_colors(img_bgr)
            except (SystemError, MemoryError, cv2.error):
                pass
            
            has_face = False
            try:
                has_face = self._detect_face(img_bgr)
            except (SystemError, MemoryError, cv2.error):
                pass
            
            text_density = 0.0
            try:
                text_density = self._estimate_text_density(img_bgr)
            except (SystemError, MemoryError, cv2.error):
                pass
            
            brightness = 0.0
            try:
                brightness = self._calculate_brightness(img_bgr)
            except (SystemError, MemoryError, cv2.error):
                pass
            
            contrast = 0.0
            try:
                contrast = self._calculate_contrast(img_bgr)
            except (SystemError, MemoryError, cv2.error):
                pass
            
            return {
                'dominant_colors': dominant_colors,
                'has_face': has_face,
                'text_density': text_density,
                'brightness': brightness,
                'contrast': contrast,
            }
        except (SystemError, MemoryError, OSError) as e:
            # These can cause segfaults - skip silently
            return None
        except Exception as e:
            logger.warning("Failed to analyze thumbnail image", error=str(e))
            return None
    
    def _extract_dominant_colors(self, img: np.ndarray, k: int = 3) -> List[str]:
        """Extract dominant colors using K-means."""
        try:
            if img is None or img.size == 0:
                return []
            
            # Reshape image
            pixels = img.reshape(-1, 3)
            if pixels.size == 0:
                return []
            
            pixels = np.float32(pixels)
            
            # K-means clustering
            criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
            _, labels, centers = cv2.kmeans(pixels, k, None, criteria, 10, cv2.KMEANS_RANDOM_CENTERS)
            
            # Convert to hex
            colors = []
            for center in centers:
                b, g, r = center
                hex_color = f"#{int(r):02x}{int(g):02x}{int(b):02x}"
                colors.append(hex_color)
            
            return colors
        except (SystemError, MemoryError, cv2.error):
            # OpenCV can segfault - return empty
            return []
        except Exception as e:
            logger.warning("Failed to extract dominant colors", error=str(e))
            return []
    
    def _detect_face(self, img: np.ndarray) -> bool:
        """Detect if thumbnail contains a face."""
        if self.face_cascade is None:
            return False
        
        try:
            # Validate image
            if img is None or img.size == 0:
                return False
            
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            if gray is None or gray.size == 0:
                return False
            
            faces = self.face_cascade.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=(30, 30)
            )
            return len(faces) > 0
        except SystemError:
            # OpenCV segfault - return False
            return False
        except Exception as e:
            logger.warning("Face detection failed", error=str(e))
            return False
    
    def _estimate_text_density(self, img: np.ndarray) -> float:
        """Estimate text density in thumbnail (simple edge-based approach)."""
        try:
            if img is None or img.size == 0:
                return 0.0
            
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            if gray is None or gray.size == 0:
                return 0.0
            
            # Apply edge detection
            edges = cv2.Canny(gray, 50, 150)
            
            # Calculate edge density
            edge_pixels = np.sum(edges > 0)
            total_pixels = edges.shape[0] * edges.shape[1]
            density = edge_pixels / total_pixels if total_pixels > 0 else 0.0
            
            return float(density)
        except (SystemError, MemoryError, cv2.error):
            return 0.0
        except Exception as e:
            logger.warning("Text density estimation failed", error=str(e))
            return 0.0
    
    def _calculate_brightness(self, img: np.ndarray) -> float:
        """Calculate average brightness."""
        try:
            if img is None or img.size == 0:
                return 0.0
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            if gray is None or gray.size == 0:
                return 0.0
            return float(np.mean(gray) / 255.0)
        except (SystemError, MemoryError, cv2.error):
            return 0.0
        except Exception:
            return 0.0
    
    def _calculate_contrast(self, img: np.ndarray) -> float:
        """Calculate contrast (standard deviation of pixel values)."""
        try:
            if img is None or img.size == 0:
                return 0.0
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            if gray is None or gray.size == 0:
                return 0.0
            return float(np.std(gray) / 255.0)
        except (SystemError, MemoryError, cv2.error):
            return 0.0
        except Exception:
            return 0.0
    
    def _aggregate_results(self, thumbnails_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Aggregate analysis results."""
        # Dominant colors
        all_colors = []
        for data in thumbnails_data:
            all_colors.extend(data.get('dominant_colors', []))
        color_counter = Counter(all_colors)
        top_colors = [color for color, _ in color_counter.most_common(5)]
        
        # Face presence
        face_count = sum(1 for data in thumbnails_data if data.get('has_face', False))
        face_rate = face_count / len(thumbnails_data) if thumbnails_data else 0.0
        
        # Text density
        text_densities = [data.get('text_density', 0) for data in thumbnails_data]
        avg_text_density = np.mean(text_densities) if text_densities else 0.0
        
        # Brightness
        brightnesses = [data.get('brightness', 0) for data in thumbnails_data]
        avg_brightness = np.mean(brightnesses) if brightnesses else 0.0
        
        # Contrast
        contrasts = [data.get('contrast', 0) for data in thumbnails_data]
        avg_contrast = np.mean(contrasts) if contrasts else 0.0
        
        return {
            'dominant_colors': top_colors,
            'face_presence_rate': float(face_rate),
            'text_density_avg': float(avg_text_density),
            'brightness_avg': float(avg_brightness),
            'contrast_avg': float(avg_contrast),
        }
    
    def _empty_result(self) -> Dict[str, Any]:
        """Return empty result structure."""
        return {
            'dominant_colors': [],
            'face_presence_rate': 0.0,
            'text_density_avg': 0.0,
            'brightness_avg': 0.0,
            'contrast_avg': 0.0,
        }


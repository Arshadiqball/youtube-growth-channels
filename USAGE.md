# Usage Guide

## Setup

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env and add your YouTube API key
   ```

3. **Start Services**
   ```bash
   docker-compose up -d
   ```

4. **Run Database Migrations**
   ```bash
   alembic upgrade head
   ```

5. **Start the System**
   ```bash
   # Option 1: Use the startup script
   ./run.sh
   
   # Option 2: Manual start
   # Terminal 1: API Server
   uvicorn app.main:app --reload
   
   # Terminal 2: Celery Worker
   celery -A app.workers.celery_app worker --loglevel=info
   ```

## API Usage

### 1. Submit Channel for Analysis

```bash
curl -X POST "http://localhost:8000/api/v1/analyze-channel" \
  -H "Content-Type: application/json" \
  -d '{
    "channel_url": "https://youtube.com/@example"
  }'
```

Response:
```json
{
  "job_id": "uuid-here",
  "status": "pending",
  "created_at": "2024-01-01T00:00:00"
}
```

### 2. Check Analysis Status

```bash
curl "http://localhost:8000/api/v1/analysis/{job_id}"
```

Response:
```json
{
  "job_id": "uuid-here",
  "status": "processing",
  "channel_id": "UCxxxxx",
  "created_at": "2024-01-01T00:00:00",
  "completed_at": null
}
```

### 3. Get Analysis Results

```bash
curl "http://localhost:8000/api/v1/analysis/{job_id}/result"
```

Returns complete analysis with:
- Upload timing analysis
- Publishing frequency
- Metadata patterns
- Topic clusters
- Engagement analysis
- Shorts vs Long-form comparison
- Thumbnail analysis
- Ranking signals
- Strategy blueprint
- Chart file paths

## Example Analysis Output

The system provides a comprehensive strategy blueprint:

```json
{
  "strategy_blueprint": {
    "upload_schedule": {
      "recommended_days": ["Tuesday", "Friday"],
      "recommended_hours": ["18:00", "21:00"],
      "target_uploads_per_week": 3.5
    },
    "content_strategy": {
      "shorts_recommended": true,
      "long_form_recommended": true,
      "optimal_mix": "balanced"
    },
    "title_formula": "Use how to hooks | Keep titles 40-60 characters | Use title case capitalization",
    "thumbnail_guidelines": "Use dominant colors: #FF0000, #00FF00 | Include faces in thumbnails | High contrast for visibility",
    "engagement_tactics": [
      "Use questions in titles to drive engagement",
      "Include CTAs like: subscribe, like, comment"
    ],
    "topic_focus": [
      "tutorial, guide, how to, step by step",
      "tips, tricks, secrets, revealed"
    ],
    "step_by_step_playbook": [
      "1. Upload Schedule:",
      "   - Upload on: Tuesday, Friday",
      "   - Best times: 18:00, 21:00",
      "..."
    ]
  }
}
```

## Supported Channel URL Formats

- `https://youtube.com/@channelname`
- `https://youtube.com/channel/UCxxxxx`
- `https://youtube.com/c/channelname`
- `https://youtube.com/user/channelname`

## Notes

- Analysis typically takes 5-15 minutes depending on channel size
- The system analyzes all videos from the channel (configurable via MAX_VIDEOS_TO_ANALYZE in .env, set to None for all videos)
- Charts are saved in `reports/charts/` directory
- Results are cached in the database for quick retrieval


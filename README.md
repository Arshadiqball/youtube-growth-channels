# YouTube Channel Audit & Growth Intelligence System

A production-level SaaS analytics backend for reverse-engineering YouTube channel success patterns.

## Features

- **🌐 Beautiful Web Interface**: Modern, responsive frontend with real-time updates
- **Deep Channel Analysis**: Analyzes all videos from the channel to extract success patterns
- **Upload Timing Intelligence**: Heatmaps and correlation analysis
- **Content Strategy Mining**: Title patterns, metadata analysis, topic clustering
- **Engagement Engineering**: Like/comment rate analysis, CTA detection
- **Shorts vs Long-form Comparison**: Strategy differentiation
- **Thumbnail Analysis**: Color detection, face recognition, text density
- **Ranking Pattern Signals**: Identify overperforming content patterns
- **Interactive Visualizations**: Charts and graphs for all analysis metrics

## Architecture

```
app/
 ├── api/              # FastAPI routes
 ├── services/         # Business logic modules
 ├── workers/          # Celery background tasks
 ├── models/           # Database models
 ├── reports/          # Report generation
 └── utils/            # Utilities
```

## Setup

### Option 1: Manual Setup (Recommended for Development)

See [SETUP_MANUAL.md](SETUP_MANUAL.md) for detailed instructions.

Quick start:
```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Configure environment
cp .env.example .env
# Edit .env with your YouTube API key

# 3. Initialize database
alembic upgrade head

# 4. Start API server (Terminal 1)
./run_manual.sh

# 5. Start Celery worker (Terminal 2)
./run_worker.sh
```

### Option 2: Docker Setup

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your YouTube API key and database credentials
   ```

3. **Start Services**
   ```bash
   docker-compose up -d
   ```

4. **Run Migrations**
   ```bash
   alembic upgrade head
   ```

5. **Start API Server**
   ```bash
   uvicorn app.main:app --reload
   ```

6. **Start Celery Worker**
   ```bash
   celery -A app.workers.celery_app worker --loglevel=info
   ```

## Usage

### Web Interface (Recommended)

1. Start the application:
   ```bash
   ./run_manual.sh
   ```

2. Open your browser:
   ```
   http://localhost:8000
   ```

3. Enter a YouTube channel URL and click "Analyze"

4. View comprehensive results with interactive visualizations

### API Usage

```bash
POST /api/v1/analyze-channel
Content-Type: application/json

{
  "channel_url": "https://youtube.com/@example"
}
```

Response includes:
- Analysis job ID
- Status endpoint for checking progress
- Report download URL when complete

## Tech Stack

- **FastAPI**: Modern async API framework
- **PostgreSQL**: Analytics storage
- **Celery + Redis**: Background processing
- **YouTube Data API v3**: Video data collection
- **scikit-learn**: ML clustering and analysis
- **OpenCV**: Thumbnail image analysis
- **Matplotlib/Seaborn**: Visualization

## Requirements

- **Python 3.11.x** (recommended) or Python 3.12.x
  - ⚠️ **Python 3.14 is NOT recommended** - Celery/billiard compatibility issues may cause SIGSEGV crashes
  - Tested and stable on Python 3.11.9
- PostgreSQL (optional, SQLite supported for development)
- Redis (optional, in-memory broker supported)
- YouTube Data API v3 key

### Python Version Notes

- **Recommended**: Python 3.11.9
- **Supported**: Python 3.12.x
- **Not Recommended**: Python 3.14+ (multiprocessing/Celery stability issues)

If you're using Python 3.14 and experiencing worker crashes, downgrade to Python 3.11:

```bash
pyenv install 3.11.9
pyenv local 3.11.9
# Recreate virtual environment
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

See [WORKER_STABILITY.md](WORKER_STABILITY.md) for detailed troubleshooting.

## License

MIT


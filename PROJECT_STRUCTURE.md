# Project Structure

```
youtube-audit/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI application entry point
│   ├── config.py               # Application configuration
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   └── routes.py           # API endpoints
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── database.py         # SQLAlchemy setup
│   │   └── channel.py          # Database models (Channel, Video, AnalysisJob)
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── requests.py         # Pydantic request schemas
│   │   └── responses.py        # Pydantic response schemas
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── youtube_service.py      # YouTube Data API integration
│   │   ├── timing_analysis.py      # Upload timing intelligence
│   │   ├── frequency_analysis.py   # Publishing frequency analysis
│   │   ├── metadata_miner.py       # Title/metadata pattern mining
│   │   ├── clustering_engine.py    # Topic clustering (TF-IDF + KMeans)
│   │   ├── engagement_model.py     # Engagement analysis
│   │   ├── thumbnail_analyzer.py   # Thumbnail pattern analysis (OpenCV)
│   │   ├── shorts_long_comparison.py  # Shorts vs Long-form comparison
│   │   ├── ranking_signals.py      # Ranking pattern signals
│   │   ├── strategy_generator.py   # Strategy blueprint generation
│   │   └── report_generator.py     # Chart and report generation
│   │
│   ├── workers/
│   │   ├── __init__.py
│   │   ├── celery_app.py       # Celery configuration
│   │   └── tasks.py            # Background analysis tasks
│   │
│   └── utils/
│       ├── __init__.py
│       ├── logging.py          # Structured logging setup
│       └── youtube_parser.py   # YouTube URL parsing utilities
│
├── alembic/
│   ├── versions/
│   │   └── 001_initial_migration.py
│   ├── env.py
│   └── script.py.mako
│
├── reports/
│   └── charts/                 # Generated chart files
│
├── requirements.txt            # Python dependencies
├── docker-compose.yml          # PostgreSQL and Redis setup
├── alembic.ini                 # Alembic configuration
├── .env.example                # Environment variables template
├── .gitignore
├── README.md
├── USAGE.md
├── PROJECT_STRUCTURE.md
└── run.sh                      # Startup script
```

## Key Components

### API Layer (`app/api/`)
- RESTful endpoints for channel analysis
- Job status tracking
- Result retrieval

### Service Layer (`app/services/`)
- **YouTube Service**: Handles API calls with rate limiting and retry logic
- **Analysis Modules**: 8 specialized analysis engines
- **Strategy Generator**: Synthesizes findings into actionable blueprint
- **Report Generator**: Creates visualizations and charts

### Workers (`app/workers/`)
- Celery-based background processing
- Async analysis execution
- Job status management

### Models (`app/models/`)
- SQLAlchemy ORM models
- PostgreSQL integration
- Data persistence

### Analysis Modules

1. **Timing Analysis**: Upload timing patterns, heatmaps, correlations
2. **Frequency Analysis**: Publishing consistency, streaks, growth phases
3. **Metadata Mining**: Title patterns, hooks, keywords, emoji usage
4. **Clustering Engine**: Topic identification using ML
5. **Engagement Model**: Like/comment rates, CTA analysis
6. **Thumbnail Analyzer**: Color, face detection, text density
7. **Shorts/Long Comparison**: Strategy differentiation
8. **Ranking Signals**: Overperforming content patterns

## Data Flow

1. User submits channel URL → API endpoint
2. Job created → Database
3. Celery task queued → Redis
4. Worker fetches videos → YouTube API
5. Analysis modules process data → Results
6. Strategy generated → Blueprint
7. Charts created → Files saved
8. Results stored → Database
9. User retrieves results → API endpoint

## Technology Stack

- **API**: FastAPI (async, modern Python web framework)
- **Database**: PostgreSQL (analytics storage)
- **Queue**: Redis + Celery (background processing)
- **ML**: scikit-learn (clustering, analysis)
- **Image Processing**: OpenCV (thumbnail analysis)
- **Visualization**: Matplotlib, Seaborn (charts)
- **Data Processing**: Pandas, NumPy


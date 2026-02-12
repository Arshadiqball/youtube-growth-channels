#!/bin/bash

# YouTube Channel Audit System - Manual Startup Script (No Docker)

echo "Starting YouTube Channel Audit System (Manual Mode)..."
echo ""

# Check if .env exists or is empty
if [ ! -f .env ] || [ ! -s .env ]; then
    echo "⚠️  Warning: .env file not found or is empty."
    echo "Creating .env file from template..."
    
    # Create .env with defaults
    cat > .env << 'EOF'
# YouTube API Configuration
# Get your API key from: https://console.cloud.google.com/
YOUTUBE_API_KEY=your_youtube_api_key_here

# Database Configuration (SQLite - no setup required)
DATABASE_URL=sqlite:///./youtube_audit.db

# Redis Configuration (in-memory broker - no Redis required)
REDIS_URL=memory://

# Application Settings
APP_ENV=development
LOG_LEVEL=INFO
MAX_VIDEOS_TO_ANALYZE=1000

# API Settings
API_HOST=0.0.0.0
API_PORT=8000
EOF
    
    echo "✅ Created .env file with default settings"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env and add your YouTube API key:"
    echo "   YOUTUBE_API_KEY=your_actual_api_key_here"
    echo ""
    echo "You can get an API key from: https://console.cloud.google.com/"
    echo ""
    echo "Note: The API key is optional for running migrations, but required for analyzing channels."
    echo ""
fi

# Check for PostgreSQL (if using PostgreSQL)
if grep -q "postgresql://" .env 2>/dev/null; then
    echo "Checking PostgreSQL connection..."
    python3 -c "
import os
from dotenv import load_dotenv
load_dotenv()
try:
    import psycopg2
    conn = psycopg2.connect(os.getenv('DATABASE_URL'))
    conn.close()
    print('✓ PostgreSQL connection successful')
except ImportError:
    print('✗ psycopg2 not installed. Install it with: pip install psycopg2-binary')
    exit(1)
except Exception as e:
    print('✗ PostgreSQL connection failed:', e)
    print('  Please ensure PostgreSQL is running and DATABASE_URL is correct')
    exit(1)
" || exit 1
fi

# Check for Redis (if using Redis, not memory://)
if grep -q "redis://" .env 2>/dev/null && ! grep -q "memory://" .env 2>/dev/null; then
    echo "Checking Redis connection..."
    python3 -c "
import os
from dotenv import load_dotenv
load_dotenv()
try:
    import redis
    r = redis.from_url(os.getenv('REDIS_URL'))
    r.ping()
    print('✓ Redis connection successful')
except ImportError:
    print('✗ redis not installed. Install it with: pip install redis')
    exit(1)
except Exception as e:
    print('✗ Redis connection failed:', e)
    print('  Please ensure Redis is running and REDIS_URL is correct')
    print('  Or use REDIS_URL=memory:// for in-memory broker (no Redis needed)')
    exit(1)
" || exit 1
else
    echo "Using in-memory broker (no Redis required)"
fi

# Run migrations
echo ""
echo "Running database migrations..."
alembic upgrade head || {
    echo "Migration failed. Creating database if needed..."
    # For SQLite, this will create the database automatically
    # For PostgreSQL, you may need to create the database manually:
    # createdb youtube_audit
    alembic upgrade head
}

# Start API server
echo ""
echo "Starting FastAPI server..."
echo "API will be available at: http://localhost:8000"
echo "API docs at: http://localhost:8000/docs"
echo ""
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload


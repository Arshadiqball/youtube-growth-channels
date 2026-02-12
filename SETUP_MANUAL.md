# Manual Setup Guide (Without Docker)

This guide will help you set up and run the YouTube Channel Audit System without Docker.

## Prerequisites

1. **Python 3.11+** installed
2. **PostgreSQL** (optional - can use SQLite for development)
3. **Redis** (optional - can use in-memory broker for development)

## Step 1: Install Python Dependencies

```bash
pip install -r requirements.txt
```

Or use a virtual environment (recommended):

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Step 2: Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and configure:

### Option A: SQLite (Easiest - No setup required)

```env
DATABASE_URL=sqlite:///./youtube_audit.db
REDIS_URL=memory://
YOUTUBE_API_KEY=your_api_key_here
```

### Option B: PostgreSQL + Redis (Production-like)

1. **Install PostgreSQL:**
   ```bash
   # macOS
   brew install postgresql
   brew services start postgresql
   
   # Ubuntu/Debian
   sudo apt-get install postgresql postgresql-contrib
   sudo systemctl start postgresql
   
   # Windows
   # Download from https://www.postgresql.org/download/windows/
   ```

2. **Create Database:**
   ```bash
   createdb youtube_audit
   # Or using psql:
   psql -U postgres
   CREATE DATABASE youtube_audit;
   \q
   ```

3. **Install Redis:**
   ```bash
   # macOS
   brew install redis
   brew services start redis
   
   # Ubuntu/Debian
   sudo apt-get install redis-server
   sudo systemctl start redis
   
   # Windows
   # Download from https://github.com/microsoftarchive/redis/releases
   ```

4. **Update .env:**
   ```env
   DATABASE_URL=postgresql://username:password@localhost:5432/youtube_audit
   REDIS_URL=redis://localhost:6379/0
   YOUTUBE_API_KEY=your_api_key_here
   ```

### Option C: PostgreSQL + In-Memory Broker (No Redis)

```env
DATABASE_URL=postgresql://username:password@localhost:5432/youtube_audit
REDIS_URL=memory://
YOUTUBE_API_KEY=your_api_key_here
```

## Step 3: Get YouTube API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable "YouTube Data API v3"
4. Create credentials (API Key)
5. Copy the API key to `.env` file

## Step 4: Initialize Database

```bash
alembic upgrade head
```

For SQLite, this will create the database file automatically.
For PostgreSQL, make sure the database exists first.

## Step 5: Run the Application

### Terminal 1: Start API Server

```bash
./run_manual.sh
```

Or manually:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Terminal 2: Start Celery Worker (Required for analysis)

```bash
./run_worker.sh
```

Or manually:
```bash
celery -A app.workers.celery_app worker --loglevel=info
```

## Step 6: Access the API

- **API**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

## Testing the Setup

```bash
# Health check
curl http://localhost:8000/health

# Submit a channel for analysis
curl -X POST "http://localhost:8000/api/v1/analyze-channel" \
  -H "Content-Type: application/json" \
  -d '{"channel_url": "https://youtube.com/@example"}'
```

## Troubleshooting

### PostgreSQL Connection Issues

```bash
# Check if PostgreSQL is running
pg_isready

# Test connection
psql -U username -d youtube_audit -h localhost
```

### Redis Connection Issues

```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# Test connection
redis-cli
```

### SQLite Issues

- SQLite database file will be created automatically
- Make sure the directory is writable
- Database file: `youtube_audit.db` in project root

### Port Already in Use

If port 8000 is in use, change it in `.env`:
```env
API_PORT=8001
```

Then update the uvicorn command:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

### Celery Worker Not Starting

- Make sure Redis is running (if using Redis)
- Or use `REDIS_URL=memory://` for in-memory broker
- Check that the API server is running first

## Development vs Production

### Development (Easiest)
- Use SQLite: `DATABASE_URL=sqlite:///./youtube_audit.db`
- Use in-memory broker: `REDIS_URL=memory://`
- No external services needed

### Production
- Use PostgreSQL: `DATABASE_URL=postgresql://...`
- Use Redis: `REDIS_URL=redis://...`
- Set `APP_ENV=production` in `.env`
- Use a process manager like systemd or supervisor

## Stopping the Application

1. Press `Ctrl+C` in both terminals
2. If using PostgreSQL/Redis, they will keep running (as services)
3. To stop PostgreSQL/Redis services:
   ```bash
   # macOS
   brew services stop postgresql
   brew services stop redis
   
   # Linux
   sudo systemctl stop postgresql
   sudo systemctl stop redis
   ```


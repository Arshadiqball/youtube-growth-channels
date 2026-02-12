# Quick Start Guide (No Docker)

Get up and running in 5 minutes without Docker!

## Prerequisites

- **Python 3.11.x** (recommended) or Python 3.12.x
  - ⚠️ Avoid Python 3.14+ - may cause Celery worker crashes (SIGSEGV)
- YouTube API Key ([Get one here](https://console.cloud.google.com/))

> **Note**: If experiencing worker crashes, see [WORKER_STABILITY.md](WORKER_STABILITY.md)

## Setup Steps

### 1. Install Dependencies

**Option A: Use the installation script (Recommended)**
```bash
# Make sure virtual environment is activated
source venv/bin/activate

# Run installation script
./install_dependencies.sh
```

**Option B: Manual installation**
```bash
# Activate virtual environment
source venv/bin/activate

# Upgrade pip and install build dependencies
pip install --upgrade pip setuptools wheel
pip install cython numpy

# Install requirements
pip install -r requirements-minimal.txt
```

**Note**: If you're using Python 3.14, pandas may need to build from source (takes 5-10 minutes). See [INSTALL_TROUBLESHOOTING.md](INSTALL_TROUBLESHOOTING.md) for help.

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your YouTube API key:
```env
YOUTUBE_API_KEY=your_actual_api_key_here
```

The default configuration uses SQLite (no setup needed) and in-memory broker (no Redis needed).

### 3. Initialize Database

```bash
alembic upgrade head
```

This creates the SQLite database automatically.

### 4. Start the Application

**Terminal 1 - API Server:**
```bash
./run_manual.sh
```

**Terminal 2 - Celery Worker:**
```bash
./run_worker.sh
```

That's it! The API is now running at http://localhost:8000

## Test It

```bash
# Health check
curl http://localhost:8000/health

# Submit a channel for analysis
curl -X POST "http://localhost:8000/api/v1/analyze-channel" \
  -H "Content-Type: application/json" \
  -d '{"channel_url": "https://youtube.com/@mkbhd"}'
```

## View API Documentation

Open your browser to:
- **Interactive Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

## What's Next?

- See [SETUP_MANUAL.md](SETUP_MANUAL.md) for detailed setup options
- See [USAGE.md](USAGE.md) for API usage examples
- See [README.md](README.md) for full documentation

## Troubleshooting

**Port 8000 already in use?**
- Change `API_PORT=8001` in `.env`
- Update the URL accordingly

**Import errors?**
- Make sure you're in a virtual environment
- Run `pip install -r requirements.txt` again

**Database errors?**
- Delete `youtube_audit.db` and run `alembic upgrade head` again


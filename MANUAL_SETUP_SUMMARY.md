# Manual Setup Summary

The system has been configured to run **without Docker**. Here's what changed:

## ✅ Changes Made

1. **Database Support**: Now defaults to SQLite (no setup required)
2. **Broker Support**: Can use database broker (no Redis required)
3. **New Scripts**: 
   - `run_manual.sh` - Start API server (no Docker)
   - `run_worker.sh` - Start Celery worker (no Docker)
4. **Configuration**: Updated to support SQLite and in-memory broker
5. **Documentation**: Added `SETUP_MANUAL.md` and `QUICKSTART.md`

## 🚀 Quick Start (No Docker)

### 1. Install Dependencies

```bash
# Minimal setup (SQLite + database broker)
pip install -r requirements-minimal.txt

# OR full setup (PostgreSQL + Redis support)
pip install -r requirements.txt
```

### 2. Configure Environment

Create `.env` file:
```bash
cp .env.example .env
```

Edit `.env`:
```env
# Minimum required
YOUTUBE_API_KEY=your_api_key_here

# SQLite (default - no setup needed)
DATABASE_URL=sqlite:///./youtube_audit.db
REDIS_URL=memory://
```

### 3. Initialize Database

```bash
alembic upgrade head
```

### 4. Run the Application

**Terminal 1:**
```bash
./run_manual.sh
```

**Terminal 2:**
```bash
./run_worker.sh
```

That's it! The API is running at http://localhost:8000

## 📋 Configuration Options

### Option 1: SQLite + Database Broker (Easiest)
```env
DATABASE_URL=sqlite:///./youtube_audit.db
REDIS_URL=memory://
```
- ✅ No external services needed
- ✅ Perfect for development
- ✅ Zero setup time

### Option 2: PostgreSQL + Redis (Production-like)
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/youtube_audit
REDIS_URL=redis://localhost:6379/0
```
- Requires PostgreSQL and Redis installed
- Better for production
- See `SETUP_MANUAL.md` for installation instructions

### Option 3: PostgreSQL + Database Broker
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/youtube_audit
REDIS_URL=memory://
```
- Uses PostgreSQL for data
- Uses database as Celery broker (no Redis needed)
- Good middle ground

## 📁 New Files

- `run_manual.sh` - Manual startup script (no Docker)
- `run_worker.sh` - Celery worker startup script
- `SETUP_MANUAL.md` - Detailed manual setup guide
- `QUICKSTART.md` - 5-minute quick start guide
- `requirements-minimal.txt` - Minimal dependencies (SQLite only)

## 🔧 Technical Details

### Database Configuration
- SQLite: Automatically creates `youtube_audit.db` file
- PostgreSQL: Requires database to exist (use `createdb youtube_audit`)
- Migration works with both

### Celery Broker
- `memory://`: Uses database as broker (SQLite or PostgreSQL)
- `redis://`: Uses Redis (requires Redis installed)
- Automatically configured based on `REDIS_URL`

### Scripts
- `run_manual.sh`: Checks connections, runs migrations, starts API
- `run_worker.sh`: Checks Redis (if needed), starts Celery worker
- Both scripts validate configuration before starting

## 🐛 Troubleshooting

**Port 8000 in use?**
- Change `API_PORT=8001` in `.env`

**Database errors?**
- For SQLite: Delete `youtube_audit.db` and run `alembic upgrade head` again
- For PostgreSQL: Ensure database exists and credentials are correct

**Celery worker won't start?**
- If using `memory://`, it will use database broker (no Redis needed)
- If using `redis://`, ensure Redis is running

**Import errors?**
- Make sure you're in a virtual environment
- Run `pip install -r requirements.txt` (or `requirements-minimal.txt`)

## 📚 Documentation

- **QUICKSTART.md** - Get started in 5 minutes
- **SETUP_MANUAL.md** - Detailed setup instructions
- **USAGE.md** - API usage examples
- **README.md** - Full documentation

## ✨ Benefits of Manual Setup

1. **No Docker required** - Run directly on your machine
2. **SQLite option** - Zero configuration for development
3. **Flexible** - Choose your database and broker
4. **Faster** - No container overhead
5. **Easier debugging** - Direct access to logs and files

The system is now ready to run without Docker! 🎉


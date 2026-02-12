#!/bin/bash

# Celery Worker Startup Script (Run in separate terminal)

echo "Starting Celery worker..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "Error: .env file not found."
    echo "Please copy .env.example to .env and configure it."
    exit 1
fi

# Detect OS for pool selection
OS="$(uname -s)"
case "${OS}" in
    Darwin*)
        echo "✓ Detected macOS - using solo pool for stability (avoids SIGSEGV crashes)"
        POOL="solo"
        ;;
    *)
        echo "✓ Detected Linux/Unix - using prefork pool"
        POOL="prefork"
        ;;
esac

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

echo ""
echo "Starting Celery worker with pool: $POOL"
echo "Worker will restart after 10 tasks to prevent memory issues"
echo ""
celery -A app.workers.celery_app worker --pool=$POOL --loglevel=info --max-tasks-per-child=10

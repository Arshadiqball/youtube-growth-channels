#!/bin/bash

# YouTube Channel Audit System - Startup Script

echo "Starting YouTube Channel Audit System..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "Error: .env file not found. Please copy .env.example to .env and configure it."
    exit 1
fi

# Start services with docker-compose
echo "Starting PostgreSQL and Redis..."
docker-compose up -d

# Wait for services to be ready
echo "Waiting for services to be ready..."
sleep 5

# Run migrations
echo "Running database migrations..."
alembic upgrade head

# Start API server
echo "Starting FastAPI server..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &

# Start Celery worker
echo "Starting Celery worker..."
celery -A app.workers.celery_app worker --loglevel=info &

echo "System started!"
echo "API available at: http://localhost:8000"
echo "API docs at: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for user interrupt
wait


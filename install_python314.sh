#!/bin/bash

# Installation script specifically for Python 3.14
# This installs packages with versions that have Python 3.14 support

echo "Installing dependencies for Python 3.14..."
echo ""

# Check if virtual environment is activated
if [[ "$VIRTUAL_ENV" == "" ]]; then
    echo "⚠️  Warning: Virtual environment not detected!"
    echo "Please activate your virtual environment first:"
    echo "  source venv/bin/activate"
    exit 1
fi

# Upgrade pip and build tools first
echo "Upgrading pip, setuptools, and wheel..."
pip install --upgrade pip setuptools wheel

# Install build dependencies
echo ""
echo "Installing build dependencies..."
pip install cython

# Install packages in order (dependencies first)
echo ""
echo "Installing core dependencies..."
pip install python-dotenv httpx tenacity cachetools python-dateutil

echo ""
echo "Installing database packages..."
pip install sqlalchemy alembic

echo ""
echo "Installing background task packages..."
pip install celery kombu

echo ""
echo "Installing numpy (required for pandas)..."
pip install numpy

echo ""
echo "Installing pandas (may take 5-10 minutes to build)..."
pip install pandas

echo ""
echo "Installing scikit-learn..."
pip install scikit-learn

echo ""
echo "Installing Pillow (image processing)..."
pip install Pillow

echo ""
echo "Installing OpenCV..."
pip install opencv-python

echo ""
echo "Installing scikit-image..."
pip install scikit-image

echo ""
echo "Installing visualization packages..."
pip install matplotlib seaborn

echo ""
echo "Installing FastAPI and related..."
pip install fastapi uvicorn[standard] pydantic pydantic-settings

echo ""
echo "Installing YouTube API packages..."
pip install google-api-python-client google-auth-httplib2 google-auth-oauthlib

echo ""
echo "Installing report generation..."
pip install jinja2 weasyprint

echo ""
echo "Installing logging..."
pip install structlog

echo ""
echo "✅ Installation complete!"
echo ""
echo "Next steps:"
echo "1. Create .env file: cp .env.example .env"
echo "2. Edit .env and add your YOUTUBE_API_KEY"
echo "3. Run migrations: alembic upgrade head"
echo "4. Start the API: ./run_manual.sh"
echo "5. Start the worker (in another terminal): ./run_worker.sh"


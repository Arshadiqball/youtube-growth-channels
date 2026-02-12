#!/bin/bash

# Installation script that handles Python 3.14 compatibility

echo "Installing dependencies for YouTube Audit System..."
echo ""

# Check if virtual environment is activated
if [[ "$VIRTUAL_ENV" == "" ]]; then
    echo "⚠️  Warning: Virtual environment not detected!"
    echo "Please activate your virtual environment first:"
    echo "  source venv/bin/activate"
    echo ""
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Upgrade pip and build tools first
echo "Upgrading pip, setuptools, and wheel..."
pip install --upgrade pip setuptools wheel

# Check Python version
PYTHON_VERSION=$(python3 --version 2>&1 | awk '{print $2}' | cut -d. -f1,2)
echo "Python version: $PYTHON_VERSION"

# Install build dependencies
echo ""
echo "Installing build dependencies..."
pip install cython

# For Python 3.14, install packages individually to handle compatibility
if [[ "$PYTHON_VERSION" == "3.14" ]]; then
    echo ""
    echo "Detected Python 3.14 - using specialized installation..."
    echo "Run ./install_python314.sh for optimized Python 3.14 installation"
    echo ""
    echo "Installing packages individually for better compatibility..."
    
    # Install in order
    pip install python-dotenv httpx tenacity cachetools python-dateutil
    pip install sqlalchemy alembic
    pip install celery kombu
    pip install numpy
    pip install pandas || echo "⚠️  pandas installation failed - may need to build from source"
    pip install scikit-learn
    pip install Pillow || echo "⚠️  Pillow installation failed - trying newer version..."
    pip install "Pillow>=10.2.0" || echo "⚠️  Pillow still failing - may need system libraries"
    pip install opencv-python scikit-image
    pip install matplotlib seaborn
    pip install fastapi "uvicorn[standard]" pydantic pydantic-settings
    pip install google-api-python-client google-auth-httplib2 google-auth-oauthlib
    pip install jinja2 weasyprint
    pip install structlog
else
    # For other Python versions, use requirements file
    echo ""
    echo "Installing project dependencies..."
    echo "Using requirements-minimal.txt (SQLite + in-memory broker)"
    pip install numpy  # Install numpy first
    pip install -r requirements-minimal.txt
fi

echo ""
echo "✅ Installation complete!"
echo ""
echo "Next steps:"
echo "1. Create .env file: cp .env.example .env"
echo "2. Edit .env and add your YOUTUBE_API_KEY"
echo "3. Run migrations: alembic upgrade head"
echo "4. Start the API: ./run_manual.sh"
echo "5. Start the worker (in another terminal): ./run_worker.sh"


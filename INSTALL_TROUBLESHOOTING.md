# Installation Troubleshooting

## Python 3.14 Compatibility Issues

If you're using Python 3.14 (very new), some packages might not have pre-built wheels yet. Here's how to fix it:

### Quick Fix for Pillow Error

If you're getting `KeyError: '__version__'` with Pillow:

```bash
# Install newer Pillow version that supports Python 3.14
pip install --upgrade Pillow

# Or install specific newer version
pip install "Pillow>=10.2.0"

# If that still fails, install system dependencies first (macOS)
brew install libjpeg libpng libtiff freetype

# Then retry
pip install Pillow
```

### Solution 1: Use the Installation Script (Recommended)

```bash
# Make sure you're in your virtual environment
source venv/bin/activate

# Run the installation script
./install_dependencies.sh
```

### Solution 2: Manual Installation with Build Dependencies

```bash
# Activate virtual environment
source venv/bin/activate

# Upgrade pip and build tools
pip install --upgrade pip setuptools wheel

# Install build dependencies first
pip install cython numpy

# Install requirements (this will build pandas from source if needed)
pip install -r requirements-minimal.txt
```

### Solution 3: Use Pre-built Wheels (Faster)

If building from source is slow, try installing packages individually with pre-built wheels:

```bash
source venv/bin/activate
pip install --upgrade pip setuptools wheel

# Install core packages first
pip install fastapi uvicorn pydantic pydantic-settings
pip install sqlalchemy alembic
pip install celery kombu
pip install python-dotenv

# Install data processing packages (may need to build)
pip install numpy
pip install pandas  # This might build from source on Python 3.14
pip install scikit-learn

# Install remaining packages
pip install -r requirements-minimal.txt
```

### Solution 4: Use Python 3.11 or 3.12 (Most Compatible)

If you continue having issues with Python 3.14, consider using Python 3.11 or 3.12 which have better package support:

```bash
# Install Python 3.12 via Homebrew
brew install python@3.12

# Create new virtual environment with Python 3.12
python3.12 -m venv venv312
source venv312/bin/activate

# Install dependencies
pip install --upgrade pip
pip install -r requirements-minimal.txt
```

## Common Errors

### Error: "externally-managed-environment"

**Solution**: Make sure you're in a virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### Error: "ninja: build stopped" or Cython compilation errors

**Solution**: Install build dependencies first:
```bash
pip install cython numpy
# Then retry installing pandas
pip install pandas
```

### Error: "No module named 'numpy'"

**Solution**: Install numpy before pandas:
```bash
pip install numpy
pip install pandas
```

### Error: "Failed building wheel for pandas"

**Solution**: This is normal on Python 3.14. The script will build from source. Make sure you have:
- Xcode Command Line Tools: `xcode-select --install`
- Cython installed: `pip install cython`
- Sufficient time (building pandas can take 5-10 minutes)

### Slow Installation

Building pandas from source can take 5-10 minutes. This is normal. Be patient!

## Quick Fix for Your Current Issue

Since you're already in a venv and getting pandas build errors:

```bash
# Make sure you're in the venv
source venv/bin/activate

# Install build tools
pip install --upgrade pip setuptools wheel cython

# Install numpy first (required for pandas)
pip install numpy

# Try installing pandas with no cache (forces fresh build)
pip install --no-cache-dir pandas

# If that works, install the rest
pip install -r requirements-minimal.txt
```

## Alternative: Use Pre-compiled Packages

If building is taking too long, you can use conda which has pre-compiled packages:

```bash
# Install miniconda
brew install miniconda

# Create conda environment
conda create -n youtube-audit python=3.12
conda activate youtube-audit

# Install packages via conda (pre-compiled)
conda install pandas numpy scikit-learn matplotlib seaborn

# Install remaining packages via pip
pip install -r requirements-minimal.txt
```

## Still Having Issues?

1. Check Python version: `python3 --version`
2. Check pip version: `pip --version`
3. Make sure virtual environment is activated: `which python` should show venv path
4. Try installing packages one by one to identify the problematic package
5. Check if you have Xcode Command Line Tools: `xcode-select -p`


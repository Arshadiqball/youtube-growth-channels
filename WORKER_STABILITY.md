# Celery Worker Stability Guide

## Problem: SIGSEGV Crashes on macOS

If you're experiencing `Worker exited prematurely: signal 11 (SIGSEGV)` errors, this is a native segmentation fault caused by:

1. **macOS fork instability** - macOS has known issues with fork() in multiprocessing
2. **Python 3.14 compatibility** - Celery/billiard may not be fully compatible with Python 3.14
3. **Prefork pool conflicts** - Prefork worker pool can cause crashes on macOS

## Solutions Applied

### 1. Safe Multiprocessing Start Method

The code now automatically sets the multiprocessing start method to `spawn` on macOS:

```python
import multiprocessing
import platform

if platform.system() == "Darwin":
    multiprocessing.set_start_method("spawn", force=True)
```

This is set in:
- `app/workers/celery_app.py`
- `app/workers/tasks.py`

### 2. Solo Pool on macOS

On macOS, the worker automatically uses the `solo` pool instead of `prefork`:

- **Solo pool**: Single-threaded, no multiprocessing (stable on macOS)
- **Prefork pool**: Multi-process (used on Linux)

The `run_worker.sh` script automatically detects macOS and uses the appropriate pool.

### 3. Memory Protection

Worker configuration includes:

```python
worker_max_tasks_per_child=10  # Restart after 10 tasks
worker_max_memory_per_child=200000  # 200MB limit per child
```

This prevents memory corruption accumulation.

### 4. Python Version Recommendation

**Recommended**: Python 3.11.9
**Supported**: Python 3.12.x
**Not Recommended**: Python 3.14+ (stability issues)

## Manual Worker Start

If you need to manually start the worker:

### macOS (Solo Pool)
```bash
celery -A app.workers.celery_app worker --pool=solo --loglevel=info --max-tasks-per-child=10
```

### Linux (Prefork Pool)
```bash
celery -A app.workers.celery_app worker --pool=prefork --loglevel=info --max-tasks-per-child=10
```

### Using the Script (Auto-detects OS)
```bash
./run_worker.sh
```

## Troubleshooting

### Still Getting Crashes?

1. **Check Python version**:
   ```bash
   python --version
   ```
   Should be 3.11.x or 3.12.x

2. **Verify pool is set correctly**:
   Check worker startup logs - should show:
   ```
   macOS - using solo pool for stability
   ```

3. **Clear Python cache**:
   ```bash
   find . -type d -name __pycache__ -exec rm -r {} +
   find . -name "*.pyc" -delete
   ```

4. **Recreate virtual environment**:
   ```bash
   deactivate
   rm -rf venv
   python3.11 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

### Performance Note

The `solo` pool on macOS means:
- ✅ Stable, no crashes
- ⚠️ Single-threaded (slower than prefork)
- ⚠️ One task at a time

For production on macOS, consider:
- Using Docker with Linux containers
- Running on a Linux server
- Using threads pool: `--pool=threads` (less stable but faster than solo)

## Expected Behavior

After applying these fixes:
- ✅ No more SIGSEGV crashes
- ✅ No WorkerLostError
- ✅ Stable worker lifecycle
- ✅ Predictable task execution
- ✅ Graceful error handling


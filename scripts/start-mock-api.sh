#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)"
VENV_DIR="$PROJECT_DIR/.venv"

if [ ! -x "$VENV_DIR/bin/python" ]; then
  echo "Local virtualenv not found at $VENV_DIR"
  echo "Create it with:"
  echo "  python3 -m venv $VENV_DIR"
  echo "  $VENV_DIR/bin/pip install -r $PROJECT_DIR/mock_api/requirements.txt"
  exit 1
fi

exec "$VENV_DIR/bin/python" -m uvicorn main:app --reload --port 8000 --app-dir "$PROJECT_DIR/mock_api"


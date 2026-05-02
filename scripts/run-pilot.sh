#!/usr/bin/env bash
set -euo pipefail
PORT="${PORT:-8891}"
MODE="${MODE:-pilot}"
cd "$(dirname "$0")/.."
echo "[run-pilot] MODE=${MODE} PORT=${PORT}"
MODE="$MODE" PORT="$PORT" npm run dev

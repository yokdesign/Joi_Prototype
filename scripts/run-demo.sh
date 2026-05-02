#!/usr/bin/env bash
set -euo pipefail
PORT="${PORT:-8891}"
MODE="${MODE:-demo}"
cd "$(dirname "$0")/.."
echo "[run-demo] MODE=${MODE} PORT=${PORT}"
MODE="$MODE" PORT="$PORT" npm run dev

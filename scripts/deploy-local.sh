#!/usr/bin/env bash
set -euo pipefail
PORT="${PORT:-8891}"
MODE="${MODE:-pilot}"
cd "$(dirname "$0")/.."
echo "[deploy-local] building prototype"
npm run build
echo "[deploy-local] starting dist server on PORT=${PORT} MODE=${MODE}"
MODE="$MODE" PORT="$PORT" npm run start

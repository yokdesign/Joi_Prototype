#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
echo "[preflight] running build + selfcheck"
npm run check

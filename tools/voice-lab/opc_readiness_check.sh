#!/usr/bin/env bash
set -euo pipefail

HOST="111.47.157.18"
PORT="61268"
USER="root"
KEY="/home/agent/.ssh/opc/himo_to_opc_4x4090_ed25519"
CONNECT_TIMEOUT="10"

usage() {
  cat <<'USAGE'
Usage: bash tools/voice-lab/opc_readiness_check.sh [--host HOST] [--port PORT] [--user USER] [--key KEY_PATH]

Read-only OPC readiness probe. Run from HIMO-KL-JOI canonical repo.
Does not install software, download models, docker pull, start services,
expose ports, read private key content, print secrets, or touch Joi runtime.
USAGE
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="${2:-}"; shift 2 ;;
    --port) PORT="${2:-}"; shift 2 ;;
    --user) USER="${2:-}"; shift 2 ;;
    --key) KEY="${2:-}"; shift 2 ;;
    --help|-h) usage; exit 0 ;;
    *) echo "ERROR unknown argument: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [[ -z "$HOST" || -z "$PORT" || -z "$USER" ]]; then
  echo "ERROR --host, --port, and --user must be non-empty" >&2
  exit 2
fi

SSH_OPTS=(-p "$PORT" -o BatchMode=yes -o ConnectTimeout="$CONNECT_TIMEOUT" -o StrictHostKeyChecking=accept-new)
if [[ -n "$KEY" ]]; then
  if [[ ! -r "$KEY" ]]; then
    echo "ERROR key path is not readable by current user: $KEY" >&2
    echo "NOTE this script checks readability only; it does not read or print private key content" >&2
    exit 2
  fi
  SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes "${SSH_OPTS[@]}")
fi
TARGET="${USER}@${HOST}"

remote_probe='set -u
section() { printf "\n=== %s ===\n" "$1"; }
run_warn() { label="$1"; shift; if "$@"; then return 0; fi; printf "WARN %s unavailable_or_failed\n" "$label"; return 0; }
section identity
hostname || true
whoami || true
pwd || true
uname -a || true
section gpu
run_warn nvidia-smi nvidia-smi
run_warn nvidia-smi-topo nvidia-smi topo -m
section python
run_warn python3-version python3 --version
run_warn pip-version pip --version
section docker
if command -v docker >/dev/null 2>&1; then
  docker --version || echo "WARN docker version failed"
  docker ps || echo "WARN docker ps failed"
  docker images || echo "WARN docker images failed"
else
  echo "WARN docker unavailable: command not found"
fi
section storage
df -h || echo "WARN df unavailable"
section memory
free -h || echo "WARN free unavailable"
section network_interfaces
ip addr || echo "WARN ip addr unavailable"
section network_egress_huggingface
if curl -sS -I --max-time 10 https://huggingface.co; then echo "OK huggingface reachable"; else echo "WARN huggingface egress unavailable_or_timeout"; fi
section network_egress_modelscope
if curl -sS -I --max-time 10 https://modelscope.cn; then echo "OK modelscope reachable"; else echo "WARN modelscope egress unavailable_or_timeout"; fi
section container_smoke
printf "%s\n" "SKIPPED: this readiness script does not run containers, docker pull, or download models. If docker is absent, mark BLOCKED_BY_DOCKER_ABSENCE."
'

echo "=== Joi Voice Lab OPC Readiness Check ==="
echo "execution_side=HIMO-KL-JOI"
echo "target=${TARGET}"
echo "port=${PORT}"
echo "key_path=${KEY:-none}"
echo "mode=read_only"
echo "non_claims=no_install no_docker_pull no_model_download no_training no_service no_public_port no_secret_read no_runtime_change"
echo

echo "=== local tcp route ==="
if command -v ip >/dev/null 2>&1; then ip route get "$HOST" || echo "WARN ip route probe failed"; else echo "WARN ip command unavailable"; fi
if command -v nc >/dev/null 2>&1; then nc -vz -w "$CONNECT_TIMEOUT" "$HOST" "$PORT" || echo "WARN tcp probe failed"; else timeout "$CONNECT_TIMEOUT" bash -c "</dev/tcp/${HOST}/${PORT}" && echo "TCP OK" || echo "WARN tcp probe failed"; fi
echo

echo "=== ssh quick probe ==="
set +e
quick_output=$(ssh "${SSH_OPTS[@]}" "$TARGET" 'hostname && whoami && uname -a' 2>&1)
quick_status=$?
set -e
if [[ $quick_status -ne 0 ]]; then
  echo "BLOCKED_BY_SSH"
  echo "ssh_exit=${quick_status}"
  echo "ssh_error_begin"
  printf '%s\n' "$quick_output"
  echo "ssh_error_end"
  case "$quick_output" in
    *"Connection timed out"*) echo "classification=timeout" ;;
    *"Permission denied"*) echo "classification=permission_denied" ;;
    *"Host key verification failed"*) echo "classification=host_key" ;;
    *"No route to host"*) echo "classification=route_unreachable" ;;
    *"Connection refused"*) echo "classification=connection_refused" ;;
    *) echo "classification=ssh_failed" ;;
  esac
  exit 20
fi
printf '%s\n' "$quick_output"
echo

echo "=== remote readonly probe ==="
ssh "${SSH_OPTS[@]}" "$TARGET" "bash -s" <<<"$remote_probe"

echo
echo "=== summary ==="
echo "ssh=ok"
echo "container_started=no"
echo "docker_pull=no"
echo "model_downloaded=no"
echo "training=no"
echo "runtime_modified=no"

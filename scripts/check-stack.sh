#!/usr/bin/env bash
# Checks that the running Compose stack works together: the app answers,
# Prometheus scrapes it, and Grafana can query Prometheus.
# Usage: docker compose up -d --build --wait && bash scripts/check-stack.sh
set -euo pipefail

password=${GRAFANA_ADMIN_PASSWORD:-}
if [ -z "$password" ] && [ -f .env ]; then
  password=$(sed -n 's/^GRAFANA_ADMIN_PASSWORD=//p' .env | tr -d '\r')
fi

# Retries for up to a minute, because Prometheus scrapes every 15 seconds.
check() {
  local name=$1 expected=$2 response=""
  shift 2
  for _ in $(seq 1 20); do
    response=$(curl -sS -m 5 "$@" 2>&1 || true)
    if [[ $response == *"$expected"* ]]; then
      echo "PASS: $name"
      return
    fi
    sleep 3
  done
  echo "FAIL: $name. Last response: ${response:0:300}" >&2
  exit 1
}

check "app is healthy" '"status":"ok"' http://localhost:3000/health
check "Prometheus scrapes the app" ',"1"]' \
  -G http://localhost:9090/api/v1/query --data-urlencode 'query=up{job="taskflow"}'
check "Prometheus stores the app's metrics" '"status":"todo"' \
  -G http://localhost:9090/api/v1/query --data-urlencode 'query=taskflow_tasks'
check "Grafana can query Prometheus" '"status":"OK"' \
  -u "admin:$password" http://localhost:3001/api/datasources/uid/prometheus/health
check "Grafana has loaded the dashboard" '"uid":"taskflow"' \
  -u "admin:$password" http://localhost:3001/api/dashboards/uid/taskflow
check "Prometheus has loaded the alert rules" '"name":"TaskFlowDown"' \
  http://localhost:9090/api/v1/rules

#!/usr/bin/env bash
# Checks that the running Compose stack works together: the app answers,
# Prometheus scrapes it, its logs reach Loki, and Grafana can query both.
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
check "Grafana can query Loki" '"status":"OK"' \
  -u "admin:$password" http://localhost:3001/api/datasources/uid/loki/health

# Follow one log line from the app to Loki: ask for a task that does not exist,
# which the app logs as a warning, then search for it.
marker="log-check-$(date +%s)-$RANDOM"
curl -sS -o /dev/null "http://localhost:3000/api/tasks/$marker"
loki=http://localhost:3001/api/datasources/proxy/uid/loki/loki/api/v1/query_range
check "Loki finds a log line by searching its text" "$marker" \
  -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\"} |= \"$marker\""
check "filtering by level warn keeps that line" '"level":"warn"' \
  -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\", level=\"warn\"} |= \"$marker\""
check "filtering by level error removes it" '"result":[]' \
  -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\", level=\"error\"} |= \"$marker\""

#!/usr/bin/env bash
# Checks that the running Compose stack works together: the app answers,
# Prometheus scrapes it, its logs reach Loki, and Grafana can query both.
# Usage: docker compose up -d --build --wait && bash scripts/check-stack.sh
set -euo pipefail

source "$(dirname "$0")/stack-helpers.sh"

check "app is healthy" '"status":"ok"' http://localhost:3000/health
check "Prometheus scrapes the app" ',"1"]' \
  -G "$prometheus/query" --data-urlencode 'query=up{job="taskflow"}'
check "Prometheus stores the app's metrics" '"status":"todo"' \
  -G "$prometheus/query" --data-urlencode 'query=taskflow_tasks'
check "Grafana can query Prometheus" '"status":"OK"' \
  -u "admin:$password" http://localhost:3001/api/datasources/uid/prometheus/health
check "Grafana has loaded the dashboard" '"uid":"taskflow"' \
  -u "admin:$password" http://localhost:3001/api/dashboards/uid/taskflow
check "Prometheus has loaded the alert rules" '"name":"TaskFlowDown"' \
  "$prometheus/rules"
check "Grafana can query Loki" '"status":"OK"' \
  -u "admin:$password" http://localhost:3001/api/datasources/uid/loki/health

# Follow one log line from the app to Loki.
write_marker
check "Loki finds a log line by searching its text" "$marker" \
  -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\"} |= \"$marker\""
check "filtering by level warn keeps that line" '"level":"warn"' \
  -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\", level=\"warn\"} |= \"$marker\""
check "filtering by level error removes it" '"result":[]' \
  -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\", level=\"error\"} |= \"$marker\""

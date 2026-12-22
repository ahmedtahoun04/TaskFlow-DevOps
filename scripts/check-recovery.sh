#!/usr/bin/env bash
# Checks what happens when things go wrong: an alert fires while the app is
# down, clears when it is back, and metrics and logs survive a full restart.
# It stops and restarts the running stack, and takes about four minutes.
# Usage: bash scripts/check-recovery.sh
set -euo pipefail

source "$(dirname "$0")/stack-helpers.sh"

find_marker() {
  check "$1" "$marker" \
    -u "admin:$password" -G "$loki" --data-urlencode "query={service=\"app\"} |= \"$marker\""
}
firing='ALERTS{alertname="TaskFlowDown", alertstate="firing"}'

write_marker
find_marker "a log line is stored before the restart"
check "a metric is stored before the restart" ',"1"]' \
  -G "$prometheus/query" --data-urlencode 'query=up{job="taskflow"}'
before=$(date +%s)

docker compose stop app
attempts=60 # the alert waits a minute before it fires
check "TaskFlowDown fires while the app is stopped" '"alertstate":"firing"' \
  -G "$prometheus/query" --data-urlencode "query=$firing"

docker compose start app
check "the app is healthy again" '"status":"ok"' http://localhost:3000/health
check "TaskFlowDown clears" '"result":[]' \
  -G "$prometheus/query" --data-urlencode "query=$firing"

# Removes and recreates all containers. The named volumes are kept.
docker compose down
docker compose up -d --no-build --wait --wait-timeout 180
check "the earlier metric survived the restart" ',"1"]' \
  -G "$prometheus/query" --data-urlencode 'query=up{job="taskflow"}' --data-urlencode "time=$before"
find_marker "the earlier log line survived the restart"

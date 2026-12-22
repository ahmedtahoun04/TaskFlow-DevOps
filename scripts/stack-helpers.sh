# Shared by check-stack.sh and check-recovery.sh. Not meant to be run directly.

password=${GRAFANA_ADMIN_PASSWORD:-}
if [ -z "$password" ] && [ -f .env ]; then
  password=$(sed -n 's/^GRAFANA_ADMIN_PASSWORD=//p' .env | tr -d '\r')
fi

prometheus=http://localhost:9090/api/v1
# Loki is not published on a port, so it is queried through Grafana.
loki=http://localhost:3001/api/datasources/proxy/uid/loki/loki/api/v1/query_range

# check <name> <expected text> <curl arguments>
# Retries for up to a minute, because Prometheus scrapes every 15 seconds.
# Set "attempts" to wait longer: each attempt takes about 3 seconds.
attempts=20
check() {
  local name=$1 expected=$2 response=""
  shift 2
  for _ in $(seq 1 "$attempts"); do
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

# Makes the app log a warning with a unique text, by asking for a task that does
# not exist. Sets "marker" to that text.
write_marker() {
  marker="log-check-$(date +%s)-$RANDOM"
  curl -sS -o /dev/null "http://localhost:3000/api/tasks/$marker"
}

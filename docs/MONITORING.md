# Monitoring

- **Metrics:** Prometheus asks the app for its metrics every 15 seconds and stores them.
- **Logs:** Alloy reads the app's log lines from Docker and sends them to Loki, which stores them.
- **Grafana** queries both and draws the dashboard.

Everything is configured from files in [monitoring](../monitoring), so nothing is
set up by hand. Metrics and logs are deleted after 7 days.

## See it working

1. Set `ENABLE_FAULT_INJECTION=true` in `.env`, then start the stack:
   `docker compose up -d --build --wait`
2. Generate two minutes of traffic, including errors and slow requests
   (requires Node.js): `node scripts/generate-traffic.js 120`
3. Open the **TaskFlow** dashboard in Grafana at <http://localhost:3001>.
4. Open the alerts in Prometheus at <http://localhost:9090/alerts>.

To see an alert fire, run `docker compose stop app` and wait about two minutes.
Bring the app back with `docker compose start app`.

## Dashboard

![Dashboard](images/grafana-dashboard.png)

| Panel | Shows |
|---|---|
| Application health | Whether Prometheus can reach the app |
| Requests in this time range, request rate by route | How much the API is used |
| 95% of requests take at most, response time | Speed of typical (50th percentile) and slow (95th percentile) requests |
| Responses by status code, error rate | Rejected requests (4xx) and server failures (5xx) |
| Tasks by status | Tasks currently stored |
| CPU use, memory use | Resources used by the app process |
| Log lines by level, latest warnings and errors | The app's logs, from Loki |

Health checks and metric scrapes are left out of the API panels, because they
would hide the real traffic. CPU and memory come from the app's own metrics. The
app is the only main process in its container, so no extra service is needed.

## Important configuration lines

| Line | Meaning |
|---|---|
| `scrape_interval: 15s` in [prometheus.yml](../monitoring/prometheus/prometheus.yml) | Prometheus collects the metrics every 15 seconds |
| `targets: ["app:3000"]` in the same file | The address of the app; `app` is its service name in Compose |
| `for: 1m` in [alerts.yml](../monitoring/prometheus/alerts.yml) | The problem must last a minute, so one missed check is no alarm |
| `rate(...[$__rate_interval])` in the dashboard | Turns a counter that only grows into requests per second |
| `histogram_quantile(0.95, ...)` in the dashboard | 95% of requests are faster than this value |
| `stage.labels` in [config.alloy](../monitoring/alloy/config.alloy) | Makes the log level a label, so that logs can be filtered by it |
| `retention_period: 168h` in [loki.yml](../monitoring/loki/loki.yml) | Deletes logs after 7 days |

## Logs

In Grafana, open **Explore**, choose **Loki** and enter one of these queries:

| To find | Query |
|---|---|
| All log lines of the app | `{service="app"}` |
| Only errors | `{service="app", level="error"}` |
| Lines that contain a text | `{service="app"} \|= "does-not-exist"` |
| Requests slower than 1 second | `{service="app"} \| json \| durationMs > 1000` |

| Choice | Reason |
|---|---|
| Only `service` and `level` are labels | Loki stores each combination of labels separately, so labels need few values. Other fields are searched in the line. |
| Alloy, not Promtail | Promtail is no longer maintained; Alloy is its replacement |
| Alloy can use the Docker socket | It needs it to read container logs. This also gives it full control of Docker, which is acceptable on one's own computer but not on a shared server. |
| Loki is not published on a port | It has no login, so only Grafana and Alloy can reach it |

## Alert rules

| Alert | Fires when |
|---|---|
| `TaskFlowDown` | Prometheus could not reach the app for 1 minute |
| `TaskFlowHighErrorRate` | More than 5% of API requests failed with a 5xx status for 1 minute, with more than 20 API requests in 2 minutes |

The error rate alert ignores health checks and metric scrapes, like the dashboard.
It needs more than 20 requests, because with fewer a single error could already be
more than 5%. The price is that errors in a nearly unused app raise no alert. They
are still visible in the logs.

Alerts are shown in Prometheus. They are not sent anywhere, because that would
need another service.

![Alerts](images/prometheus-alerts.png)

## Checks

The pipeline tests the alert rules, runs every dashboard query, follows a log line
from the app to Loki, and makes an alert really fire. See [Testing](TESTING.md)
for the commands, the results and more pictures.

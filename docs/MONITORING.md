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

| Panel | Shows |
|---|---|
| Application health | Whether Prometheus can reach the app |
| Requests, request rate by route | How much the API is used |
| Response time | 50th and 95th percentile: typical and slow requests |
| Responses by status code, error rate | Rejected requests (4xx) and server failures (5xx) |
| Tasks by status | Tasks currently stored |
| CPU use, memory use | Resources used by the app process |
| Log lines by level, latest warnings and errors | The app's logs, from Loki |

Health checks and metric scrapes are left out of the API panels, because they
would hide the real traffic. CPU and memory come from the app's own metrics. The
app is the only main process in its container, so no extra service is needed.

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
| `TaskFlowHighErrorRate` | More than 5% of requests failed with a 5xx status for 1 minute |

Alerts are shown in Prometheus. They are not sent anywhere, because that would
need another service.

## Checks in the pipeline

- [alerts.test.yml](../monitoring/prometheus/alerts.test.yml) tests when the alerts fire and when they stay quiet.
- [check-dashboard.js](../scripts/check-dashboard.js) runs every dashboard query after real traffic and fails if one returns no data.
- [check-stack.sh](../scripts/check-stack.sh) follows one log line from the app to Loki, then searches for it and filters it by level.

| Check | Result |
|---|---|
| Traffic script against the running app | Passed on 2026-12-22 |
| Alert rule tests on GitHub | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50942649758) |
| All 13 dashboard queries on GitHub, after 949 requests including 55 server errors | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50942649758) |
| Logs reach Loki on GitHub and can be searched and filtered by level; all 15 dashboard queries, now including logs, return data | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50944492983) |
| Dashboard and alerts viewed in a browser | **Not done yet** |

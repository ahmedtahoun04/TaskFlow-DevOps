# Monitoring

Prometheus asks the app for its metrics every 15 seconds and stores them.
Grafana queries Prometheus and draws the dashboard. Both are configured from
files in [monitoring](../monitoring), so nothing is set up by hand.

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

Health checks and metric scrapes are left out of the API panels, because they
would hide the real traffic. CPU and memory come from the app's own metrics. The
app is the only main process in its container, so no extra service is needed.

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

| Check | Result |
|---|---|
| Traffic script against the running app | Passed on 2026-12-22 |
| Alert rule tests on GitHub | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50942649758) |
| All 13 dashboard queries on GitHub, after 949 requests including 55 server errors | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50942649758) |
| Dashboard and alerts viewed in a browser | **Not done yet** |

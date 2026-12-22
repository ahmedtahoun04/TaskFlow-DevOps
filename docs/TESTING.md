# Testing

Every check below runs automatically in the [pipeline](CI-CD.md). They can also
be run by hand. The scripts that end in `.sh` need Git Bash on Windows.

| What | Command | Checks |
|---|---|---|
| Code style | `npm run lint` | Mistakes that ESLint can find |
| App | `npm test` | 36 tests: API, validation, health, metrics, logs, settings, clean shutdown |
| Image | `docker build -t taskflow .` then `bash scripts/check-image.sh taskflow` | Size, contents, user, health, clean stop |
| Running stack | `bash scripts/check-stack.sh` | The app answers, Prometheus collects its metrics, Grafana reads both data sources, a log line can be found and filtered by level |
| Alert rules | `docker compose exec prometheus sh -c "promtool test rules /etc/prometheus/alerts.test.yml"` | Alerts fire, and stay quiet, when they should |
| Dashboard | `node --env-file=.env scripts/check-dashboard.js` | Every dashboard query returns data |
| Recovery | `bash scripts/check-recovery.sh` | An alert fires while the app is down and clears afterwards; metrics and logs survive new containers |

Run `node scripts/generate-traffic.js 120` before the dashboard check. The
recovery check stops and restarts the running stack, and takes about four minutes.

## Screenshots

With the stack running and after some traffic:

```
npm ci
node --env-file=.env scripts/take-screenshots.js
```

The pictures are saved in `screenshots`. The script uses Chrome. To use Edge
instead, run `$env:BROWSER='msedge'` first (PowerShell). The pipeline does the
same on every run and saves the pictures with the run.

| Picture | Shows |
|---|---|
| [Dashboard](images/grafana-dashboard.png) | Metrics and logs after two minutes of traffic, with the student's name in the title |
| [Error logs](images/loki-errors.png) | Logs filtered by level, with the student's name in every line |
| [Log search](images/loki-search.png) | Logs that contain a text |
| [Targets](images/prometheus-targets.png) | Prometheus reaches the app |
| [Alerts](images/prometheus-alerts.png) | The error rate alert firing because of the simulated errors |

These pictures were taken on a GitHub machine by the pipeline, not on a PC.

## Results

| Check | Result |
|---|---|
| Code style and all 36 tests, on Windows and on GitHub (Linux) | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| Image: 192 MB, only the expected files, runs as `node`, healthy, stops with exit code 0 | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| All five services start healthy and work together | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| Alert rule tests | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| All 15 dashboard queries return data after two minutes of traffic | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| A log line is found by searching, and filtered by level | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| `TaskFlowDown` really fires while the app is stopped, then clears | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| Metrics and logs survive new containers | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| Image published, then deployed from the registry and checked | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/51071888620) |
| Published image can be downloaded without an account | Confirmed on 2026-12-22 |
| Build stage fails on a style mistake, test stage on broken code | Confirmed on 2026-12-22 |
| `check-image.sh` rejects six kinds of bad image (simulated Docker) | Confirmed on 2026-12-22 |
| `check-stack.sh` and `check-dashboard.js` reject missing logs, missing labels and a wrong password (simulated services) | Confirmed on 2026-12-22 |
| Whole system on the student's own PC (Windows, Docker Desktop): five services healthy, `check-stack.sh` and `check-dashboard.js` pass | Confirmed on 2026-12-22 |
| `TaskFlowHighErrorRate` on the same PC: stays quiet after one error in an idle app, fires during `generate-traffic.js` | Confirmed on 2026-12-22 |
| `check-recovery.sh` on the same PC: all 7 checks pass | Confirmed on 2026-12-22 |

The [first attempt to publish](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50946166841)
failed, because a package with the same name already existed in the account and
did not belong to this repository. The image was then named after the repository.

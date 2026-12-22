# Assignment requirements

Where each requirement of the ESOF401 final assignment is met.

| Requirement | Where |
|---|---|
| Web API with 2 to 4 endpoints | Four paths: `/api/tasks`, `/api/tasks/:id`, `/health`, `/metrics` ([contract](contract.md)) |
| Health endpoint | `/health` in [app.js](../src/app.js) |
| Info, warning and error logs in JSON | [observeRequests.js](../src/observeRequests.js), [logger.js](../src/logger.js) |
| Automated tests that run in a pipeline | [tests](../tests), Test stage of [ci.yml](../.github/workflows/ci.yml) |
| Three tools from three phases | Docker, GitHub Actions, Prometheus with Grafana |
| Optional fourth tool | Grafana Loki |
| `Dockerfile` | [Dockerfile](../Dockerfile) |
| `docker-compose.yml` that starts the app and the tools together | [docker-compose.yml](../docker-compose.yml) |
| Pipeline with build, test and package stages | [ci.yml](../.github/workflows/ci.yml) |
| Optional: image pushed to a registry | Publish stage, [package page](https://github.com/ahmedtahoun04/TaskFlow-DevOps/pkgs/container/taskflow-devops) |
| `/metrics` endpoint, scraped by Prometheus | [metrics.js](../src/metrics.js), [prometheus.yml](../monitoring/prometheus/prometheus.yml) |
| Grafana dashboard with at least 2 panels | [taskflow.json](../monitoring/grafana/dashboards/taskflow.json), 13 panels |
| Optional: alert rule | [alerts.yml](../monitoring/prometheus/alerts.yml), 2 rules |
| Logs sent to Loki, with a search and a filter by level | [Monitoring](MONITORING.md#logs) |
| Normal and error traffic | [generate-traffic.js](../scripts/generate-traffic.js) |
| Architecture diagram | [Architecture](ARCHITECTURE.md) |
| Explanation of the important configuration lines | [Docker](DOCKER.md), [CI/CD](CI-CD.md), [Monitoring](MONITORING.md), and the Word report |
| Why these tools | [Architecture](ARCHITECTURE.md#why-these-tools) |
| Screenshots with the student's name visible | [Testing](TESTING.md#screenshots), and the Word report |
| No passwords, tokens or keys in the repository | `.env` is ignored by Git, and the pipeline uses temporary passwords |
| AI assistance stated | [AI assistance](AI-ASSISTANCE.md) |
| Word report with cover page | Submitted separately, because it contains the student ID |

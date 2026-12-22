# Architecture

```mermaid
flowchart LR
  dev["Developer PC"] -- "git push" --> repo["GitHub repository"]
  repo -- "starts" --> ci

  subgraph ci["GitHub Actions"]
    direction LR
    build["Build"] --> test["Test"] --> package["Package"] --> stack["Compose stack"] --> publish["Publish"] --> deploy["Deploy"]
  end

  publish -- "image sha-commit" --> ghcr[("GitHub Container Registry")]
  ghcr -- "docker compose pull" --> app

  client["Client or traffic script"] -- "HTTP requests" --> app

  subgraph compose["Docker Compose network"]
    app["TaskFlow app :3000"]
    alloy["Alloy"]
    prometheus[("Prometheus :9090")]
    loki[("Loki")]
    grafana["Grafana :3001"]
    app -- "JSON log lines, read through Docker" --> alloy
    alloy -- "logs with level label" --> loki
    app -- "GET /metrics every 15 s" --> prometheus
    prometheus -- "metrics" --> grafana
    loki -- "logs" --> grafana
  end

  grafana -- "dashboard" --> viewer["Browser"]
```

Arrows show the direction in which code, metrics and logs move. For metrics,
Prometheus starts the request: the app never sends them by itself.

## Parts

| Part | Job | Configuration |
|---|---|---|
| App | Task API with `/health` and `/metrics`; writes JSON logs | [src](../src), [contract](contract.md) |
| Docker | Packages the app and runs all services | [Dockerfile](../Dockerfile), [docker-compose.yml](../docker-compose.yml) |
| GitHub Actions | Builds, tests, packages, publishes and deploys | [ci.yml](../.github/workflows/ci.yml) |
| Prometheus | Collects and stores metrics, checks the alert rules | [prometheus.yml](../monitoring/prometheus/prometheus.yml), [alerts.yml](../monitoring/prometheus/alerts.yml) |
| Grafana | Shows metrics and logs on one dashboard | [grafana](../monitoring/grafana) |
| Alloy | Reads the app's logs from Docker and sends them to Loki | [config.alloy](../monitoring/alloy/config.alloy) |
| Loki | Stores the logs and searches them | [loki.yml](../monitoring/loki/loki.yml) |

## Why these tools

| Phase | Chosen | Compared with | Reason |
|---|---|---|---|
| Packaging | Docker | Podman | Compose starts all five services with one command, and GitHub's machines already have Docker. Podman runs without a background service, but its Compose support is an extra part to set up. |
| Deployment | GitHub Actions | Jenkins | The pipeline is one file next to the code, and it is free for public repositories. Jenkins is more flexible, but it is a server that must be installed, secured and updated. |
| Monitoring | Prometheus and Grafana | Metrics in the logging tool | Prometheus is made for numbers over time, so rates and percentiles are short queries. Grafana shows them next to the logs. |
| Logging | Loki | ELK Stack | Loki only indexes a few labels, so it needs much less memory than Elasticsearch, and it uses the Grafana that is already there. ELK searches large amounts of text faster, which this project does not need. |

## Limits

- Tasks are kept in memory and are lost when the app restarts. A database would
  not show anything new about deployment or monitoring. Metrics and logs are kept.
- The app has no login, because it only runs on one computer.
- Everything runs on one machine, so there is no protection against that machine failing.
- Alerts appear in Prometheus but are not sent to anyone.

# TaskFlow

[![CI](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/workflows/ci.yml)

A small task management API that is packaged, deployed and monitored with free
tools. Individual project by Ahmed Abdelaziz Ahmed Tahoun for ESOF401 (Software
Deployment and Maintenance).

| Phase | Tool |
|---|---|
| Packaging | Docker and Docker Compose |
| Deployment (CI/CD) | GitHub Actions and GitHub Container Registry |
| Monitoring | Prometheus and Grafana |
| Logging | Grafana Loki, with Alloy as the log collector |

![TaskFlow dashboard in Grafana](docs/images/grafana-dashboard.png)

## Start everything

You need [Docker Desktop](https://docs.docker.com/get-started/get-docker/), or
Docker Engine with Compose on Linux. Node.js is only needed for step 4.

1. Get the code:

   ```
   git clone https://github.com/ahmedtahoun04/TaskFlow-DevOps.git
   cd TaskFlow-DevOps
   ```

2. Copy `.env.example` to `.env` and open it. Set `GRAFANA_ADMIN_PASSWORD` to a
   password of your choice, `APP_OWNER` to your name, and
   `ENABLE_FAULT_INJECTION=true` to be able to simulate errors.

3. Start all five services. The first start downloads about 1 GB:

   ```
   docker compose up -d --build --wait
   ```

4. Send two minutes of requests, including errors:

   ```
   node scripts/generate-traffic.js 120
   ```

5. Look at the results:

   | Service | Address |
   |---|---|
   | Dashboard with metrics and logs (user `admin`) | <http://localhost:3001/d/taskflow> |
   | Prometheus targets and alerts | <http://localhost:9090/targets>, <http://localhost:9090/alerts> |
   | TaskFlow | <http://localhost:3000/health> |

Stop with `docker compose down`. Metrics, logs and Grafana settings are kept; add
`-v` to delete them too. If something does not work, see
[Troubleshooting](docs/TROUBLESHOOTING.md).

To run the image published by the pipeline instead of building one, see
[Deployment](docs/DEPLOYMENT.md#deploy).

## Use the API

Create and list tasks (PowerShell):

```powershell
Invoke-RestMethod http://localhost:3000/api/tasks -Method Post -ContentType 'application/json' -Body '{"title":"Write report"}'
Invoke-RestMethod http://localhost:3000/api/tasks
```

All paths, fields, metrics and log fields are listed in the
[interface contract](docs/contract.md).

## Work on the code

Requires Node.js 24 or newer, or 22.13 or newer within version 22.

```
npm ci
npm start
npm run lint
npm test
```

`npm start` runs only the app, without Docker.

## Documentation

| Document | Content |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Diagram, parts, and why these tools were chosen |
| [Docker](docs/DOCKER.md) | Image and Compose choices |
| [CI/CD pipeline](docs/CI-CD.md) | Stages, permissions and key lines |
| [Deployment](docs/DEPLOYMENT.md) | Settings, starting, updating and going back |
| [Monitoring](docs/MONITORING.md) | Dashboard, logs and alerts |
| [Testing](docs/TESTING.md) | How to run every check, and the results |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Common problems |
| [Requirements](docs/REQUIREMENTS.md) | Where each assignment requirement is met |
| [Contributions](docs/CONTRIBUTIONS.md), [AI assistance](docs/AI-ASSISTANCE.md) | Who did what, and how AI was used |

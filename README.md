# TaskFlow

A small task management REST API, used to practise packaging, deployment and
monitoring for ESOF401 (Software Deployment and Maintenance).

- [Interface contract](docs/contract.md): API, metrics, logs and settings
- [Docker image and CI pipeline](docs/deployment.md): how they work and how they were checked
- [Monitoring](docs/MONITORING.md): dashboard, logs, alerts and how to generate traffic
- [Contributions](docs/CONTRIBUTIONS.md) and [AI assistance](docs/AI-ASSISTANCE.md)

## Run locally

Requires Node.js 24 or newer, or 22.13 or newer within version 22.

```
npm ci
npm start
```

Then open <http://localhost:3000/health>. To change settings, copy `.env.example`
to `.env`. Tasks are kept in memory, so they are lost when the app stops.

Create a task (PowerShell):

```powershell
Invoke-RestMethod http://localhost:3000/api/tasks -Method Post -ContentType 'application/json' -Body '{"title":"Write report"}'
```

Check the code:

```
npm run lint
npm test
```

## Run everything with Docker Compose

Requires Docker Desktop, or Docker Engine with Compose.

1. Copy `.env.example` to `.env`, then set `GRAFANA_ADMIN_PASSWORD` and `APP_OWNER`.
2. Start the stack:

   ```
   docker compose up -d --build --wait
   ```

| Service | Address |
|---|---|
| TaskFlow | <http://localhost:3000/health> |
| Prometheus | <http://localhost:9090/targets> |
| Grafana (user `admin`) | <http://localhost:3001> |

Stop it with `docker compose down`. Metrics, logs and Grafana settings are kept;
add `-v` to delete them too.

### Use the published image

The pipeline publishes the app's image to
[GitHub Container Registry](https://github.com/ahmedtahoun04/TaskFlow-DevOps/pkgs/container/taskflow-devops).
To run it instead of building one, uncomment `APP_IMAGE` in `.env`, then:

```
docker compose pull
docker compose up -d --no-build --wait
```

## Run only the app with Docker

```
docker build -t taskflow .
docker run --rm -p 3000:3000 taskflow
```

Add settings with `-e`, for example `-e APP_OWNER="Your Name"`.

## Continuous integration

[GitHub Actions](.github/workflows/ci.yml) runs on every pull request into
`main`: it checks the code style, runs the tests on Linux, builds
and checks the Docker image, then starts the whole Compose stack and checks it.
After a merge it also publishes the image and deploys it to a temporary machine.

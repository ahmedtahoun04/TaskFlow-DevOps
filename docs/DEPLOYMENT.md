# Deployment

TaskFlow is deployed with Docker Compose on one machine. It has no permanent
public website: the pipeline deploys every merged version to a temporary GitHub
machine, checks it, and then that machine is deleted.

## Requirements

- Docker Desktop on Windows or macOS, or Docker Engine with Compose on Linux
- About 4 GB of free memory and 5 GB of free disk space
- Free ports 3000, 3001 and 9090
- Node.js only for the traffic script and the dashboard check

## Settings

Copy `.env.example` to `.env`. Git ignores `.env`, so passwords stay on the machine.

| Variable | Default | Meaning |
|---|---|---|
| `GRAFANA_ADMIN_PASSWORD` | none, required | Password of the Grafana user `admin`. It is only used the first time Grafana starts. |
| `APP_OWNER` | `unknown` | Name shown in every log line |
| `LOG_LEVEL` | `info` | Lowest level that is logged |
| `ENABLE_FAULT_INJECTION` | `false` | Allows simulated errors and delays, for demonstrations only |
| `APP_IMAGE` | `taskflow:local` | Image to run, for example `ghcr.io/ahmedtahoun04/taskflow-devops:latest` |

`PORT` in the same file is only used when the app runs without Docker.

## Deploy

Build the image from this code:

```
docker compose up -d --build --wait
```

Or run the published image, after setting `APP_IMAGE`:

```
docker compose pull
docker compose up -d --no-build --wait
```

`--wait` returns only when every service is healthy. Then check that the
services also work together (Git Bash on Windows):

```
bash scripts/check-stack.sh
```

## Update and go back

Every published image has a tag with its commit, such as `sha-4aa63df`. All tags
are listed on the [package page](https://github.com/ahmedtahoun04/TaskFlow-DevOps/pkgs/container/taskflow-devops).
`latest` is the newest one that was deployed and checked. The published images are
for Intel and AMD processors. On an ARM computer, build the image instead.

To change to another version, newer or older, set its tag in `APP_IMAGE` and
repeat the two commands above. Only the app is replaced. Metrics and logs are kept.

## Stop

| Command | Effect |
|---|---|
| `docker compose stop` | Stops the services |
| `docker compose down` | Removes the containers, keeps metrics and logs |
| `docker compose down -v` | Also deletes metrics, logs and Grafana settings |

## Before using it on a real server

This setup is made for one computer. A public server would also need HTTPS, a
login for the API, a database for the tasks, and another way to collect logs,
because Alloy has full access to Docker here.

# Docker image and CI pipeline

## Docker image

| Choice in the [Dockerfile](../Dockerfile) | Reason |
|---|---|
| `node:26.15.1-alpine` | Official image, about 63 MB compressed instead of 447 MB for the default one. The exact version keeps Node the same in every build, although the publisher can still update the Alpine files underneath. |
| Separate `dependencies` stage | npm's cache never reaches the final image |
| `npm ci --omit=dev` | Installs the exact locked versions, without test and lint tools |
| Dependencies copied before `src` | Docker reuses that layer when only the code changes |
| `USER node` | The app does not run as root and cannot change its own files |
| `HEALTHCHECK` on `/health` | Docker can tell "running" from "working" |
| `CMD ["node", ...]`, not `npm start` | Node receives `SIGTERM` directly and shuts down cleanly |

[.dockerignore](../.dockerignore) ignores everything and then allows only
`package.json`, `package-lock.json` and `src`, so a local `.env` cannot end up in
the image.

## Docker Compose

[docker-compose.yml](../docker-compose.yml) runs the app, Prometheus, Grafana, Loki and
Alloy.

| Choice | Reason |
|---|---|
| One named network | Services reach each other by name, such as `app:3000` |
| Ports on `127.0.0.1` only | Nothing is reachable from other computers |
| Named volumes | Metrics, logs and Grafana settings survive `docker compose down` |
| Health checks on every service | `--wait` returns only when everything works |
| Prometheus does not wait for the app | Monitoring must also run when the app is down |
| Grafana password required from `.env` | No password in Git, and no default password |
| Grafana data sources loaded from files | No manual setup, so every start is the same |

## CI pipeline

[ci.yml](../.github/workflows/ci.yml) runs on every pull request into `main`,
and again after a merge. Each stage runs only if the previous one passed.

| Stage | What it does |
|---|---|
| Build | `npm ci`, then ESLint |
| Test | All automated tests on Linux |
| Package | Builds the image, then runs [check-image.sh](../scripts/check-image.sh) |
| Compose stack | Starts all services, then runs [check-stack.sh](../scripts/check-stack.sh) |
| Publish image (`main` only) | Builds and checks the image, then pushes it to GitHub Container Registry as `sha-<commit>` |
| Deploy published image (`main` only) | Downloads that image on a new machine, starts the stack, checks it, then marks the image `latest` |

The pipeline can only read the repository. The last two stages may also write
packages. They log in with the token GitHub creates for each run, so no password
is stored.

The deployment runs on a temporary GitHub machine that is deleted afterwards. It
proves that the published image can be deployed, but it is not a public website.

`check-image.sh` fails the pipeline unless the image:

- is at most 250 MB unpacked
- contains only `node_modules`, `package.json` and `src`, without development tools
- does not run as root
- becomes healthy within 30 seconds
- stops with exit code 0 on `docker stop`

Run the same check locally (Git Bash or Linux):

```
docker build -t taskflow .
bash scripts/check-image.sh taskflow
```

## Verification

| Check | Result |
|---|---|
| Build and test commands on Ubuntu, Node 20 | Passed on 2026-12-22 |
| Build stage fails on a lint error, test stage on broken code | Confirmed on 2026-12-22 |
| Dockerfile steps run by hand on Ubuntu, without Docker | Passed on 2026-12-22 |
| `check-image.sh` rejects six kinds of bad image (simulated Docker) | Confirmed on 2026-12-22 |
| Pipeline on GitHub in this project's first repository, Node 26 | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow/actions/runs/50939739812): build, 36 of 36 tests, package |
| Real image, checked in that run | 192 MB unpacked, only the expected files, runs as `node`, healthy, `docker stop` exits with 0 |
| Pipeline on GitHub in this repository | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50940621833): build, 36 of 36 tests, package |
| Compose stack started on GitHub | [Passed on 2026-12-22](https://github.com/ahmedtahoun04/TaskFlow-DevOps/actions/runs/50941167687): all three services healthy, Prometheus scrapes the app, Grafana can query Prometheus |
| Image published, then deployed from the registry | **Not run yet** |
| Image and Compose stack run on a developer's PC | **Not done yet** |
